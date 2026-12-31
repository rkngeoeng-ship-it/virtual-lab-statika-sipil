import { solveBeam } from './beamSolver';
import { buildTrussPreset, solveTruss } from './trussSolver';
import type { BeamConfig } from './types';

export interface InfluencePoint {
  x: number; // position of unit load P = 1
  value: number;
}

export interface BeamInfluenceResult {
  points: InfluencePoint[];
  maxPos: { x: number; value: number };
  maxNeg: { x: number; value: number };
}

export interface MovingTrainAxle {
  load: number; // kN
  offsetBehindLead: number; // m behind front axle (>= 0)
}

export interface MovingTrainEnvelope {
  maxPosValue: number;
  maxPosLeadX: number;
  maxNegValue: number;
  maxNegLeadX: number;
}

export type BeamInfluenceMetric = 'RA' | 'RB' | 'DC' | 'MC';

/**
 * Computes exact influence line for Simple, Overhanging, or Gerber Beam
 */
export function computeBeamInfluenceLine(
  baseBeam: Omit<BeamConfig, 'pointLoads' | 'moments' | 'distributedLoads'>,
  metric: BeamInfluenceMetric,
  sectionC: number
): BeamInfluenceResult {
  const L = baseBeam.length;
  const xSet = new Set<number>([0, L, baseBeam.supportA, baseBeam.supportB, sectionC]);
  if (baseBeam.supportC !== undefined) xSet.add(baseBeam.supportC);
  if (baseBeam.hingeX !== undefined) xSet.add(baseBeam.hingeX);

  const steps = 160;
  for (let i = 0; i <= steps; i++) {
    xSet.add(Number(((L * i) / steps).toFixed(4)));
  }

  const sortedX = Array.from(xSet)
    .filter((x) => x >= 0 && x <= L)
    .sort((a, b) => a - b);

  const points: InfluencePoint[] = [];

  const evalMetric = (unitX: number, side?: 'left' | 'right'): number => {
    const res = solveBeam({
      ...baseBeam,
      pointLoads: [{ id: 'u', x: unitX, magnitude: 1, angleDeg: 90 }],
      moments: [],
      distributedLoads: [],
    });
    if (!res.valid) return 0;
    if (metric === 'RA') return res.reactions.RAv;
    if (metric === 'RB') return res.reactions.RBv;

    // Evaluate at sectionC; if unitX == sectionC, pick appropriate limit
    const eps = 1e-4;
    const queryX =
      side === 'left'
        ? Math.min(L, sectionC + eps) // load just left of C => evaluate right of load
        : side === 'right'
        ? Math.max(0, sectionC - eps)
        : sectionC;

    // Find closest point in res.points
    let best = res.points[0];
    let bestDiff = Math.abs(best.x - queryX);
    for (const pt of res.points) {
      const diff = Math.abs(pt.x - queryX);
      if (diff < bestDiff) {
        best = pt;
        bestDiff = diff;
      }
    }
    return metric === 'DC' ? best.D : best.M;
  };

  for (const x of sortedX) {
    if (metric === 'DC' && Math.abs(x - sectionC) < 1e-5) {
      if (x > 1e-4) {
        points.push({ x, value: clean(evalMetric(x - 1e-4, 'left')) });
      }
      if (x < L - 1e-4) {
        points.push({ x, value: clean(evalMetric(x + 1e-4, 'right')) });
      }
    } else {
      points.push({ x, value: clean(evalMetric(x)) });
    }
  }

  let maxPos = { x: 0, value: -Infinity };
  let maxNeg = { x: 0, value: Infinity };
  for (const pt of points) {
    if (pt.value > maxPos.value) maxPos = pt;
    if (pt.value < maxNeg.value) maxNeg = pt;
  }
  if (maxPos.value < 0) maxPos = { x: 0, value: 0 };
  if (maxNeg.value > 0) maxNeg = { x: 0, value: 0 };

  return { points, maxPos, maxNeg };
}

