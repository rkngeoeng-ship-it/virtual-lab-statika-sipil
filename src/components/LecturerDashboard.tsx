import React, { useMemo, useState } from 'react';
import { Download, Save, SlidersHorizontal, Users } from 'lucide-react';
import type { LabSettings, SubmissionRecord } from '../engine/types';
import { gradeSubmission, saveSettings } from '../api';

interface LecturerDashboardProps {
  settings: LabSettings;
  submissions: SubmissionRecord[];
  onSettingsChanged: (s: LabSettings) => void;
  onSubmissionUpdated: (rec: SubmissionRecord) => void;
}

export const LecturerDashboard: React.FC<LecturerDashboardProps> = ({
  settings,
  submissions,
  onSettingsChanged,
  onSubmissionUpdated,
}) => {
  const [weights, setWeights] = useState(settings.weights);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editGrade, setEditGrade] = useState(0);
  const [editNote, setEditNote] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const weightSum = weights.pretest + weights.lab + weights.uts + weights.uas;

  // Aggregate per student NIM
  const studentRows = useMemo(() => {
    const map = new Map<
      string,
      {
        nim: string;
        name: string;
        labCount: number;
        avgPretest: number;
        avgLab: number;
        uts: number;
        uas: number;
        finalScore: number;
        letter: string;
      }
    >();

    const grouped = new Map<string, SubmissionRecord[]>();
    for (const s of submissions) {
      const list = grouped.get(s.nim) ?? [];
      list.push(s);
      grouped.set(s.nim, list);
    }

    grouped.forEach((recs, nim) => {
      const labs = recs.filter((r) => r.type === 'lab');
      const utsRec = recs.find((r) => r.type === 'uts');
      const uasRec = recs.find((r) => r.type === 'uas');
      const avgPretest = labs.length > 0 ? labs.reduce((a, b) => a + b.pretestScore, 0) / labs.length : 0;
      const avgLab = labs.length > 0 ? labs.reduce((a, b) => a + b.lecturerGrade, 0) / labs.length : 0;
      const uts = utsRec?.lecturerGrade ?? 0;
      const uas = uasRec?.lecturerGrade ?? 0;

      const totalW = Math.max(1, weights.pretest + weights.lab + weights.uts + weights.uas);
      const finalScore =
        (avgPretest * weights.pretest + avgLab * weights.lab + uts * weights.uts + uas * weights.uas) /
        totalW;

      const letter =
        finalScore >= 85
          ? 'A'
          : finalScore >= 80
          ? 'A-'
          : finalScore >= 75
          ? 'B+'
          : finalScore >= 70
          ? 'B'
          : finalScore >= 65
          ? 'B-'
          : finalScore >= 60
          ? 'C+'
          : finalScore >= 55
          ? 'C'
          : 'D/E';

      map.set(nim, {
        nim,
        name: recs[0].studentName,
        labCount: labs.length,
        avgPretest,
        avgLab,
        uts,
        uas,
        finalScore,
        letter,
      });
    });

    return Array.from(map.values()).sort((a, b) => a.nim.localeCompare(b.nim));
  }, [submissions, weights]);

  const handleSaveWeights = async () => {
    const updated = await saveSettings({ weights });
    onSettingsChanged(updated);
    setToast('Bobot penilaian berhasil diperbarui.');
  };

  const handleSaveGrade = async (id: string) => {
    const updated = await gradeSubmission(id, editGrade, editNote);
    onSubmissionUpdated(updated);
    setEditingId(null);
    setToast('Nilai & catatan revisi Asprak/Dosen disimpan.');
  };

  const handleExportCsv = () => {
    const header = 'NIM,Nama,Modul_Selesai,Rata_Pretest,Rata_Praktikum,UTS,UAS,Nilai_Akhir,Huruf\n';
    const body = studentRows
      .map(
        (r) =>
          `${r.nim},"${r.name}",${r.labCount}/14,${r.avgPretest.toFixed(1)},${r.avgLab.toFixed(1)},${r.uts.toFixed(1)},${r.uas.toFixed(1)},${r.finalScore.toFixed(2)},${r.letter}`
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Rekap_Nilai_Praktikum_Statika_SIAKAD.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-kicker">Manajemen Kelas &amp; Evaluasi</div>
          <h1 className="page-title">Dashboard Dosen &amp; Asisten Praktikum</h1>
          <p className="page-desc">
            Pantau progres 14 modul praktikum dan 2 evaluasi (UTS &amp; UAS), periksa refleksi What-If mahasiswa, atur bobot nilai, dan ekspor CSV siap unggah SIAKAD.
          </p>
        </div>
        <button className="btn btn-primary" onClick={handleExportCsv}>
          <Download size={16} /> Ekspor Rekap CSV (SIAKAD)
        </button>
      </div>

      {toast && <div className="callout success">{toast}</div>}

      {/* Weight Configuration */}
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <SlidersHorizontal size={18} /> Konfigurasi Bobot Penilaian Semester (Total: {weightSum}%)
          </h2>
          <button className="btn btn-primary btn-sm" onClick={handleSaveWeights} disabled={weightSum !== 100}>
            <Save size={14} /> Simpan Bobot
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
          {(
            [
              ['pretest', 'Pre-Test (14 Modul)'],
              ['lab', 'Praktikum & Laporan (14 Modul)'],
              ['uts', 'Evaluasi 1 — UTS (Pert. 8)'],
              ['uas', 'Evaluasi 2 — UAS (Pert. 16)'],
            ] as const
          ).map(([k, label]) => (
            <div key={k} className="controls-box" style={{ padding: 12 }}>
              <div className="control-label">
                <span>{label}</span>
                <span className="control-val">{weights[k]}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={60}
                step={5}
                value={weights[k]}
                onChange={(e) => setWeights((prev) => ({ ...prev, [k]: Number(e.target.value) }))}
              />
            </div>
          ))}
        </div>
        {weightSum !== 100 && (
          <div style={{ marginTop: 8, fontSize: '0.8rem', color: '#dc2626' }}>
            Total bobot harus tepat 100% sebelum disimpan.
          </div>
        )}
      </div>

      {/* Aggregated Student Gradebook */}
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">
            <Users size={18} /> Rekap Nilai Mahasiswa ({studentRows.length} Mahasiswa)
          </h2>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>NIM</th>
                <th>Nama Mahasiswa</th>
                <th>Progres Modul</th>
                <th>Pre-Test</th>
                <th>Praktikum</th>
                <th>UTS (P8)</th>
                <th>UAS (P16)</th>
                <th>Nilai Akhir</th>
                <th>Mutu</th>
              </tr>
            </thead>
            <tbody>
              {studentRows.map((r) => (
                <tr key={r.nim}>
                  <td className="mono" style={{ fontWeight: 700 }}>{r.nim}</td>
                  <td style={{ fontWeight: 600 }}>{r.name}</td>
                  <td className="mono">{r.labCount} / 14</td>
                  <td className="mono">{r.avgPretest.toFixed(1)}</td>
                  <td className="mono">{r.avgLab.toFixed(1)}</td>
                  <td className="mono">{r.uts.toFixed(1)}</td>
                  <td className="mono">{r.uas.toFixed(1)}</td>
                  <td className="mono" style={{ fontWeight: 800, color: 'var(--accent-primary)' }}>
                    {r.finalScore.toFixed(1)}
                  </td>
                  <td>
                    <span className="tag tag-primary">{r.letter}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detailed Submissions & Rubrik Review */}
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Pemeriksaan Laporan &amp; Jawaban "What-If" ({submissions.length} Pengumpulan)</h2>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Mahasiswa</th>
                <th>Pertemuan</th>
                <th>Jawaban Reflektif ("What-If")</th>
                <th>Skor Akhir</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {submissions
                .slice()
                .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
                .map((sub) => (
                  <tr key={sub.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{sub.studentName}</div>
                      <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>{sub.nim}</div>
                    </td>
                    <td>
                      <span className={`tag ${sub.type === 'lab' ? 'tag-primary' : 'tag-warning'}`}>
                        P{sub.meetingNumber} ({sub.type.toUpperCase()})
                      </span>
                    </td>
                    <td style={{ maxWidth: 360 }}>
                      <div style={{ fontSize: '0.82rem' }}>{sub.whatIfAnswer || '-'}</div>
                      {sub.lecturerNote && (
                        <div style={{ fontSize: '0.75rem', color: 'var(--success)', marginTop: 4 }}>
                          Catatan: {sub.lecturerNote}
                        </div>
                      )}
                    </td>
                    <td className="mono" style={{ fontWeight: 700 }}>
                      {editingId === sub.id ? (
                        <div style={{ display: 'grid', gap: 6 }}>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            className="field-input mono"
                            style={{ width: 85 }}
                            value={editGrade}
                            onChange={(e) => setEditGrade(Number(e.target.value))}
                          />
                          <input
                            type="text"
                            className="field-input"
                            placeholder="Catatan revisi..."
                            value={editNote}
                            onChange={(e) => setEditNote(e.target.value)}
                          />
                        </div>
                      ) : (
                        `${sub.lecturerGrade} / 100`
                      )}
                    </td>
                    <td>
                      {editingId === sub.id ? (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-success btn-sm" onClick={() => handleSaveGrade(sub.id)}>
                            Simpan
                          </button>
                          <button className="btn btn-secondary btn-sm" onClick={() => setEditingId(null)}>
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setEditingId(sub.id);
                            setEditGrade(sub.lecturerGrade);
                            setEditNote(sub.lecturerNote);
                          }}
                        >
                          Beri Nilai
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
