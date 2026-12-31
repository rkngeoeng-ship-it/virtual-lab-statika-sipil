export type SignConvention = 'indonesia' | 'us';
export type ShearNotation = 'D' | 'V';
export type UserRole = 'student' | 'asprak' | 'lecturer';

export interface VectorForce2D {
  id: string;
  label: string;
  magnitude: number; // kN
  angleDeg: number; // degrees CCW from +X
  x: number; // m
  y: number; // m
}

export interface Couple2D {
  id: string;
  label: string;
  momentCW: number; // kNm (positive clockwise)
  x: number;
  y: number;
}

export interface PointLoad {
  id: string;
  x: number; // m from left end
  magnitude: number; // kN (downward positive when angleDeg = 90)
  angleDeg: number; // 90 = straight down, <90 leans right, >90 leans left
}

export interface ExternalMoment {
  id: string;
  x: number; // m
  magnitudeCW: number; // kNm (clockwise positive)
}

export interface DistributedLoad {
  id: string;
  x1: number; // m
  x2: number; // m
  q1: number; // kN/m downward positive at x1
  q2: number; // kN/m downward positive at x2
}

export type BeamType = 'simple' | 'overhang' | 'cantilever' | 'gerber';

export interface BeamConfig {
  type: BeamType;
  length: number; // total beam length L (m)
  supportA: number; // x position of pin/fixed support A (m)
  supportB: number; // x position of roller B (m) — unused for cantilever
  supportC?: number; // x position of roller C (m) — for gerber
  hingeX?: number; // x position of internal hinge S (m) — for gerber
  pointLoads: PointLoad[];
  moments: ExternalMoment[];
  distributedLoads: DistributedLoad[];
}

export interface BeamDiagramPoint {
  x: number;
  N: number; // kN (Tension +, Compression -)
  D: number; // kN (Shear: up-left +)
  M: number; // kNm (Sagging / tension at bottom fiber +)
}

export interface BeamResult {
  valid: boolean;
  error?: string;
  reactions: {
    RAv: number; // kN upward +
    RAh: number; // kN rightward +
    RBv: number; // kN upward +
    RCv?: number; // kN upward + (gerber)
    MA_cw?: number; // kNm clockwise + (cantilever fixed reaction)
    hingeV?: number; // kN internal shear transferred at Gerber hinge
  };
  points: BeamDiagramPoint[];
  extrema: {
    maxM: { x: number; value: number };
    minM: { x: number; value: number };
    maxD: { x: number; value: number };
    minD: { x: number; value: number };
    maxAbsN: { x: number; value: number };
  };
  equilibriumCheck: {
    sumFx: number;
    sumFy: number;
    sumMA: number;
  };
}

export interface TrussNode {
  id: string;
  label: string;
  x: number;
  y: number;
  support: 'none' | 'pin' | 'roller-y' | 'roller-x';
}

export interface TrussMember {
  id: string;
  label: string;
  start: string;
  end: string;
}

export interface TrussLoad {
  nodeId: string;
  fx: number; // kN rightward +
  fy: number; // kN upward + (negative = downward)
}

export interface TrussConfig {
  name: string;
  nodes: TrussNode[];
  members: TrussMember[];
  loads: TrussLoad[];
}

export interface TrussMemberResult {
  id: string;
  label: string;
  start: string;
  end: string;
  length: number;
  angleDeg: number;
  force: number; // + Tension (Tarik), - Compression (Tekan)
  state: 'tarik' | 'tekan' | 'nol';
}

export interface TrussResult {
  valid: boolean;
  error?: string;
  determinacy: {
    m: number;
    r: number;
    j: number;
    status: 'statis-tertentu' | 'statis-tak-tentu' | 'labil';
  };
  reactions: Record<string, { rx: number; ry: number }>;
  members: TrussMemberResult[];
  jointOrder: { nodeId: string; label: string; solvedMembers: string[] }[];
  maxTension: TrussMemberResult | null;
  maxCompression: TrussMemberResult | null;
}

export interface PortalFrameConfig {
  type: 'portal-biasa' | 'portal-tiga-sendi';
  span: number; // L (m)
  heightLeft: number; // hL (m)
  heightRight: number; // hR (m)
  hingeX?: number; // x along beam for 3-hinged portal
  udlBeam: number; // q on beam BC (kN/m downward)
  pointLoadBeam: { P: number; x: number }; // vertical downward load on beam
  windLoadLeftCol: { H: number; y: number }; // horizontal rightward load on left column
}

export interface PortalFrameResult {
  valid: boolean;
  error?: string;
  reactions: {
    RAv: number;
    RAh: number;
    RDv: number;
    RDh: number;
  };
  leftColumn: BeamDiagramPoint[]; // x = y from 0 to hLeft
  beam: BeamDiagramPoint[]; // x from 0 to span
  rightColumn: BeamDiagramPoint[]; // x = y from 0 to hRight (bottom to top)
  maxMoment: { member: string; x: number; value: number };
}

export interface ArchConfig {
  shape: 'parabolic' | 'circular';
  span: number; // L (m)
  rise: number; // f (m)
  pointLoad: { P: number; x: number };
  udl: { q: number; x1: number; x2: number };
}

export interface ArchPoint {
  x: number;
  y: number;
  slopeDeg: number;
  M_beam: number; // equivalent simple beam M0(x)
  M_arch: number; // M0(x) - H * y(x)
  D_arch: number; // local shear
  N_arch: number; // local axial (compression -)
}

export interface ArchResult {
  VA: number;
  VB: number;
  H: number;
  points: ArchPoint[];
  maxArchMoment: { x: number; value: number };
  maxBeamMoment: { x: number; value: number };
  momentReductionPct: number;
}

export interface SectionRect {
  id: string;
  label: string;
  x: number; // bottom-left x (mm)
  y: number; // bottom-left y (mm)
  width: number; // mm
  height: number; // mm
}

export interface SectionResult {
  totalArea: number; // mm^2
  xBar: number; // mm
  yBar: number; // mm
  Ix: number; // mm^4
  Iy: number; // mm^4
  rx: number; // mm
  ry: number; // mm
  yTop: number; // distance from centroid to top fiber (mm)
  yBot: number; // distance from centroid to bottom fiber (mm)
  WxTop: number; // mm^3
  WxBot: number; // mm^3
  parts: {
    id: string;
    label: string;
    area: number;
    cx: number;
    cy: number;
    dx: number;
    dy: number;
    Ix0: number;
    Iy0: number;
    IxContrib: number;
    IyContrib: number;
  }[];
}

export interface LabSettings {
  signConvention: SignConvention;
  shearNotation: ShearNotation;
  weights: {
    pretest: number;
    lab: number;
    uts: number;
    uas: number;
  };
  courseTitle: string;
  semester: string;
}

export interface SubmissionRecord {
  id: string;
  nim: string;
  studentName: string;
  meetingNumber: number;
  type: 'lab' | 'uts' | 'uas';
  pretestScore: number;
  labScore: number;
  whatIfAnswer: string;
  verificationDetails?: Record<string, unknown> | null;
  lecturerGrade: number;
  lecturerNote: string;
  submittedAt: string;
}