export function sampleInfluenceAt(points: InfluencePoint[], x: number): number {
  if (points.length === 0) return 0;
  if (x < points[0].x || x > points[points.length - 1].x) return 0;
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    if (x >= p1.x - 1e-6 && x <= p2.x + 1e-6) {
      if (Math.abs(p2.x - p1.x) < 1e-6) return p2.value;
      const t = (x - p1.x) / (p2.x - p1.x);
      return p1.value + t * (p2.value - p1.value);
    }
  }
  return 0;
}

export function evaluateMovingTrain(
  ilPoints: InfluencePoint[],
  beamLength: number,
  axles: MovingTrainAxle[]
): MovingTrainEnvelope {
  const maxOffset = Math.max(0, ...axles.map((a) => a.offsetBehindLead));
  let maxPosValue = -Infinity;
  let maxPosLeadX = 0;
  let maxNegValue = Infinity;
  let maxNegLeadX = 0;

  const step = 0.1;
  for (let leadX = 0; leadX <= beamLength + maxOffset; leadX += step) {
    let total = 0;
    for (const ax of axles) {
      const xPos = leadX - ax.offsetBehindLead;
      if (xPos >= 0 && xPos <= beamLength) {
        total += ax.load * sampleInfluenceAt(ilPoints, xPos);
      }
    }
    if (total > maxPosValue) {
      maxPosValue = total;
      maxPosLeadX = Number(leadX.toFixed(2));
    }
    if (total < maxNegValue) {
      maxNegValue = total;
      maxNegLeadX = Number(leadX.toFixed(2));
    }
  }

  return {
    maxPosValue: clean(Math.max(0, maxPosValue)),
    maxPosLeadX,
    maxNegValue: clean(Math.min(0, maxNegValue)),
    maxNegLeadX,
  };
}

/**
 * Computes Influence Line for a target member in a 4-panel Pratt / Howe / Warren Truss Bridge
 * accounting for floor stringer transfer to bottom panel joints B0..B4!
 */
export function computeTrussInfluenceLine(
  preset: 'pratt-4' | 'howe-4' | 'warren-4',
  panelWidth: number,
  height: number,
  targetMemberId: string
): {
  panelPoints: { nodeId: string; x: number; value: number }[];
  points: InfluencePoint[];
  hasStressReversal: boolean;
  maxTension: { x: number; value: number };
  maxCompression: { x: number; value: number };
} {
  const bottomIds = ['B0', 'B1', 'B2', 'B3', 'B4'];
  const panelPoints: { nodeId: string; x: number; value: number }[] = [];

  for (let i = 0; i < bottomIds.length; i++) {
    const cfg = buildTrussPreset(preset, panelWidth, height, 0, 0);
    cfg.loads = [{ nodeId: bottomIds[i], fx: 0, fy: -1 }];
    const res = solveTruss(cfg);
    const mem = res.members.find((m) => m.id === targetMemberId);
    panelPoints.push({
      nodeId: bottomIds[i],
      x: i * panelWidth,
      value: clean(mem?.force ?? 0),
    });
  }

  // Piecewise linear between bottom panel points due to stringer/floor-beam transfer
  const points: InfluencePoint[] = [];
  for (let i = 0; i < panelPoints.length - 1; i++) {
    const p1 = panelPoints[i];
    const p2 = panelPoints[i + 1];
    const segs = 20;
    for (let s = 0; s < segs; s++) {
      const t = s / segs;
      points.push({
        x: p1.x + t * (p2.x - p1.x),
        value: clean(p1.value + t * (p2.value - p1.value)),
      });
    }
  }
  points.push({
    x: panelPoints[panelPoints.length - 1].x,
    value: panelPoints[panelPoints.length - 1].value,
  });

  let maxTension = { x: 0, value: 0 };
  let maxCompression = { x: 0, value: 0 };
  for (const pt of panelPoints) {
    if (pt.value > maxTension.value) maxTension = { x: pt.x, value: pt.value };
    if (pt.value < maxCompression.value) maxCompression = { x: pt.x, value: pt.value };
  }

  const hasStressReversal = maxTension.value > 1e-4 && maxCompression.value < -1e-4;

  return {
    panelPoints,
    points,
    hasStressReversal,
    maxTension,
    maxCompression,
  };
}

function clean(v: number): number {
  return Math.abs(v) < 1e-7 ? 0 : v;
}
