import type { BeamConfig, BeamDiagramPoint, BeamResult, DistributedLoad } from './types';

function distLoadResultant(dl: DistributedLoad): { Q: number; xBar: number } {
  const len = dl.x2 - dl.x1;
  if (len <= 0) return { Q: 0, xBar: dl.x1 };
  const Q = 0.5 * (dl.q1 + dl.q2) * len;
  if (Math.abs(dl.q1 + dl.q2) < 1e-9) {
    return { Q: 0, xBar: dl.x1 + len / 2 };
  }
  const localBar = (len / 3) * ((dl.q1 + 2 * dl.q2) / (dl.q1 + dl.q2));
  return { Q, xBar: dl.x1 + localBar };
}

/**
 * Computes resultant vertical downward force and moment about xCut from
 * the portion of distributed load lying in [xStart, xEnd] (where xStart < xEnd <= xCut).
 */
function partialDistLoadEffect(
  dl: DistributedLoad,
  xCut: number
): { forceDown: number; momentAtCutCCW: number } {
  if (xCut <= dl.x1 || dl.x2 <= dl.x1) return { forceDown: 0, momentAtCutCCW: 0 };
  const a = dl.x1;
  const b = Math.min(xCut, dl.x2);
  const len = b - a;
  const totalLen = dl.x2 - dl.x1;
  const qb = dl.q1 + ((dl.q2 - dl.q1) * len) / totalLen;
  const forceDown = 0.5 * (dl.q1 + qb) * len;
  if (Math.abs(dl.q1 + qb) < 1e-12) return { forceDown: 0, momentAtCutCCW: 0 };
  const xBar = a + (len / 3) * ((dl.q1 + 2 * qb) / (dl.q1 + qb));
  // Downward force to the left of xCut produces negative (hogging) bending moment at xCut
  const momentAtCutCCW = forceDown * (xCut - xBar);
  return { forceDown, momentAtCutCCW };
}

function partialDistLoadInRange(
  dl: DistributedLoad,
  rangeStart: number,
  rangeEnd: number
): { Q: number; xBar: number } {
  const a = Math.max(dl.x1, rangeStart);
  const b = Math.min(dl.x2, rangeEnd);
  if (b <= a || dl.x2 <= dl.x1) return { Q: 0, xBar: a };
  const totalLen = dl.x2 - dl.x1;
  const qa = dl.q1 + ((dl.q2 - dl.q1) * (a - dl.x1)) / totalLen;
  const qb = dl.q1 + ((dl.q2 - dl.q1) * (b - dl.x1)) / totalLen;
  const len = b - a;
  const Q = 0.5 * (qa + qb) * len;
  if (Math.abs(qa + qb) < 1e-12) return { Q: 0, xBar: a + len / 2 };
  const xBar = a + (len / 3) * ((qa + 2 * qb) / (qa + qb));
  return { Q, xBar };
}

