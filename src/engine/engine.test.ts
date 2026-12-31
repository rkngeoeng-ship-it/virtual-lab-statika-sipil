import { describe, expect, it } from 'vitest';
import { solveVectors2D } from './vectors';
import { solveBeam } from './beamSolver';
import { buildTrussPreset, solveTruss } from './trussSolver';
import { solvePortalFrame, solveThreeHingedArch } from './frameArchSolver';
import { computeBeamInfluenceLine, computeTrussInfluenceLine, evaluateMovingTrain } from './influenceLineSolver';
import { buildSectionPreset, solveCompositeSection } from './sectionSolver';

describe('Statics Solver Engine — Validasi Buku Teks', () => {
  it('Pertemuan 1–2: Resultan vektor 2D & Teorema Varignon', () => {
    const res = solveVectors2D(
      [
        { id: '1', label: 'F1', magnitude: 30, angleDeg: 0, x: 0, y: 2 },
        { id: '2', label: 'F2', magnitude: 40, angleDeg: 90, x: 3, y: 0 },
      ],
      [{ id: 'c1', label: 'M1', momentCW: 20, x: 1, y: 1 }],
      { x: 0, y: 0 }
    );
    expect(res.sumFx).toBeCloseTo(30, 5);
    expect(res.sumFy).toBeCloseTo(40, 5);
    expect(res.resultant).toBeCloseTo(50, 5);
    expect(res.resultantAngleDeg).toBeCloseTo(53.1301, 3);
    // M_CW(0,0): F1 at y=2 pointing +X gives +60 CW; F2 at x=3 pointing +Y gives -120 CW; couple +20 CW => -40 CW
    expect(res.totalMomentOriginCW).toBeCloseTo(-40, 5);
    expect(res.varignonCheckDiff).toBeLessThan(1e-6);
  });

  it('Pertemuan 4–6: Balok sederhana dengan beban merata penuh (M_max = qL^2 / 8)', () => {
    const L = 8;
    const q = 12;
    const res = solveBeam({
      type: 'simple',
      length: L,
      supportA: 0,
      supportB: L,
      pointLoads: [],
      moments: [],
      distributedLoads: [{ id: 'd1', x1: 0, x2: L, q1: q, q2: q }],
    });
    expect(res.valid).toBe(true);
    expect(res.reactions.RAv).toBeCloseTo((q * L) / 2, 5);
    expect(res.reactions.RBv).toBeCloseTo((q * L) / 2, 5);
    expect(res.extrema.maxM.value).toBeCloseTo((q * L * L) / 8, 3);
    expect(res.extrema.maxM.x).toBeCloseTo(L / 2, 2);
    expect(Math.abs(res.equilibriumCheck.sumFy)).toBeLessThan(1e-6);
  });

  it('Pertemuan 5: Balok sederhana dengan beban segitiga (q max di B)', () => {
    // Classic textbook: triangular load from 0 at A to q0 at B => Q = q0*L/2 at x = 2L/3
    // RAv = q0*L/6, RBv = q0*L/3, M_max at x = L/sqrt(3) = q0*L^2 / (9*sqrt(3))
    const L = 6;
    const q0 = 18;
    const res = solveBeam({
      type: 'simple',
      length: L,
      supportA: 0,
      supportB: L,
      pointLoads: [],
      moments: [],
      distributedLoads: [{ id: 't1', x1: 0, x2: L, q1: 0, q2: q0 }],
    });
    expect(res.reactions.RAv).toBeCloseTo((q0 * L) / 6, 4);
    expect(res.reactions.RBv).toBeCloseTo((q0 * L) / 3, 4);
    const expectedMmax = (q0 * L * L) / (9 * Math.sqrt(3));
    expect(res.extrema.maxM.value).toBeCloseTo(expectedMmax, 2);
  });

  it('Pertemuan 7: Balok Kantilever & Balok Gerber dengan sendi dalam', () => {
    const cant = solveBeam({
      type: 'cantilever',
      length: 5,
      supportA: 0,
      supportB: 0,
      pointLoads: [{ id: 'p1', x: 5, magnitude: 20, angleDeg: 90 }],
      moments: [],
      distributedLoads: [],
    });
    expect(cant.reactions.RAv).toBeCloseTo(20, 5);
    expect(cant.reactions.MA_cw).toBeCloseTo(-100, 5);
    expect(cant.extrema.minM.value).toBeCloseTo(-100, 4);

    // Gerber beam: A=0, B=6, S=8, C=14, UDL q=10 across entire 14m
    // Child S-C (span 6m): RC = 30, hingeV = 30 downward at x=8
    // Parent A-B-S: Sum M_A = 10*8*4 + 30*8 - RB*6 = 320 + 240 - 6*RB = 0 => RB = 560/6 = 93.3333
    // RA = 140 - 30 - 93.3333 = 16.6667
    const gerber = solveBeam({
      type: 'gerber',
      length: 14,
      supportA: 0,
      supportB: 6,
      supportC: 14,
      hingeX: 8,
      pointLoads: [],
      moments: [],
      distributedLoads: [{ id: 'g1', x1: 0, x2: 14, q1: 10, q2: 10 }],
    });
    expect(gerber.valid).toBe(true);
    expect(gerber.reactions.RCv).toBeCloseTo(30, 4);
    expect(gerber.reactions.RBv).toBeCloseTo(560 / 6, 3);
    expect(gerber.reactions.RAv).toBeCloseTo(140 - 30 - 560 / 6, 3);
    // Moment at hinge S (x=8) must be identically 0!
    const hingePt = gerber.points.find((p) => Math.abs(p.x - 8) < 1e-4);
    expect(hingePt?.M).toBeCloseTo(0, 3);
  });

  it('Pertemuan 9–10: Rangka Batang Pratt 4 Panel — reaksi, gaya batang & batang nol', () => {
    const cfg = buildTrussPreset('pratt-4', 4, 3, 40, 20);
    const res = solveTruss(cfg);
    expect(res.valid).toBe(true);
    expect(res.determinacy.status).toBe('statis-tertentu');
    // Total downward load = 20 + 40 + 20 = 80 kN symmetric => RAy = REy = 40 kN
    expect(res.reactions.B0.ry).toBeCloseTo(40, 4);
    expect(res.reactions.B4.ry).toBeCloseTo(40, 4);
    // End diagonal D1 (B0-T1): length=5, sin(theta)=3/5=0.6 => D1 = -40/0.6 = -66.6667 kN (Tekan)
    const d1 = res.members.find((m) => m.label === 'D1')!;
    expect(d1.force).toBeCloseTo(-40 / 0.6, 3);
    expect(d1.state).toBe('tekan');
    // Top chord A1 (T1-T2): Ritter about B2 (x=8, y=0): M_B2 = 40*8 - 20*4 + A1*3 = 0 => A1 = -240/3 = -80 kN (Tekan)
    const a1 = res.members.find((m) => m.label === 'A1')!;
    expect(a1.force).toBeCloseTo(-80, 3);
    // Center vertical V2 (B2-T2): at T2, only A1, A2 (horizontal) and V2 (vertical) meet => V2 must be 0 (batang nol)!
    const v2 = res.members.find((m) => m.label === 'V2')!;
    expect(v2.state).toBe('nol');
  });

  it('Pertemuan 11–12: Portal Tiga Sendi & Pelengkung Parabola (M = 0 untuk beban merata penuh)', () => {
    const portal = solvePortalFrame({
      type: 'portal-tiga-sendi',
      span: 8,
      heightLeft: 4,
      heightRight: 4,
      hingeX: 4,
      udlBeam: 10,
      pointLoadBeam: { P: 0, x: 4 },
      windLoadLeftCol: { H: 0, y: 2 },
    });
    expect(portal.valid).toBe(true);
    // Symmetric 3-hinged portal: RAv = RDv = 40, RAh = +qL^2/(8h) = 10*64/32 = +20 kN, RDh = -20 kN
    expect(portal.reactions.RAv).toBeCloseTo(40, 4);
    expect(portal.reactions.RAh).toBeCloseTo(20, 4);
    expect(portal.reactions.RDh).toBeCloseTo(-20, 4);
    // Corner B moment = -qL^2/8 = -80 kNm; hinge moment at x=4 must be 0
    expect(portal.beam[0].M).toBeCloseTo(-80, 3);
    const midPt = portal.beam[Math.floor(portal.beam.length / 2)];
    expect(midPt.M).toBeCloseTo(0, 3);

    // Parabolic 3-hinged arch under full-span UDL => M_arch(x) === 0 everywhere!
    const arch = solveThreeHingedArch({
      shape: 'parabolic',
      span: 20,
      rise: 5,
      pointLoad: { P: 0, x: 10 },
      udl: { q: 12, x1: 0, x2: 20 },
    });
    // H = qL^2 / (8f) = 12*400 / 40 = 120 kN
    expect(arch.H).toBeCloseTo(120, 4);
    expect(Math.abs(arch.maxArchMoment.value)).toBeLessThan(1e-4);
    expect(arch.momentReductionPct).toBeCloseTo(100, 2);
  });

  it('Pertemuan 13–14: Garis Pengaruh Balok & Rangka Batang (Pembalikan Gaya Diagonal)', () => {
    const ilM = computeBeamInfluenceLine(
      { type: 'simple', length: 10, supportA: 0, supportB: 10 },
      'MC',
      4
    );
    // Peak of GP M_C at x=4 on simple beam L=10 is a*b/L = 4*6/10 = 2.4 m
    expect(ilM.maxPos.value).toBeCloseTo(2.4, 3);
    expect(ilM.maxPos.x).toBeCloseTo(4, 2);

    const env = evaluateMovingTrain(ilM.points, 10, [
      { load: 50, offsetBehindLead: 0 },
      { load: 50, offsetBehindLead: 2 },
    ]);
    expect(env.maxPosValue).toBeGreaterThan(180);

    // Pratt diagonal D2 (T1-B2) experiences stress reversal when moving load passes panel B1 -> B2!
    const ilTruss = computeTrussInfluenceLine('pratt-4', 4, 3, 'M11');
    expect(ilTruss.hasStressReversal).toBe(true);
    expect(ilTruss.maxTension.value).toBeGreaterThan(0);
    expect(ilTruss.maxCompression.value).toBeLessThan(0);
  });

  it('Pertemuan 15: Properti Penampang Komposit (Titik Berat & Teorema Sumbu Sejajar)', () => {
    const rects = buildSectionPreset('rect', 1); // 200 x 350 mm
    const res = solveCompositeSection(rects);
    expect(res.totalArea).toBeCloseTo(70000, 2);
    expect(res.xBar).toBeCloseTo(100, 3);
    expect(res.yBar).toBeCloseTo(175, 3);
    expect(res.Ix).toBeCloseTo((200 * Math.pow(350, 3)) / 12, 0);

    const tBeam = solveCompositeSection(buildSectionPreset('t-beam', 1));
    // T-beam centroid must be above geometric mid-height (310/2 = 155) because of top flange
    expect(tBeam.yBar).toBeGreaterThan(180);
  });
});
