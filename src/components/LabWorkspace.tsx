import React, { useMemo, useState } from 'react';
import { CheckCircle2, FileText, FlaskConical, HelpCircle, Save, Send } from 'lucide-react';
import { generateModuleChallenge, type MeetingMetadata } from '../data/curriculum';
import { checkNumericTolerance } from '../engine/seededRandom';
import type { LabSettings, SubmissionRecord } from '../engine/types';
import { submitLabResult } from '../api';
import { PdfReportModal } from './PdfReportModal';
import { Lab01Vectors } from './labs/Lab01Vectors';
import { Lab02Moments } from './labs/Lab02Moments';
import { Lab03FbdStability } from './labs/Lab03FbdStability';
import { Lab04SimpleBeamReactions } from './labs/Lab04SimpleBeamReactions';
import { Lab05DistributedLoads } from './labs/Lab05DistributedLoads';
import { Lab06BeamInternalForces } from './labs/Lab06BeamInternalForces';
import { Lab07CantileverGerber } from './labs/Lab07CantileverGerber';
import { Lab09TrussJoints } from './labs/Lab09TrussJoints';
import { Lab10TrussRitterCremona } from './labs/Lab10TrussRitterCremona';
import { Lab11PortalFrame } from './labs/Lab11PortalFrame';
import { Lab12ThreeHingedArch } from './labs/Lab12ThreeHingedArch';
import { Lab13BeamInfluenceLines } from './labs/Lab13BeamInfluenceLines';
import { Lab14TrussInfluenceLines } from './labs/Lab14TrussInfluenceLines';
import { Lab15SectionAndCapstone } from './labs/Lab15SectionAndCapstone';

interface LabWorkspaceProps {
  meeting: MeetingMetadata;
  nim: string;
  studentName: string;
  settings: LabSettings;
  existingSubmission?: SubmissionRecord;
  onSubmitted: (rec: SubmissionRecord) => void;
}