export function solveBeam(config: BeamConfig): BeamResult {
  const { type, length: L, supportA, supportB, supportC, hingeX, pointLoads, moments, distributedLoads } = config;

  if (L <= 0) {
    return invalidBeam('Panjang bentang harus lebih besar dari 0.');
  }

  // External force components (Fx rightward +, Fy downward +)
  let totalFxExt = 0;
  let totalFyDown = 0;
  let totalMomentAboutA_CW = 0; // Clockwise positive about supportA

  for (const pl of pointLoads) {
    const rad = (pl.angleDeg * Math.PI) / 180;
    const fx = pl.magnitude * Math.cos(rad);
    const fyDown = pl.magnitude * Math.sin(rad);
    totalFxExt += fx;
    totalFyDown += fyDown;
    totalMomentAboutA_CW += fyDown * (pl.x - supportA);
  }

  for (const m of moments) {
    totalMomentAboutA_CW += m.magnitudeCW;
  }

  for (const dl of distributedLoads) {
    const { Q, xBar } = distLoadResultant(dl);
    totalFyDown += Q;
    totalMomentAboutA_CW += Q * (xBar - supportA);
  }

  const RAh = -totalFxExt;
  let RAv = 0;
  let RBv = 0;
  let RCv: number | undefined;
  let MA_cw: number | undefined;
  let hingeV: number | undefined;

  if (type === 'cantilever') {
    RAv = totalFyDown;
    // Sum M_A = 0 => MA_cw + totalMomentAboutA_CW = 0 => MA_cw = -totalMomentAboutA_CW
    MA_cw = -totalMomentAboutA_CW;
  } else if (type === 'simple' || type === 'overhang') {
    const spanAB = supportB - supportA;
    if (Math.abs(spanAB) < 1e-6) {
      return invalidBeam('Posisi tumpuan A dan B tidak boleh berimpit.');
    }
    // Sum M_A = 0 (CW+): totalMomentAboutA_CW - RBv * (xB - xA) = 0
    RBv = totalMomentAboutA_CW / spanAB;
    RAv = totalFyDown - RBv;
  } else if (type === 'gerber') {
    const xC = supportC ?? L;
    const xS = hingeX ?? (supportB + xC) / 2;
    if (!(supportA < supportB && supportB < xC)) {
      return invalidBeam('Untuk Balok Gerber, posisi tumpuan harus memenuhi xA < xB < xC.');
    }
    if (xS > supportB && xS < xC) {
      // Hinge S in span B-C => Segment S-C is child beam supported at S and C
      // Sum M_S (right side S..L) = 0 (CW+):
      // M_loads_right_about_S - RCv * (xC - xS) = 0
      let rightMomentAboutS_CW = 0;
      let rightFyDown = 0;
      for (const pl of pointLoads) {
        if (pl.x >= xS - 1e-9) {
          const fyDown = pl.magnitude * Math.sin((pl.angleDeg * Math.PI) / 180);
          rightFyDown += fyDown;
          rightMomentAboutS_CW += fyDown * (pl.x - xS);
        }
      }
      for (const m of moments) {
        if (m.x >= xS - 1e-9) {
          rightMomentAboutS_CW += m.magnitudeCW;
        }
      }
      for (const dl of distributedLoads) {
        const { Q, xBar } = partialDistLoadInRange(dl, xS, L);
        rightFyDown += Q;
        rightMomentAboutS_CW += Q * (xBar - xS);
      }
      RCv = rightMomentAboutS_CW / (xC - xS);
      hingeV = rightFyDown - RCv; // downward force transferred from child S-C onto parent A-B-S

      // Parent beam A-B-S: Sum M_A = 0 => totalMomentAboutA_CW - RBv*(xB-xA) - RCv*(xC-xA) = 0
      RBv = (totalMomentAboutA_CW - RCv * (xC - supportA)) / (supportB - supportA);
      RAv = totalFyDown - RBv - RCv;
    } else if (xS > supportA && xS < supportB) {
      // Hinge S in span A-B => Segment 0..S is child beam supported at A and S
      let leftMomentAboutS_CW = 0;
      let leftFyDown = 0;
      for (const pl of pointLoads) {
        if (pl.x <= xS + 1e-9) {
          const fyDown = pl.magnitude * Math.sin((pl.angleDeg * Math.PI) / 180);
          leftFyDown += fyDown;
          leftMomentAboutS_CW += fyDown * (pl.x - xS); // negative since x < xS
        }
      }
      for (const m of moments) {
        if (m.x <= xS + 1e-9) {
          leftMomentAboutS_CW += m.magnitudeCW;
        }
      }
      for (const dl of distributedLoads) {
        const { Q, xBar } = partialDistLoadInRange(dl, 0, xS);
        leftFyDown += Q;
        leftMomentAboutS_CW += Q * (xBar - xS);
      }
      // Sum M_S (left) = 0 (CW+): RAv * (xS - xA) + leftMomentAboutS_CW = 0
      RAv = -leftMomentAboutS_CW / (xS - supportA);
      hingeV = leftFyDown - RAv;

      // Global equilibrium about B:
      // Sum M_A = 0: totalMomentAboutA_CW - RBv*(xB-xA) - RCv*(xC-xA) = 0
      // Sum Fy = 0: RBv + RCv = totalFyDown - RAv
      const remFy = totalFyDown - RAv;
      RCv = (totalMomentAboutA_CW - remFy * (supportB - supportA)) / (xC - supportB);
      RBv = remFy - RCv;
    } else {
      return invalidBeam('Sendi Gerber (S) harus terletak di antara tumpuan A-B atau B-C.');
    }
  }

  // Collect exact critical x coordinates to preserve crisp discontinuities
  const criticalSet = new Set<number>([0, L, supportA]);
  if (type !== 'cantilever') criticalSet.add(supportB);
  if (type === 'gerber') {
    criticalSet.add(supportC ?? L);
    if (hingeX !== undefined) criticalSet.add(hingeX);
  }
  for (const pl of pointLoads) criticalSet.add(clamp(pl.x, 0, L));
  for (const m of moments) criticalSet.add(clamp(m.x, 0, L));
  for (const dl of distributedLoads) {
    criticalSet.add(clamp(dl.x1, 0, L));
    criticalSet.add(clamp(dl.x2, 0, L));
  }

  const samples = 240;
  for (let i = 0; i <= samples; i++) {
    criticalSet.add(Number(((L * i) / samples).toFixed(6)));
  }

  const sortedX = Array.from(criticalSet).sort((a, b) => a - b);
  const eps = 1e-6;

  // Helper to evaluate internal forces at x (includeAtX determines x+ vs x-)
  const evalAt = (x: number, includeAtX: boolean): BeamDiagramPoint => {
    const isLeft = (pos: number) => (includeAtX ? pos <= x + eps : pos < x - eps);

    let sumFxLeft = 0;
    let D = 0;
    let M = 0;

    // Reaction A
    if (isLeft(supportA)) {
      sumFxLeft += RAh;
      D += RAv;
      M += RAv * (x - supportA);
      if (MA_cw !== undefined) {
        M += MA_cw;
      }
    }

    // Reaction B
    if (type !== 'cantilever' && isLeft(supportB)) {
      D += RBv;
      M += RBv * (x - supportB);
    }

    // Reaction C (Gerber)
    if (type === 'gerber' && RCv !== undefined) {
      const xC = supportC ?? L;
      if (isLeft(xC)) {
        D += RCv;
        M += RCv * (x - xC);
      }
    }

    // Point loads
    for (const pl of pointLoads) {
      if (isLeft(pl.x)) {
        const rad = (pl.angleDeg * Math.PI) / 180;
        const fx = pl.magnitude * Math.cos(rad);
        const fyDown = pl.magnitude * Math.sin(rad);
        sumFxLeft += fx;
        D -= fyDown;
        M -= fyDown * (x - pl.x);
      }
    }

    // External moments
    for (const m of moments) {
      if (isLeft(m.x)) {
        M += m.magnitudeCW;
      }
    }

    // Distributed loads (continuous)
    for (const dl of distributedLoads) {
      const { forceDown, momentAtCutCCW } = partialDistLoadEffect(dl, x);
      D -= forceDown;
      M -= momentAtCutCCW;
    }

    // Normal force: Tension +, Compression - => N = -sumFxLeft
    const N = -sumFxLeft;

    return {
      x,
      N: cleanZero(N),
      D: cleanZero(D),
      M: cleanZero(M),
    };
  };

  // Identify exact discontinuity positions (supports, point loads, moments)
  const discPositions = new Set<number>([supportA]);
  if (type !== 'cantilever') discPositions.add(supportB);
  if (type === 'gerber' && supportC !== undefined) discPositions.add(supportC);
  for (const pl of pointLoads) discPositions.add(clamp(pl.x, 0, L));
  for (const m of moments) discPositions.add(clamp(m.x, 0, L));

  const points: BeamDiagramPoint[] = [];
  for (const x of sortedX) {
    const isDisc = Array.from(discPositions).some((d) => Math.abs(d - x) < 1e-5);
    if (isDisc) {
      if (x > 1e-6) points.push(evalAt(x, false));
      points.push(evalAt(x, true));
    } else {
      points.push(evalAt(x, true));
    }
  }

  // Refine exact zero-shear crossing (where local M extremum occurs!)
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    if (p2.x - p1.x > 1e-5 && p1.D * p2.D < 0) {
      // Binary search for D(x) = 0
      let lo = p1.x;
      let hi = p2.x;
      const dLo = p1.D;
      for (let iter = 0; iter < 24; iter++) {
        const mid = (lo + hi) / 2;
        const dMid = evalAt(mid, true).D;
        if (dLo * dMid <= 0) hi = mid;
        else lo = mid;
      }
      const xZero = (lo + hi) / 2;
      points.push(evalAt(xZero, true));
    }
  }

  // Keep points ordered by x (preserving before/after order at discontinuities)
  points.sort((a, b) => a.x - b.x);

  // Extrema
  let maxM = { x: points[0].x, value: points[0].M };
  let minM = { x: points[0].x, value: points[0].M };
  let maxD = { x: points[0].x, value: points[0].D };
  let minD = { x: points[0].x, value: points[0].D };
  let maxAbsN = { x: points[0].x, value: points[0].N };

  for (const pt of points) {
    if (pt.M > maxM.value) maxM = { x: pt.x, value: pt.M };
    if (pt.M < minM.value) minM = { x: pt.x, value: pt.M };
    if (pt.D > maxD.value) maxD = { x: pt.x, value: pt.D };
    if (pt.D < minD.value) minD = { x: pt.x, value: pt.D };
    if (Math.abs(pt.N) > Math.abs(maxAbsN.value)) maxAbsN = { x: pt.x, value: pt.N };
  }

  const sumFx = RAh + totalFxExt;
  const sumFy = RAv + RBv + (RCv ?? 0) - totalFyDown;
  const sumMA =
    totalMomentAboutA_CW +
    (MA_cw ?? 0) -
    (type !== 'cantilever' ? RBv * (supportB - supportA) : 0) -
    (type === 'gerber' && RCv !== undefined ? RCv * ((supportC ?? L) - supportA) : 0);

  return {
    valid: true,
    reactions: {
      RAv: cleanZero(RAv),
      RAh: cleanZero(RAh),
      RBv: cleanZero(RBv),
      RCv: RCv !== undefined ? cleanZero(RCv) : undefined,
      MA_cw: MA_cw !== undefined ? cleanZero(MA_cw) : undefined,
      hingeV: hingeV !== undefined ? cleanZero(hingeV) : undefined,
    },
    points,
    extrema: { maxM, minM, maxD, minD, maxAbsN },
    equilibriumCheck: {
      sumFx: cleanZero(sumFx),
      sumFy: cleanZero(sumFy),
      sumMA: cleanZero(sumMA),
    },
  };
}

export function evaluateBeamAtX(config: BeamConfig, x: number): BeamDiagramPoint {
  const res = solveBeam(config);
  if (!res.valid || res.points.length === 0) return { x, N: 0, D: 0, M: 0 };
  // Find point closest to x (preferring right limit)
  let best = res.points[0];
  let bestDist = Math.abs(best.x - x);
  for (const pt of res.points) {
    const d = Math.abs(pt.x - x);
    if (d <= bestDist + 1e-6) {
      best = pt;
      bestDist = d;
    }
  }
  return best;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function cleanZero(v: number): number {
  return Math.abs(v) < 1e-7 ? 0 : v;
}

function invalidBeam(error: string): BeamResult {
  return {
    valid: false,
    error,
    reactions: { RAv: 0, RAh: 0, RBv: 0 },
    points: [],
    extrema: {
      maxM: { x: 0, value: 0 },
      minM: { x: 0, value: 0 },
      maxD: { x: 0, value: 0 },
      minD: { x: 0, value: 0 },
      maxAbsN: { x: 0, value: 0 },
    },
    equilibriumCheck: { sumFx: 0, sumFy: 0, sumMA: 0 },
  };
}
