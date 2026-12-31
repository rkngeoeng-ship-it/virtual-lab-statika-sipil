import type { LabSettings, SubmissionRecord } from './engine/types';

export interface StorePayload {
  settings: LabSettings;
  submissions: SubmissionRecord[];
}

const LOCAL_STORAGE_KEY = 'vl_statika_sipil_store_v1';

const DEFAULT_STORE: StorePayload = {
  settings: {
    signConvention: 'indonesia',
    shearNotation: 'D',
    weights: {
      pretest: 10,
      lab: 40,
      uts: 25,
      uas: 25,
    },
    courseTitle: 'Praktikum Statika Teknik Sipil',
    semester: 'Semester Ganjil 2026/2027',
  },
  submissions: [
    {
      id: 'demo-230101001-1',
      nim: '230101001',
      studentName: 'Budi Santoso',
      meetingNumber: 1,
      type: 'lab',
      pretestScore: 100,
      labScore: 95,
      whatIfAnswer:
        'Galat grafis membesar ketika sudut antar vektor sangat lancip atau skala gambar terlalu kecil, sedangkan metode analitis mempertahankan ketelitian hingga 3 desimal.',
      lecturerGrade: 95,
      lecturerNote: 'Analisis metode poligon vs analitis sangat jelas.',
      submittedAt: '2026-09-07T09:30:00.000Z',
    },
    {
      id: 'demo-230101001-6',
      nim: '230101001',
      studentName: 'Budi Santoso',
      meetingNumber: 6,
      type: 'lab',
      pretestScore: 80,
      labScore: 92,
      whatIfAnswer:
        'Titik momen maksimum selalu terjadi tepat pada posisi ketika diagram gaya lintang D(x) memotong sumbu nol (D = 0).',
      lecturerGrade: 92,
      lecturerNote: 'Plot SFD & BMD sesuai konvensi serat tarik.',
      submittedAt: '2026-10-12T10:15:00.000Z',
    },
    {
      id: 'demo-230101001-8',
      nim: '230101001',
      studentName: 'Budi Santoso',
      meetingNumber: 8,
      type: 'uts',
      pretestScore: 0,
      labScore: 88,
      whatIfAnswer: 'Evaluasi UTS otomatis berbasis NIM.',
      lecturerGrade: 88,
      lecturerNote: 'Sangat baik pada perhitungan reaksi dan momen maksimum.',
      submittedAt: '2026-10-26T11:00:00.000Z',
    },
    {
      id: 'demo-230101014-6',
      nim: '230101014',
      studentName: 'Siti Rahmawati',
      meetingNumber: 6,
      type: 'lab',
      pretestScore: 100,
      labScore: 98,
      whatIfAnswer:
        'Semakin besar beban merata di tengah bentang, kelengkungan parabola BMD semakin curam sementara kemiringan linier SFD meningkat sebesar -q.',
      lecturerGrade: 98,
      lecturerNote: 'Sangat teliti.',
      submittedAt: '2026-10-12T10:42:00.000Z',
    },
    {
      id: 'demo-230101014-8',
      nim: '230101014',
      studentName: 'Siti Rahmawati',
      meetingNumber: 8,
      type: 'uts',
      pretestScore: 0,
      labScore: 94,
      whatIfAnswer: 'Evaluasi UTS otomatis berbasis NIM.',
      lecturerGrade: 94,
      lecturerNote: 'Nilai reaksi, D_max, dan M_max tepat.',
      submittedAt: '2026-10-26T11:12:00.000Z',
    },
  ],
};

function readLocalStore(): StorePayload {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(DEFAULT_STORE));
      return structuredClone(DEFAULT_STORE);
    }
    const parsed = JSON.parse(raw) as Partial<StorePayload>;
    return {
      settings: { ...DEFAULT_STORE.settings, ...(parsed.settings || {}) },
      submissions: Array.isArray(parsed.submissions) ? parsed.submissions : DEFAULT_STORE.submissions,
    };
  } catch {
    return structuredClone(DEFAULT_STORE);
  }
}

function writeLocalStore(store: StorePayload): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore quota errors in private browsing
  }
}

export async function fetchStore(): Promise<StorePayload> {
  try {
    const res = await fetch('/api/store');
    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = (await res.json()) as StorePayload;
        writeLocalStore(data);
        return data;
      }
    }
  } catch {
    // Static hosting (GitHub Pages) fallback
  }
  return readLocalStore();
}

export async function saveSettings(settings: Partial<LabSettings>): Promise<LabSettings> {
  try {
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    });
    if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
      const updated = (await res.json()) as LabSettings;
      const local = readLocalStore();
      writeLocalStore({ ...local, settings: updated });
      return updated;
    }
  } catch {
    // Static hosting fallback
  }
  const local = readLocalStore();
  const updated: LabSettings = { ...local.settings, ...settings };
  writeLocalStore({ ...local, settings: updated });
  return updated;
}

export async function submitLabResult(payload: {
  nim: string;
  studentName: string;
  meetingNumber: number;
  type: 'lab' | 'uts' | 'uas';
  pretestScore: number;
  labScore: number;
  whatIfAnswer: string;
  verificationDetails?: Record<string, unknown>;
}): Promise<SubmissionRecord> {
  try {
    const res = await fetch('/api/submissions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
      const rec = (await res.json()) as SubmissionRecord;
      const local = readLocalStore();
      const idx = local.submissions.findIndex((s) => s.id === rec.id);
      if (idx >= 0) local.submissions[idx] = rec;
      else local.submissions.push(rec);
      writeLocalStore(local);
      return rec;
    }
  } catch {
    // Static hosting fallback
  }

  const local = readLocalStore();
  const id = `${payload.nim.trim()}-${payload.meetingNumber}`;
  const rec: SubmissionRecord = {
    id,
    nim: payload.nim.trim(),
    studentName: payload.studentName.trim() || 'Mahasiswa',
    meetingNumber: payload.meetingNumber,
    type: payload.type,
    pretestScore: payload.pretestScore,
    labScore: payload.labScore,
    whatIfAnswer: payload.whatIfAnswer,
    verificationDetails: payload.verificationDetails ?? null,
    lecturerGrade: payload.labScore,
    lecturerNote: '',
    submittedAt: new Date().toISOString(),
  };
  const idx = local.submissions.findIndex((s) => s.id === id);
  if (idx >= 0) local.submissions[idx] = { ...local.submissions[idx], ...rec };
  else local.submissions.push(rec);
  writeLocalStore(local);
  return rec;
}

export async function gradeSubmission(
  id: string,
  lecturerGrade: number,
  lecturerNote: string
): Promise<SubmissionRecord> {
  try {
    const res = await fetch(`/api/submissions/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lecturerGrade, lecturerNote }),
    });
    if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
      const updated = (await res.json()) as SubmissionRecord;
      const local = readLocalStore();
      const idx = local.submissions.findIndex((s) => s.id === id);
      if (idx >= 0) local.submissions[idx] = updated;
      writeLocalStore(local);
      return updated;
    }
  } catch {
    // Static hosting fallback
  }

  const local = readLocalStore();
  const idx = local.submissions.findIndex((s) => s.id === id);
  if (idx < 0) throw new Error('Submission tidak ditemukan.');
  local.submissions[idx] = {
    ...local.submissions[idx],
    lecturerGrade,
    lecturerNote,
  };
  writeLocalStore(local);
  return local.submissions[idx];
}
