import type { TrussConfig, TrussMemberResult, TrussResult } from './types';

function solveLinearSystem(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(M[r][col]);
      if (val > maxVal) {
        maxVal = val;
        pivotRow = r;
      }
    }
    if (maxVal < 1e-9) {
      return null; // Singular / unstable mechanism
    }
    if (pivotRow !== col) {
      [M[col], M[pivotRow]] = [M[pivotRow], M[col]];
    }
    const pivot = M[col][col];
    for (let j = col; j <= n; j++) {
      M[col][j] /= pivot;
    }
    for (let r = 0; r < n; r++) {
      if (r !== col) {
        const factor = M[r][col];
        if (Math.abs(factor) > 1e-12) {
          for (let j = col; j <= n; j++) {
            M[r][j] -= factor * M[col][j];
          }
        }
      }
    }
  }
  return M.map((row) => (Math.abs(row[n]) < 1e-7 ? 0 : row[n]));
}

export function solveTruss(config: TrussConfig): TrussResult {
  const { nodes, members, loads } = config;
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const nodeIndex = new Map(nodes.map((n, idx) => [n.id, idx]));

  // Count reaction unknowns
  const reactionUnknowns: { nodeId: string; dir: 'x' | 'y' }[] = [];
  for (const n of nodes) {
    if (n.support === 'pin') {
      reactionUnknowns.push({ nodeId: n.id, dir: 'x' });
      reactionUnknowns.push({ nodeId: n.id, dir: 'y' });
    } else if (n.support === 'roller-y') {
      reactionUnknowns.push({ nodeId: n.id, dir: 'y' });
    } else if (n.support === 'roller-x') {
      reactionUnknowns.push({ nodeId: n.id, dir: 'x' });
    }
  }

  const m = members.length;
  const r = reactionUnknowns.length;
  const j = nodes.length;
  const status: 'statis-tertentu' | 'statis-tak-tentu' | 'labil' =
    m + r === 2 * j ? 'statis-tertentu' : m + r > 2 * j ? 'statis-tak-tentu' : 'labil';

  const determinacy = { m, r, j, status };

  if (status !== 'statis-tertentu') {
    return {
      valid: false,
      error:
        status === 'labil'
          ? `Struktur labil: m + r (${m + r}) < 2j (${2 * j}).`
          : `Struktur statis tak tentu: m + r (${m + r}) > 2j (${2 * j}).`,
      determinacy,
      reactions: {},
      members: [],
      jointOrder: [],
      maxTension: null,
      maxCompression: null,
    };
  }

  const nEq = 2 * j;
  const A: number[][] = Array.from({ length: nEq }, () => Array(nEq).fill(0));
  const b: number[] = Array(nEq).fill(0);

  // Assemble member direction cosines
  const memberGeom = members.map((mem, mIdx) => {
    const n1 = nodeMap.get(mem.start)!;
    const n2 = nodeMap.get(mem.end)!;
    const dx = n2.x - n1.x;
    const dy = n2.y - n1.y;
    const length = Math.hypot(dx, dy);
    const cx = dx / length;
    const cy = dy / length;

    const i1 = nodeIndex.get(mem.start)!;
    const i2 = nodeIndex.get(mem.end)!;

    // Tension (+S) pulls node 1 toward node 2 (+cx, +cy) and node 2 toward node 1 (-cx, -cy)
    A[2 * i1][mIdx] = cx;
    A[2 * i1 + 1][mIdx] = cy;
    A[2 * i2][mIdx] = -cx;
    A[2 * i2 + 1][mIdx] = -cy;

    return {
      length,
      angleDeg: (Math.atan2(dy, dx) * 180) / Math.PI,
    };
  });

  // Assemble reaction unknowns
  reactionUnknowns.forEach((ru, rIdx) => {
    const ni = nodeIndex.get(ru.nodeId)!;
    const row = ru.dir === 'x' ? 2 * ni : 2 * ni + 1;
    A[row][m + rIdx] = 1;
  });

  // Assemble RHS (-external loads)
  for (const ld of loads) {
    const ni = nodeIndex.get(ld.nodeId);
    if (ni !== undefined) {
      b[2 * ni] -= ld.fx;
      b[2 * ni + 1] -= ld.fy;
    }
  }

  const sol = solveLinearSystem(A, b);
  if (!sol) {
    return {
      valid: false,
      error: 'Konfigurasi batang/tumpuan mengalami instabilitas geometris (matriks singular).',
      determinacy: { ...determinacy, status: 'labil' },
      reactions: {},
      members: [],
      jointOrder: [],
      maxTension: null,
      maxCompression: null,
    };
  }

  const reactions: Record<string, { rx: number; ry: number }> = {};
  for (const n of nodes) {
    if (n.support !== 'none') {
      reactions[n.id] = { rx: 0, ry: 0 };
    }
  }
  reactionUnknowns.forEach((ru, rIdx) => {
    const val = sol[m + rIdx];
    if (ru.dir === 'x') reactions[ru.nodeId].rx = val;
    else reactions[ru.nodeId].ry = val;
  });

  const memberResults: TrussMemberResult[] = members.map((mem, idx) => {
    const force = sol[idx];
    const state: 'tarik' | 'tekan' | 'nol' =
      Math.abs(force) < 1e-4 ? 'nol' : force > 0 ? 'tarik' : 'tekan';
    return {
      id: mem.id,
      label: mem.label,
      start: mem.start,
      end: mem.end,
      length: memberGeom[idx].length,
      angleDeg: memberGeom[idx].angleDeg,
      force,
      state,
    };
  });

  // Compute valid step-by-step joint traversal order (Method of Joints)
  const solvedSet = new Set<string>();
  const jointOrder: { nodeId: string; label: string; solvedMembers: string[] }[] = [];
  const remainingNodes = new Set(nodes.map((n) => n.id));

  for (let pass = 0; pass < nodes.length; pass++) {
    let picked: string | null = null;
    let unknownMems: string[] = [];
    for (const nid of remainingNodes) {
      const connectedUnknown = members
        .filter((mem) => (mem.start === nid || mem.end === nid) && !solvedSet.has(mem.id))
        .map((mem) => mem.id);
      if (connectedUnknown.length > 0 && connectedUnknown.length <= 2) {
        picked = nid;
        unknownMems = connectedUnknown;
        break;
      }
    }
    if (!picked) break;
    remainingNodes.delete(picked);
    unknownMems.forEach((mid) => solvedSet.add(mid));
    const nd = nodeMap.get(picked)!;
    jointOrder.push({ nodeId: picked, label: nd.label, solvedMembers: unknownMems });
  }

  let maxTension: TrussMemberResult | null = null;
  let maxCompression: TrussMemberResult | null = null;
  for (const mr of memberResults) {
    if (mr.force > 1e-4 && (!maxTension || mr.force > maxTension.force)) maxTension = mr;
    if (mr.force < -1e-4 && (!maxCompression || mr.force < maxCompression.force)) maxCompression = mr;
  }

  return {
    valid: true,
    determinacy,
    reactions,
    members: memberResults,
    jointOrder,
    maxTension,
    maxCompression,
  };
}

