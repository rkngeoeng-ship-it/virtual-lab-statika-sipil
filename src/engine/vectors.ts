import type { Couple2D, VectorForce2D } from './types';

export interface VectorAnalysisResult {
  components: {
    id: string;
    label: string;
    fx: number;
    fy: number;
    momentOriginCW: number;
    momentPivotCW: number;
  }[];
  sumFx: number;
  sumFy: number;
  resultant: number;
  resultantAngleDeg: number; // CCW from +X
  polygonPoints: { x: number; y: number; label: string }[];
  totalMomentPivotCW: number; // positive clockwise
  totalMomentOriginCW: number;
  perpendicularDist: number; // d = |M_pivot| / R
  xIntercept: number | null; // line of action intersection with y = 0
  yIntercept: number | null; // line of action intersection with x = 0
  varignonCheckDiff: number;
}

export function solveVectors2D(
  forces: VectorForce2D[],
  couples: Couple2D[] = [],
  pivot: { x: number; y: number } = { x: 0, y: 0 }
): VectorAnalysisResult {
  let sumFx = 0;
  let sumFy = 0;
  let totalMomentOriginCW = 0;
  let totalMomentPivotCW = 0;

  const polygonPoints: { x: number; y: number; label: string }[] = [{ x: 0, y: 0, label: 'O' }];
  let px = 0;
  let py = 0;

  const components = forces.map((f) => {
    const rad = (f.angleDeg * Math.PI) / 180;
    const fx = f.magnitude * Math.cos(rad);
    const fy = f.magnitude * Math.sin(rad);

    sumFx += fx;
    sumFy += fy;
    px += fx;
    py += fy;
    polygonPoints.push({ x: px, y: py, label: f.label });

    // Standard Civil Engineering CW-positive moment in X-right, Y-up coordinates:
    // M_CCW = (x - x0)*Fy - (y - y0)*Fx  =>  M_CW = -(x - x0)*Fy + (y - y0)*Fx
    const momentOriginCW = -f.x * fy + f.y * fx;
    const momentPivotCW = -(f.x - pivot.x) * fy + (f.y - pivot.y) * fx;

    totalMomentOriginCW += momentOriginCW;
    totalMomentPivotCW += momentPivotCW;

    return {
      id: f.id,
      label: f.label,
      fx,
      fy,
      momentOriginCW,
      momentPivotCW,
    };
  });

  for (const c of couples) {
    totalMomentOriginCW += c.momentCW;
    totalMomentPivotCW += c.momentCW;
  }

  const resultant = Math.hypot(sumFx, sumFy);
  let resultantAngleDeg = (Math.atan2(sumFy, sumFx) * 180) / Math.PI;
  if (resultantAngleDeg < 0) resultantAngleDeg += 360;

  const perpendicularDist = resultant > 1e-6 ? Math.abs(totalMomentPivotCW) / resultant : 0;

  // Line of action satisfies: -x * Ry + y * Rx = totalMomentOriginCW
  const xIntercept = Math.abs(sumFy) > 1e-6 ? -totalMomentOriginCW / sumFy : null;
  const yIntercept = Math.abs(sumFx) > 1e-6 ? totalMomentOriginCW / sumFx : null;

  // Varignon verification: Moment of resultant at xIntercept about pivot
  let varignonCheckDiff = 0;
  if (xIntercept !== null) {
    const mResultant = -(xIntercept - pivot.x) * sumFy + (0 - pivot.y) * sumFx;
    varignonCheckDiff = Math.abs(mResultant - totalMomentPivotCW);
  } else if (yIntercept !== null) {
    const mResultant = -(0 - pivot.x) * sumFy + (yIntercept - pivot.y) * sumFx;
    varignonCheckDiff = Math.abs(mResultant - totalMomentPivotCW);
  }

  return {
    components,
    sumFx,
    sumFy,
    resultant,
    resultantAngleDeg,
    polygonPoints,
    totalMomentPivotCW,
    totalMomentOriginCW,
    perpendicularDist,
    xIntercept,
    yIntercept,
    varignonCheckDiff,
  };
}
