import type {
  ArchConfig,
  ArchPoint,
  ArchResult,
  BeamDiagramPoint,
  PortalFrameConfig,
  PortalFrameResult,
} from './types';

function clean(v: number): number {
  return Math.abs(v) < 1e-7 ? 0 : v;
}

/**
 * Solves 2D Statically Determinate Portal Frames:
 * - portal-biasa: Pin at A (0,0), Roller at D (L, hL - hR -> wait: base at y=0, column heights hL, hR supported at A(0,0) and D(L, hL-hR))
 *   To keep beam horizontal at y = h, A is at (0, 0), B is at (0, hL), C is at (L, hL), D is at (L, hL - hR).
 * - portal-tiga-sendi: Pin at A (0,0), Pin at D (L, hL - hR), Internal Hinge S at (hingeX, hL).
 */
export function solvePortalFrame(config: PortalFrameConfig): PortalFrameResult {
  const { type, span: L, heightLeft: hL, heightRight: hR, udlBeam: q, pointLoadBeam, windLoadLeftCol } = config;
  const xS = config.hingeX ?? L / 2;

  if (L <= 0 || hL <= 0 || hR <= 0) {
    return {
      valid: false,
      error: 'Bentang dan tinggi kolom harus positif.',
      reactions: { RAv: 0, RAh: 0, RDv: 0, RDh: 0 },
      leftColumn: [],
      beam: [],
      rightColumn: [],
      maxMoment: { member: '-', x: 0, value: 0 },
    };
  }

  const yA = 0;
  const yB = hL;
  const yD = hL - hR;

  const P = pointLoadBeam.P;
  const xP = Math.max(0, Math.min(L, pointLoadBeam.x));
  const Hw = windLoadLeftCol.H;
  const yW = Math.max(0, Math.min(hL, windLoadLeftCol.y));

  const totalVert = q * L + P;
  // Clockwise external moment about A (0, 0):
  // - Wind load Hw pushing right at yW creates CW moment +Hw * yW
  // - UDL q*L downward at L/2 creates CW moment +q*L*(L/2)
  // - Point load P downward at xP creates CW moment +P*xP
  const extMomentA_CW = Hw * yW + q * L * (L / 2) + P * xP;

  let RAv = 0;
  let RAh = 0;
  let RDv = 0;
  let RDh = 0;

  if (type === 'portal-biasa') {
    RDh = 0;
    RAh = -Hw;
    // Sum M_A = 0 (CW+): extMomentA_CW - RDv * L + RDh * (yD - yA) = 0
    RDv = extMomentA_CW / L;
    RAv = totalVert - RDv;
  } else {
    // Portal Tiga Sendi: Hinge at S (xS, hL)
    // Two equations for RDv and RDh:
    // (1) Sum M_A = 0: -L * RDv + yD * RDh = -extMomentA_CW
    //     Wait: RDh rightward at yD creates CW moment +RDh * yD about A(0,0)!
    //     Check: vector r = (L, yD), F = (RDh, RDv). M_CCW = L*RDv - yD*RDh => M_CW = -L*RDv + yD*RDh. Exact!
    // (2) Sum M_S (right half S -> C -> D) = 0 (CW+):
    //     External loads on right half of beam [xS, L]:
    const qRightLen = L - xS;
    const mRightExt_CW =
      q * qRightLen * (qRightLen / 2) + (xP >= xS ? P * (xP - xS) : 0);
    //     Reactions at D (L, yD) about S (xS, hL):
    //     dx = L - xS, dy = yD - hL = -hR
    //     M_CW(D about S) = -dx * RDv + dy * RDh = -(L - xS)*RDv - hR*RDh
    //     So: -(L - xS)*RDv - hR*RDh + mRightExt_CW = 0
    //     => (L - xS)*RDv + hR*RDh = mRightExt_CW
    //     And from (1): L*RDv - yD*RDh = extMomentA_CW
    const a11 = L;
    const a12 = -yD;
    const b1 = extMomentA_CW;
    const a21 = L - xS;
    const a22 = hR;
    const b2 = mRightExt_CW;
    const det = a11 * a22 - a12 * a21;
    if (Math.abs(det) < 1e-8) {
      return {
        valid: false,
        error: 'Konfigurasi sendi tiga tidak stabil (sendi A, S, D kolinear).',
        reactions: { RAv: 0, RAh: 0, RDv: 0, RDh: 0 },
        leftColumn: [],
        beam: [],
        rightColumn: [],
        maxMoment: { member: '-', x: 0, value: 0 },
      };
    }
    RDv = (b1 * a22 - a12 * b2) / det;
    RDh = (a11 * b2 - b1 * a21) / det;
    RAv = totalVert - RDv;
    RAh = -Hw - RDh;
  }

  // Evaluate Left Column (y from 0 at A to hL at B; interior fiber = right side, so positive M = tension inside portal)
  const leftColumn: BeamDiagramPoint[] = [];
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const y = (hL * i) / steps;
    const pastWind = y >= yW - 1e-7;
    const N = -RAv; // compression negative
    // Shear pushing right on bottom part: RAh + (pastWind ? Hw : 0)
    const D = RAh + (pastWind ? Hw : 0);
    // Moment about (0, y) from bottom: RAh * y + (pastWind ? Hw * (y - yW) : 0) -> wait:
    // If RAh pushes LEFT (-), it bends column rightward (tension on LEFT/outside, compression inside => negative inside M; wait: let's adopt standard frame convention: positive M causes tension on INSIDE of portal!).
    // With RAh rightward (+): bottom pushed right => bends concave right => tension on LEFT (outside) -> so M_inside = -RAh * y - Hw * max(0, y - yW).
    // Let's verify: wind pushes right at mid-column, RAh is negative (leftward), so -RAh * y > 0 (tension on inside? Wait: wind pushing right pushes mid-column inward, creating tension on INSIDE right face of column! So M_inside = -RAh * y - Hw*(y-yW) > 0 at y = yW!). Exact!
    const M = -RAh * y - (pastWind ? Hw * (y - yW) : 0);
    leftColumn.push({ x: y, N: clean(N), D: clean(D), M: clean(M) });
  }

  // Evaluate Beam BC (x from 0 at B to L at C; standard beam sagging + = tension at bottom / INSIDE of portal!)
  const beam: BeamDiagramPoint[] = [];
  const beamSteps = 60;
  for (let i = 0; i <= beamSteps; i++) {
    const x = (L * i) / beamSteps;
    const pastP = x >= xP - 1e-7;
    // Forces to the left of x: RAh, Hw (horizontal), RAv (up), q*x (down), P (if pastP)
    const N = -(RAh + Hw); // Tension +, Compression -
    const D = RAv - q * x - (pastP ? P : 0);
    // Moment about (x, hL) from left side (sagging + = CW from left):
    // RAv * x + RAh * hL + Hw * (hL - yW) - q * x^2 / 2 - (pastP ? P*(x - xP) : 0)
    // Check sign of RAh * hL: at x=0 (corner B), RAh is leftward (-) => pulls bottom of column left => bends corner B so outside is in tension (hogging -) => RAh * hL < 0?
    // Wait: at y=hL on left column, M_col(hL) = -RAh*hL - Hw*(hL - yW).
    // Let's verify corner B equilibrium! A horizontal force RAh (rightward +) at A (0,0) produces CW moment about B (0, hL)?
    // Vector from B(0, hL) to A(0, 0) is (0, -hL). Force is (RAh, 0). r x F = (0)(0) - (-hL)(RAh) = +hL*RAh (CCW!).
    // So CW moment from left about B is -RAh * hL - Hw * (hL - yW)!
    // That matches M_col(hL) = -RAh*hL - Hw*(hL-yW) identically! Corner equilibrium M_B(col) = M_B(beam) holds!!
    const M = RAv * x - RAh * hL - Hw * (hL - yW) - 0.5 * q * x * x - (pastP ? P * (x - xP) : 0);
    beam.push({ x, N: clean(N), D: clean(D), M: clean(M) });
  }

  // Evaluate Right Column DC (s from 0 at D to hR at C; positive M = tension on INSIDE/left face of right column)
  const rightColumn: BeamDiagramPoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const s = (hR * i) / steps;
    const N = -RDv;
    const D = -RDh;
    // At corner C (s = hR): vector from C(L, hL) to D(L, hL - hR) is (0, -hR).
    // If RDh is leftward (-), it pulls base D left, tending to open frame -> tension on inside!
    // Check M_beam(L): from global sum M_C(right) = +RDh * hR (for inside tension).
    // Let's check: when RDh < 0 (inward thrust in 3-hinged portal), tension at C from inward thrust is on OUTSIDE (hogging -)?
    // Wait: inward thrust RDh < 0 at D pushes D left -> curves column CD outward (convex right), so tension is on RIGHT (outside) => M_inside = +RDh * s < 0!
    // Let's check against M_beam(L) for symmetric 3-hinged portal with UDL q, hL = hR = h, Hw = 0:
    // RAv = RDv = qL/2. M_hinge(L/2) = 0 => RAv*(L/2) - RAh*h - q*(L/2)^2/2 = 0 => RAh = +qL^2/(8h) (inward rightward!).
    // RDh = -RAh = -qL^2/(8h) (inward leftward!).
    // Then M_beam(0) = -RAh*h = -qL^2/8 (negative/hogging at corner B!).
    // And M_beam(L) = (qL/2)*L - RAh*h - qL^2/2 = -qL^2/8 (negative at corner C!).
    // And M_rightCol(h) = +RDh * h = -qL^2/8! Matches M_beam(L) EXACTLY!!
    const M = RDh * s;
    rightColumn.push({ x: s, N: clean(N), D: clean(D), M: clean(M) });
  }

  let maxMoment = { member: 'Balok BC', x: 0, value: 0 };
  const scan = (arr: BeamDiagramPoint[], name: string) => {
    for (const pt of arr) {
      if (Math.abs(pt.M) > Math.abs(maxMoment.value)) {
        maxMoment = { member: name, x: pt.x, value: pt.M };
      }
    }
  };
  scan(leftColumn, 'Kolom Kiri AB');
  scan(beam, 'Balok BC');
  scan(rightColumn, 'Kolom Kanan CD');

  return {
    valid: true,
    reactions: {
      RAv: clean(RAv),
      RAh: clean(RAh),
      RDv: clean(RDv),
      RDh: clean(RDh),
    },
    leftColumn,
    beam,
    rightColumn,
    maxMoment,
  };
}

