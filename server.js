import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'lab-store.json');

const DEFAULT_STORE = {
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
      whatIfAnswer: 'Galat grafis membesar ketika sudut antar vektor sangat lancip atau skala gambar terlalu kecil, sedangkan metode analitis mempertahankan ketelitian hingga 3 desimal.',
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
      whatIfAnswer: 'Titik momen maksimum selalu terjadi tepat pada posisi ketika diagram gaya lintang D(x) memotong sumbu nol (D = 0).',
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
      whatIfAnswer: 'Semakin besar beban merata di tengah bentang, kelengkungan parabola BMD semakin curam sementara kemiringan linier SFD meningkat sebesar -q.',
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

function readStore() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_PATH)) {
      fs.writeFileSync(STORE_PATH, JSON.stringify(DEFAULT_STORE, null, 2), 'utf8');
      return structuredClone(DEFAULT_STORE);
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    return JSON.parse(raw);
  } catch {
    return structuredClone(DEFAULT_STORE);
  }
}

function writeStore(store) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'virtual-lab-statika' });
});

app.get('/api/store', (_req, res) => {
  res.json(readStore());
});

app.put('/api/settings', (req, res) => {
  const store = readStore();
  store.settings = { ...store.settings, ...req.body };
  writeStore(store);
  res.json(store.settings);
});

app.post('/api/submissions', (req, res) => {
  const body = req.body;
  if (!body || !body.nim || !body.meetingNumber) {
    res.status(400).json({ error: 'Data NIM dan nomor pertemuan wajib diisi.' });
    return;
  }
  const store = readStore();
  const id = `${String(body.nim).trim()}-${Number(body.meetingNumber)}`;
  const record = {
    id,
    nim: String(body.nim).trim(),
    studentName: String(body.studentName || 'Mahasiswa').trim(),
    meetingNumber: Number(body.meetingNumber),
    type: body.type || (Number(body.meetingNumber) === 8 ? 'uts' : Number(body.meetingNumber) === 16 ? 'uas' : 'lab'),
    pretestScore: Number(body.pretestScore ?? 0),
    labScore: Number(body.labScore ?? 0),
    whatIfAnswer: String(body.whatIfAnswer || ''),
    verificationDetails: body.verificationDetails || null,
    lecturerGrade: body.lecturerGrade !== undefined ? Number(body.lecturerGrade) : Number(body.labScore ?? 0),
    lecturerNote: String(body.lecturerNote || ''),
    submittedAt: new Date().toISOString(),
  };

  const idx = store.submissions.findIndex((s) => s.id === id);
  if (idx >= 0) {
    store.submissions[idx] = { ...store.submissions[idx], ...record };
  } else {
    store.submissions.push(record);
  }
  writeStore(store);
  res.json(record);
});

app.patch('/api/submissions/:id', (req, res) => {
  const store = readStore();
  const idx = store.submissions.findIndex((s) => s.id === req.params.id);
  if (idx < 0) {
    res.status(404).json({ error: 'Submission tidak ditemukan.' });
    return;
  }
  store.submissions[idx] = {
    ...store.submissions[idx],
    lecturerGrade: req.body.lecturerGrade !== undefined ? Number(req.body.lecturerGrade) : store.submissions[idx].lecturerGrade,
    lecturerNote: req.body.lecturerNote !== undefined ? String(req.body.lecturerNote) : store.submissions[idx].lecturerNote,
  };
  writeStore(store);
  res.json(store.submissions[idx]);
});

const DIST_DIR = path.join(__dirname, 'dist');
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

const PORT = Number(process.env.PORT || 8080);
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.listen(PORT, host, () => {
  console.log(`Virtual Lab Statika Teknik Sipil berjalan di http://localhost:${PORT}`);
});