export const LabWorkspace: React.FC<LabWorkspaceProps> = ({
  meeting,
  nim,
  studentName,
  settings,
  existingSubmission,
  onSubmitted,
}) => {
  const [stage, setStage] = useState<1 | 2 | 3 | 4 | 5>(2);
  const [quizChoice, setQuizChoice] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const [verifyInputs, setVerifyInputs] = useState<Record<string, string>>({});
  const [verifyChecked, setVerifyChecked] = useState(false);
  const [whatIfAnswer, setWhatIfAnswer] = useState(existingSubmission?.whatIfAnswer ?? '');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [showPdf, setShowPdf] = useState(false);

  const challenge = useMemo(
    () => generateModuleChallenge(meeting.meetingNumber, nim),
    [meeting.meetingNumber, nim]
  );

  // Pre-test score calculation
  const pretestCorrectCount = meeting.pretest.filter(
    (q) => quizChoice[q.id] === q.correctIndex
  ).length;
  const pretestScore =
    quizSubmitted && meeting.pretest.length > 0
      ? Math.round((pretestCorrectCount / meeting.pretest.length) * 100)
      : existingSubmission?.pretestScore ?? 0;

  // Analytical verification scoring
  const verificationChecks = challenge.fields.map((f) => {
    const raw = verifyInputs[f.id] ?? '';
    const parsed = Number(raw.replace(',', '.'));
    const ok = raw.trim() !== '' && checkNumericTolerance(parsed, f.expected);
    return { field: f, raw, ok };
  });
  const verifiedCorrect = verificationChecks.filter((v) => v.ok).length;
  const verificationScore = verifyChecked
    ? Math.round((verifiedCorrect / challenge.fields.length) * 100)
    : existingSubmission?.labScore ?? 0;

  const handleSaveSubmission = async () => {
    setSaving(true);
    setSaveMessage(null);
    try {
      const rec = await submitLabResult({
        nim,
        studentName,
        meetingNumber: meeting.meetingNumber,
        type: 'lab',
        pretestScore,
        labScore: Math.max(verificationScore, verifyChecked ? verificationScore : 75),
        whatIfAnswer,
        verificationDetails: {
          answers: verifyInputs,
          verifiedCorrect,
          totalFields: challenge.fields.length,
        },
      });
      onSubmitted(rec);
      setSaveMessage('Hasil praktikum berhasil disimpan ke rekap kelas!');
    } catch (err) {
      setSaveMessage(err instanceof Error ? err.message : 'Gagal menyimpan hasil.');
    } finally {
      setSaving(false);
    }
  };

  const renderSimulator = () => {
    switch (meeting.meetingNumber) {
      case 1:
        return <Lab01Vectors />;
      case 2:
        return <Lab02Moments />;
      case 3:
        return <Lab03FbdStability />;
      case 4:
        return <Lab04SimpleBeamReactions />;
      case 5:
        return <Lab05DistributedLoads />;
      case 6:
        return (
          <Lab06BeamInternalForces
            convention={settings.signConvention}
            shearNotation={settings.shearNotation}
          />
        );
      case 7:
        return (
          <Lab07CantileverGerber
            convention={settings.signConvention}
            shearNotation={settings.shearNotation}
          />
        );
      case 9:
        return <Lab09TrussJoints />;
      case 10:
        return <Lab10TrussRitterCremona />;
      case 11:
        return (
          <Lab11PortalFrame
            convention={settings.signConvention}
            shearNotation={settings.shearNotation}
          />
        );
      case 12:
        return <Lab12ThreeHingedArch convention={settings.signConvention} />;
      case 13:
        return <Lab13BeamInfluenceLines />;
      case 14:
        return <Lab14TrussInfluenceLines />;
      case 15:
        return <Lab15SectionAndCapstone />;
      default:
        return null;
    }
  };

  const stages = [
    { id: 1 as const, label: 'Pre-Lab & Kuis', done: quizSubmitted || (existingSubmission?.pretestScore ?? 0) > 0 },
    { id: 2 as const, label: 'Eksperimen Virtual', done: true },
    { id: 3 as const, label: 'Verifikasi Analitis', done: verifyChecked && verifiedCorrect === challenge.fields.length },
    { id: 4 as const, label: 'Analisis What-If', done: whatIfAnswer.trim().length >= 25 },
    { id: 5 as const, label: 'Laporan & Submit', done: Boolean(existingSubmission) },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-kicker">
            Pertemuan {meeting.meetingNumber} • {meeting.phase} • ±{meeting.durationMinutes} Menit
          </div>
          <h1 className="page-title">{meeting.title}</h1>
          <p className="page-desc">{meeting.cpmk}</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary btn-sm" onClick={() => setShowPdf(true)}>
            <FileText size={15} /> Pratinjau Laporan PDF
          </button>
        </div>
      </div>

      {/* 5-Stage Lab Flow Stepper */}
      <div className="stage-tabs">
        {stages.map((st) => (
          <button
            key={st.id}
            className={`stage-tab ${stage === st.id ? 'active' : ''} ${st.done ? 'completed' : ''}`}
            onClick={() => setStage(st.id)}
          >
            <span className="stage-num">{st.id}</span>
            <span>{st.label}</span>
          </button>
        ))}
      </div>

      {/* STAGE 1: Pre-Lab & Pre-Test */}
      {stage === 1 && (
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Tahap 1 — Ringkasan Teori &amp; Pre-Test Pemahaman</h2>
            <span className="tag tag-primary">Skor Pre-Test: {pretestScore}/100</span>
          </div>
          <p style={{ margin: '0 0 10px', color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>
            {meeting.summary}
          </p>
          <div className="formula-list">
            {meeting.keyFormulas.map((f, i) => (
              <span key={i} className="formula-chip">{f}</span>
            ))}
          </div>

          <div style={{ marginTop: 18 }}>
            {meeting.pretest.map((q, idx) => (
              <div key={q.id} className="quiz-card">
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                  {idx + 1}. {q.question}
                </div>
                <div className="quiz-options">
                  {q.options.map((opt, oi) => {
                    const selected = quizChoice[q.id] === oi;
                    let cls = 'quiz-option';
                    if (quizSubmitted) {
                      if (oi === q.correctIndex) cls += ' correct';
                      else if (selected) cls += ' wrong';
                    } else if (selected) {
                      cls += ' selected';
                    }
                    return (
                      <button
                        key={oi}
                        className={cls}
                        onClick={() => !quizSubmitted && setQuizChoice((p) => ({ ...p, [q.id]: oi }))}
                      >
                        <span className="mono" style={{ fontWeight: 700 }}>
                          {String.fromCharCode(65 + oi)}.
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
                {quizSubmitted && (
                  <div style={{ marginTop: 8, fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                    <strong>Pembahasan:</strong> {q.explanation}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
            <button
              className="btn btn-primary"
              onClick={() => setQuizSubmitted(true)}
              disabled={Object.keys(quizChoice).length < meeting.pretest.length}
            >
              <CheckCircle2 size={16} /> Koreksi Pre-Test
            </button>
            <button className="btn btn-secondary" onClick={() => setStage(2)}>
              Lanjut ke Eksperimen Virtual →
            </button>
          </div>
        </div>
      )}

      {/* STAGE 2: Interactive Simulator */}
      {stage === 2 && (
        <div>
          <div className="panel" style={{ padding: '14px 18px' }}>
            <div className="panel-header" style={{ marginBottom: 8 }}>
              <h2 className="panel-title">
                <FlaskConical size={18} /> Tahap 2 — Kanvas Eksperimen Virtual Interaktif
              </h2>
              <button className="btn btn-primary btn-sm" onClick={() => setStage(3)}>
                Lanjut ke Verifikasi Analitis →
              </button>
            </div>
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
              {meeting.guidedMissions.map((m, i) => (
                <div key={i} style={{ flex: '1 1 240px', background: 'var(--bg-elevated)', padding: '8px 11px', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                  <strong style={{ color: 'var(--accent-primary)' }}>Misi {i + 1}:</strong> {m}
                </div>
              ))}
            </div>
          </div>

          <div className="panel">{renderSimulator()}</div>
        </div>
      )}

      {/* STAGE 3: NIM-Seeded Analytical Verification */}
      {stage === 3 && (
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Tahap 3 — Verifikasi Analitis (Parameter Unik NIM: {nim})</h2>
            <span className="tag tag-primary">Toleransi Numerik ±2%</span>
          </div>

          <div className="callout info" style={{ marginTop: 0 }}>
            <strong>{challenge.prompt}</strong>
            <ul style={{ margin: '8px 0 0', paddingLeft: 20 }}>
              {challenge.parametersSummary.map((p, idx) => (
                <li key={idx} className="mono" style={{ fontSize: '0.83rem' }}>
                  {p}
                </li>
              ))}
            </ul>
          </div>

          <div style={{ display: 'grid', gap: 12, marginTop: 14 }}>
            {verificationChecks.map(({ field, raw, ok }) => (
              <div
                key={field.id}
                style={{
                  padding: 14,
                  borderRadius: 10,
                  border: `1px solid ${verifyChecked ? (ok ? '#14b8a6' : '#f87171') : 'var(--border-subtle)'}`,
                  background: verifyChecked ? (ok ? '#f0fdfa' : '#fef2f2') : 'var(--bg-elevated)',
                }}
              >
                <label style={{ display: 'block', fontWeight: 700, fontSize: '0.86rem', marginBottom: 6 }}>
                  {field.label} ({field.unit})
                </label>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    inputMode="decimal"
                    className="field-input mono"
                    style={{ maxWidth: 220 }}
                    placeholder={`Masukkan nilai (${field.unit})`}
                    value={raw}
                    onChange={(e) => {
                      setVerifyInputs((prev) => ({ ...prev, [field.id]: e.target.value }));
                      setVerifyChecked(false);
                    }}
                  />
                  {verifyChecked && (
                    <span className={`tag ${ok ? 'tag-success' : 'tag-compression'}`}>
                      {ok ? `Benar! (Solusi: ${field.expected} ${field.unit})` : 'Belum tepat — cek petunjuk di bawah'}
                    </span>
                  )}
                </div>
                {verifyChecked && !ok && (
                  <div style={{ marginTop: 8, fontSize: '0.8rem', color: '#991b1b', display: 'flex', gap: 6, alignItems: 'center' }}>
                    <HelpCircle size={14} /> <span><strong>Petunjuk:</strong> {field.hint}</span>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={() => setVerifyChecked(true)}>
              <CheckCircle2 size={16} /> Periksa Jawaban
            </button>
            <button className="btn btn-secondary" onClick={() => setStage(4)}>
              Lanjut ke Analisis What-If →
            </button>
          </div>
        </div>
      )}

      {/* STAGE 4: What-If Analytical Reflection */}
      {stage === 4 && (
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Tahap 4 — Analisis Kritis ("What-If")</h2>
            <span className="tag tag-warning">Dinilai oleh Asprak / Dosen</span>
          </div>
          <div className="callout info" style={{ marginTop: 0 }}>
            <strong>Pertanyaan Analisis:</strong> {meeting.whatIfPrompt}
          </div>
          <textarea
            className="field-textarea"
            rows={5}
            placeholder="Tuliskan hasil pengamatan dari eksperimen virtual dan hubungkan dengan prinsip kesetimbangan statika..."
            value={whatIfAnswer}
            onChange={(e) => setWhatIfAnswer(e.target.value)}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
              Panjang jawaban: {whatIfAnswer.trim().length} karakter (disarankan minimal 40 karakter)
            </span>
            <button className="btn btn-primary" onClick={() => setStage(5)}>
              Lanjut ke Laporan &amp; Submit →
            </button>
          </div>
        </div>
      )}

      {/* STAGE 5: Report & Submit */}
      {stage === 5 && (
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">Tahap 5 — Rekap, Laporan PDF, &amp; Pengumpulan Praktikum</h2>
          </div>

          <div className="readout-grid" style={{ marginTop: 0, marginBottom: 16 }}>
            <div className="readout-tile">
              <div className="readout-label">Mahasiswa / NIM</div>
              <div className="readout-value" style={{ fontSize: '0.9rem' }}>{studentName} ({nim})</div>
            </div>
            <div className="readout-tile">
              <div className="readout-label">Skor Pre-Test</div>
              <div className="readout-value tension">{pretestScore} / 100</div>
            </div>
            <div className="readout-tile">
              <div className="readout-label">Skor Verifikasi Analitis</div>
              <div className="readout-value success">{verificationScore} / 100</div>
            </div>
            <div className="readout-tile">
              <div className="readout-label">Status Pengumpulan</div>
              <div className="readout-value">{existingSubmission ? 'Terkumpul' : 'Belum Dikirim'}</div>
            </div>
          </div>

          {saveMessage && (
            <div className="callout success">{saveMessage}</div>
          )}

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn btn-success" onClick={handleSaveSubmission} disabled={saving}>
              {saving ? <Save size={16} /> : <Send size={16} />}
              {saving ? 'Menyimpan...' : 'Simpan & Kumpulkan Praktikum'}
            </button>
            <button className="btn btn-primary" onClick={() => setShowPdf(true)}>
              <FileText size={16} /> Cetak / Unduh Laporan PDF
            </button>
          </div>
        </div>
      )}

      {showPdf && (
        <PdfReportModal
          meeting={meeting}
          challenge={challenge}
          studentName={studentName}
          nim={nim}
          pretestScore={pretestScore}
          verificationScore={verificationScore}
          userAnswers={verifyInputs}
          whatIfAnswer={whatIfAnswer}
          settings={settings}
          onClose={() => setShowPdf(false)}
        />
      )}
    </div>
  );
};