/**
 * Generates standard Civil Engineering Truss Bridge presets (Pratt, Howe, Warren)
 */
export function buildTrussPreset(
  preset: 'pratt-4' | 'howe-4' | 'warren-4',
  panelWidth = 4,
  height = 3,
  centerLoad = 40,
  sideLoad = 20
): TrussConfig {
  if (preset === 'warren-4') {
    // 4 bottom panels (nodes B0..B4), 3 top nodes centered over panels (T1..T3) -> wait: 4 bottom panels = 5 bottom nodes + 4 top nodes?
    // Standard 4-panel Warren with 5 bottom nodes (0, a, 2a, 3a, 4a) and 4 top nodes (0.5a, 1.5a, 2.5a, 3.5a):
    // j = 9, m = 4 (bot) + 3 (top) + 8 (diag) = 15, r = 3 => m + r = 18 = 2j! Exact statically determinate!
    const a = panelWidth;
    const h = height;
    const nodes = [
      { id: 'B0', label: 'A', x: 0, y: 0, support: 'pin' as const },
      { id: 'B1', label: 'B', x: a, y: 0, support: 'none' as const },
      { id: 'B2', label: 'C', x: 2 * a, y: 0, support: 'none' as const },
      { id: 'B3', label: 'D', x: 3 * a, y: 0, support: 'none' as const },
      { id: 'B4', label: 'E', x: 4 * a, y: 0, support: 'roller-y' as const },
      { id: 'T0', label: 'F', x: 0.5 * a, y: h, support: 'none' as const },
      { id: 'T1', label: 'G', x: 1.5 * a, y: h, support: 'none' as const },
      { id: 'T2', label: 'H', x: 2.5 * a, y: h, support: 'none' as const },
      { id: 'T3', label: 'I', x: 3.5 * a, y: h, support: 'none' as const },
    ];
    const members = [
      { id: 'M1', label: 'B1', start: 'B0', end: 'B1' },
      { id: 'M2', label: 'B2', start: 'B1', end: 'B2' },
      { id: 'M3', label: 'B3', start: 'B2', end: 'B3' },
      { id: 'M4', label: 'B4', start: 'B3', end: 'B4' },
      { id: 'M5', label: 'A1', start: 'T0', end: 'T1' },
      { id: 'M6', label: 'A2', start: 'T1', end: 'T2' },
      { id: 'M7', label: 'A3', start: 'T2', end: 'T3' },
      { id: 'M8', label: 'D1', start: 'B0', end: 'T0' },
      { id: 'M9', label: 'D2', start: 'T0', end: 'B1' },
      { id: 'M10', label: 'D3', start: 'B1', end: 'T1' },
      { id: 'M11', label: 'D4', start: 'T1', end: 'B2' },
      { id: 'M12', label: 'D5', start: 'B2', end: 'T2' },
      { id: 'M13', label: 'D6', start: 'T2', end: 'B3' },
      { id: 'M14', label: 'D7', start: 'B3', end: 'T3' },
      { id: 'M15', label: 'D8', start: 'T3', end: 'B4' },
    ];
    return {
      name: 'Jembatan Rangka Warren (4 Panel)',
      nodes,
      members,
      loads: [
        { nodeId: 'B1', fx: 0, fy: -sideLoad },
        { nodeId: 'B2', fx: 0, fy: -centerLoad },
        { nodeId: 'B3', fx: 0, fy: -sideLoad },
      ],
    };
  }

  // Pratt & Howe 4-panel bridge: 5 bottom nodes (B0..B4), 3 top nodes (T1..T3)
  // j = 8, m = 4 (bot) + 2 (top) + 3 (vert) + 4 (diag: B0-T1, T1-B2 or B1-T2, etc.) = 13, r = 3 => m + r = 16 = 2j!
  const a = panelWidth;
  const h = height;
  const nodes = [
    { id: 'B0', label: 'A', x: 0, y: 0, support: 'pin' as const },
    { id: 'B1', label: 'B', x: a, y: 0, support: 'none' as const },
    { id: 'B2', label: 'C', x: 2 * a, y: 0, support: 'none' as const },
    { id: 'B3', label: 'D', x: 3 * a, y: 0, support: 'none' as const },
    { id: 'B4', label: 'E', x: 4 * a, y: 0, support: 'roller-y' as const },
    { id: 'T1', label: 'F', x: a, y: h, support: 'none' as const },
    { id: 'T2', label: 'G', x: 2 * a, y: h, support: 'none' as const },
    { id: 'T3', label: 'H', x: 3 * a, y: h, support: 'none' as const },
  ];

  const isPratt = preset === 'pratt-4';
  const members = [
    { id: 'M1', label: 'B1', start: 'B0', end: 'B1' },
    { id: 'M2', label: 'B2', start: 'B1', end: 'B2' },
    { id: 'M3', label: 'B3', start: 'B2', end: 'B3' },
    { id: 'M4', label: 'B4', start: 'B3', end: 'B4' },
    { id: 'M5', label: 'A1', start: 'T1', end: 'T2' },
    { id: 'M6', label: 'A2', start: 'T2', end: 'T3' },
    { id: 'M7', label: 'V1', start: 'B1', end: 'T1' },
    { id: 'M8', label: 'V2', start: 'B2', end: 'T2' },
    { id: 'M9', label: 'V3', start: 'B3', end: 'T3' },
    { id: 'M10', label: 'D1', start: 'B0', end: 'T1' },
    // Pratt diagonals slope down toward center (T1-B2, B2-T3); Howe diagonals slope up toward center (B1-T2, T2-B3)
    isPratt
      ? { id: 'M11', label: 'D2', start: 'T1', end: 'B2' }
      : { id: 'M11', label: 'D2', start: 'B1', end: 'T2' },
    isPratt
      ? { id: 'M12', label: 'D3', start: 'B2', end: 'T3' }
      : { id: 'M12', label: 'D3', start: 'T2', end: 'B3' },
    { id: 'M13', label: 'D4', start: 'T3', end: 'B4' },
  ];

  return {
    name: isPratt ? 'Jembatan Rangka Pratt (4 Panel)' : 'Jembatan Rangka Howe (4 Panel)',
    nodes,
    members,
    loads: [
      { nodeId: 'B1', fx: 0, fy: -sideLoad },
      { nodeId: 'B2', fx: 0, fy: -centerLoad },
      { nodeId: 'B3', fx: 0, fy: -sideLoad },
    ],
  };
}
