import React from 'react';
import { Printer, Download, X } from 'lucide-react';
import type { MeetingMetadata, ModuleChallenge } from '../data/curriculum';
import { hashString } from '../engine/seededRandom';
import type { LabSettings } from '../engine/types';

interface PdfReportModalProps {
  meeting: MeetingMetadata;
  challenge: ModuleChallenge;
  studentName: string;
  nim: string;
  pretestScore: number;
  verificationScore: number;
  userAnswers: Record<string, string>;
  whatIfAnswer: string;
  settings: LabSettings;
  onClose: () => void;
}

export const PdfReportModal: React.FC<PdfReportModalProps> = ({
  meeting,
  challenge,
  studentName,
  nim,
  pretestScore,
  verificationScore,
  userAnswers,
  whatIfAnswer,
  settings,
  onClose,
}) => {
  const verifyCode = `VLSTAT-${meeting.meetingNumber}-${hashString(`${nim}-${meeting.meetingNumber}-${verificationScore}`).toString(16).toUpperCase().slice(0, 6)}`;
  const timestamp = new Date().toLocaleString('id-ID', { dateStyle: 'long', timeStyle: 'short' });

  const handleDownloadHtml = () => {
    const rows = challenge.fields
      .map(
        (f) =>
          `<tr><td>${f.label}</td><td style="font-family:monospace">${userAnswers[f.id] || '-'} ${f.unit}</td><td style="font-family:monospace">${f.expected} ${f.unit}</td></tr>`
      )
      .join('');
    const html = `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><title>Laporan Praktikum P${meeting.meetingNumber} - ${nim}</title>
<style>body{font-family:Arial,sans-serif;max-width:800px;margin:32px auto;color:#111;line-height:1.5}
h1,h2{color:#10203a}table{width:100%;border-collapse:collapse;margin:14px 0}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left}th{background:#f1f5f9}</style></head>
<body>
<h1>LAPORAN PRAKTIKUM STATIKA TEKNIK SIPIL</h1>
<p><strong>Pertemuan ${meeting.meetingNumber}:</strong> ${meeting.title}</p>
<p><strong>Nama:</strong> ${studentName} | <strong>NIM:</strong> ${nim} | <strong>Kode Verifikasi:</strong> ${verifyCode}</p>
<p><strong>Tanggal:</strong> ${timestamp} | <strong>Konvensi Diagram:</strong> ${settings.signConvention === 'indonesia' ? 'Indonesia (Serat Tarik Bawah)' : 'AS / Hibbeler'}</p>
<h2>1. Parameter Eksperimen Unik (Berbasis NIM)</h2>
<ul>${challenge.parametersSummary.map((p) => `<li>${p}</li>`).join('')}</ul>
<h2>2. Hasil Verifikasi Analitis (Skor: ${verificationScore}/100 | Pre-Test: ${pretestScore}/100)</h2>
<table><thead><tr><th>Besaran</th><th>Jawaban Mahasiswa</th><th>Solusi Solver</th></tr></thead><tbody>${rows}</tbody></table>
<h2>3. Analisis Reflektif (What-If)</h2>
<p><em>${meeting.whatIfPrompt}</em></p>
<p>${whatIfAnswer || '(Belum diisi)'}</p>
</body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Laporan_Statika_P${meeting.meetingNumber}_${nim}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <strong style={{ fontSize: '1.05rem' }}>Pratinjau Laporan Praktikum (Siap Cetak PDF)</strong>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-primary btn-sm" onClick={() => window.print()}>
              <Printer size={15} /> Cetak / Simpan PDF
            </button>
            <button className="btn btn-secondary btn-sm" onClick={handleDownloadHtml}>
              <Download size={15} /> Unduh HTML
            </button>
            <button className="btn btn-secondary btn-sm" onClick={onClose}>
              <X size={15} />
            </button>
          </div>
        </div>

        <div style={{ border: '1px solid #cbd5e1', borderRadius: 10, padding: 24 }}>
          <div style={{ borderBottom: '2px solid #10203a', paddingBottom: 12, marginBottom: 16, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.06em', color: '#475569' }}>
                LABORATORIUM VIRTUAL MEKANIKA REKAYASA — TEKNIK SIPIL
              </div>
              <h2 style={{ margin: '4px 0', fontSize: '1.2rem' }}>
                LAPORAN PRAKTIKUM PERTEMUAN {meeting.meetingNumber}
              </h2>
              <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#1d4ed8' }}>{meeting.title}</div>
            </div>
            <div className="mono" style={{ textAlign: 'right', fontSize: '0.78rem', color: '#334155' }}>
              <div>Kode: <strong>{verifyCode}</strong></div>
              <div>{settings.semester}</div>
              <div>{timestamp}</div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: '0.86rem', marginBottom: 16, background: '#f8fafc', padding: 12, borderRadius: 8 }}>
            <div><strong>Nama Mahasiswa:</strong> {studentName}</div>
            <div><strong>NIM:</strong> <span className="mono">{nim}</span></div>
            <div><strong>Skor Pre-Test:</strong> <span className="mono">{pretestScore} / 100</span></div>
            <div><strong>Skor Verifikasi Lab:</strong> <span className="mono">{verificationScore} / 100</span></div>
            <div style={{ gridColumn: '1 / -1' }}>
              <strong>Konvensi Diagram:</strong> {settings.signConvention === 'indonesia' ? 'Standar Indonesia (BMD + ke bawah / serat tarik)' : 'Standar AS / Hibbeler (BMD + ke atas)'}
            </div>
          </div>

          <h3 style={{ fontSize: '0.92rem', margin: '14px 0 6px' }}>1. Capaian Pembelajaran & Parameter Unik (NIM-Seeded)</h3>
          <p style={{ fontSize: '0.84rem', color: '#334155', margin: '0 0 8px' }}>{meeting.cpmk}</p>
          <ul style={{ margin: '0 0 14px', paddingLeft: 20, fontSize: '0.84rem' }}>
            {challenge.parametersSummary.map((p, idx) => (
              <li key={idx}>{p}</li>
            ))}
          </ul>

          <h3 style={{ fontSize: '0.92rem', margin: '14px 0 6px' }}>2. Tabel Verifikasi Analitis vs Mesin Solver</h3>
          <table className="data-table">
            <thead>
              <tr>
                <th>Besaran Terhitung</th>
                <th>Input Mahasiswa</th>
                <th>Referensi Solver</th>
              </tr>
            </thead>
            <tbody>
              {challenge.fields.map((f) => (
                <tr key={f.id}>
                  <td>{f.label}</td>
                  <td className="mono">{userAnswers[f.id] || '-'} {f.unit}</td>
                  <td className="mono">{f.expected} {f.unit}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h3 style={{ fontSize: '0.92rem', margin: '16px 0 6px' }}>3. Analisis Reflektif ("What-If")</h3>
          <p style={{ fontSize: '0.82rem', fontStyle: 'italic', color: '#475569', margin: '0 0 6px' }}>{meeting.whatIfPrompt}</p>
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 6, padding: 12, fontSize: '0.85rem', minHeight: 54 }}>
            {whatIfAnswer || 'Belum ada catatan analisis.'}
          </div>
        </div>
      </div>
    </div>
  );
};