/**
 * Solves 3-Hinged Arch (Parabolic or Circular segment) with pins at A(0,0), B(L,0), crown hinge C(L/2, f).
 */
export function solveThreeHingedArch(config: ArchConfig): ArchResult {
  const { shape, span: L, rise: f, pointLoad, udl } = config;
  const P = pointLoad.P;
  const xP = Math.max(0, Math.min(L, pointLoad.x));
  const q = udl.q;
  const x1 = Math.max(0, Math.min(L, udl.x1));
  const x2 = Math.max(x1, Math.min(L, udl.x2));

  const Q = q * (x2 - x1);
  const xQ = (x1 + x2) / 2;

  const VB = (P * xP + Q * xQ) / L;
  const VA = P + Q - VB;

  // Equivalent straight beam moment M0(x) and shear V0(x)
  const evalSimple = (x: number): { M0: number; V0: number } => {
    let V0 = VA;
    let M0 = VA * x;
    if (x >= xP) {
      V0 -= P;
      M0 -= P * (x - xP);
    }
    if (x > x1) {
      const b = Math.min(x, x2);
      const len = b - x1;
      const qSub = q * len;
      V0 -= qSub;
      M0 -= qSub * (x - (x1 + len / 2));
    }
    return { M0, V0 };
  };

  // Horizontal thrust H from Sum M_C = 0 => M0(L/2) - H * f = 0
  const crownM0 = evalSimple(L / 2).M0;
  const H = f > 1e-6 ? crownM0 / f : 0;

  // Circular arch geometry: radius R = (L^2 / 4 + f^2) / (2f), center at (L/2, f - R)
  const Rcirc = (L * L) / (8 * f) + f / 2;
  const ycCirc = f - Rcirc;

  const archGeom = (x: number): { y: number; dyDx: number } => {
    if (shape === 'parabolic') {
      const y = ((4 * f) / (L * L)) * x * (L - x);
      const dyDx = ((4 * f) / (L * L)) * (L - 2 * x);
      return { y, dyDx };
    }
    const dx = x - L / 2;
    const rad = Math.max(1e-6, Rcirc * Rcirc - dx * dx);
    const root = Math.sqrt(rad);
    const y = ycCirc + root;
    const dyDx = -dx / root;
    return { y: Math.max(0, y), dyDx };
  };

  const steps = 100;
  const points: ArchPoint[] = [];
  let maxArchMoment = { x: 0, value: 0 };
  let maxBeamMoment = { x: 0, value: 0 };

  for (let i = 0; i <= steps; i++) {
    const x = (L * i) / steps;
    const { y, dyDx } = archGeom(x);
    const theta = Math.atan(dyDx);
    const { M0, V0 } = evalSimple(x);

    const M_arch = M0 - H * y;
    const D_arch = V0 * Math.cos(theta) - H * Math.sin(theta);
    const N_arch = -(V0 * Math.sin(theta) + H * Math.cos(theta));

    if (Math.abs(M_arch) > Math.abs(maxArchMoment.value)) {
      maxArchMoment = { x, value: clean(M_arch) };
    }
    if (Math.abs(M0) > Math.abs(maxBeamMoment.value)) {
      maxBeamMoment = { x, value: clean(M0) };
    }

    points.push({
      x,
      y: clean(y),
      slopeDeg: (theta * 180) / Math.PI,
      M_beam: clean(M0),
      M_arch: clean(M_arch),
      D_arch: clean(D_arch),
      N_arch: clean(N_arch),
    });
  }

  const momentReductionPct =
    Math.abs(maxBeamMoment.value) > 1e-6
      ? Math.max(0, (1 - Math.abs(maxArchMoment.value) / Math.abs(maxBeamMoment.value)) * 100)
      : 0;

  return {
    VA: clean(VA),
    VB: clean(VB),
    H: clean(H),
    points,
    maxArchMoment,
    maxBeamMoment,
    momentReductionPct,
  };
}
