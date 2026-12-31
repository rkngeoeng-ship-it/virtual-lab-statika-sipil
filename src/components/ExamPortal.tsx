import React, { useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Clock, Send, ShieldCheck } from 'lucide-react';
import { generateExamProblems, type MeetingMetadata } from '../data/curriculum';
import { checkNumericTolerance } from '../engine/seededRandom';
import type { SubmissionRecord } from '../engine/types';
import { submitLabResult } from '../api';

interface ExamPortalProps {
  meeting: MeetingMetadata;
  nim: string;
  studentName: string;
  existingSubmission?: SubmissionRecord;
  onSubmitted: (rec: SubmissionRecord) => void;
}

export const ExamPortal: React.FC<ExamPortalProps> = ({
  meeting,
  nim,
  studentName,
  existingSubmission,
  onSubmitted,
}) => {
  const examType = meeting.meetingNumber === 8 ? 'uts' : 'uas';
  const problems = useMemo(() => generateExamProblems(examType, nim), [examType, nim]);

  const [started, setStarted] = useState(Boolean(existingSubmission));
  const [secondsLeft, setSecondsLeft] = useState(meeting.durationMinutes * 60);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [graded, setGraded] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!started || graded) return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [started, graded]);

  const allFields = problems.flatMap((p) =>
    p.fields.map((f) => ({ key: `${p.id}__${f.id}`, problemTitle: p.title, field: f }))
  );

  const results = allFields.map((item) => {
    const raw = answers[item.key] ?? '';
    const num = Number(raw.replace(',', '.'));
    const ok = raw.trim() !== '' && checkNumericTolerance(num, item.field.expected);
    return { ...item, raw, ok };
  });

  const correctCount = results.filter((r) => r.ok).length;
  const totalCount = results.length;
  const examScore = Math.round((correctCount / Math.max(1, totalCount)) * 100);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  const handleFinishExam = async () => {
    setGraded(true);
    setSubmitting(true);
    try {
      const rec = await submitLabResult({
        nim,
        studentName,
        meetingNumber: meeting.meetingNumber,
        type: examType,
        pretestScore: 0,
        labScore: examScore,
        whatIfAnswer: `Evaluasi ${examType.toUpperCase()} NIM-seeded: ${correctCount}/${totalCount} item benar.`,
        verificationDetails: { examType, correctCount, totalCount, answers },
      });
      onSubmitted(rec);
      setStatusMsg(`Nilai ${examType.toUpperCase()} (${examScore}/100) berhasil terekam ke sistem.`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Gagal menyimpan hasil ujian.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-kicker">
            Pertemuan {meeting.meetingNumber} • {meeting.phase}
          </div>
          <h1 className="page-title">{meeting.title}</h1>
          <p className="page-desc">{meeting.cpmk}</p>
        </div>

        {started && (
          <div
            className="mono"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: secondsLeft < 600 ? '#fee2e2' : '#10203a',
              color: secondsLeft < 600 ? '#991b1b' : '#ffffff',
              padding: '9px 14px',
              borderRadius: 8,
              fontWeight: 700,
              fontSize: '0.95rem',
            }}
          >
            <Clock size={16} />
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </div>
        )}
      </div>

      {!started ? (
        <div className="panel">
          <div className="panel-header">
            <h2 className="panel-title">
              <ShieldCheck size={20} /> Pengaturan Ujian Berbasis Parameter Unik NIM
            </h2>
          </div>
          <p style={{ fontSize: '0.9rem', color: 'var(--ink-secondary)', marginTop: 0 }}>
            Sistem menghasilkan {problems.length} paket soal terkalibrasi khusus untuk <strong>{studentName}</strong> (NIM{' '}
            <span className="mono">{nim}</span>). Setiap mahasiswa memperoleh variasi bentang, beban, dan geometri berbeda dengan tingkat kesulitan identik.
          </p>
          <div className="readout-grid" style={{ marginBottom: 18 }}>
            <div className="readout-tile">
              <div className="readout-label">Durasi Evaluasi</div>
              <div className="readout-value">{meeting.durationMinutes} Menit</div>
            </div>
            <div className="readout-tile">
              <div className="readout-label">Jumlah Paket Soal</div>
              <div className="readout-value">{problems.length} Paket ({totalCount} Butir)</div>
            </div>
            <div className="readout-tile">
              <div className="readout-label">Toleransi Auto-Grading</div>
              <div className="readout-value">±2% Numerik</div>
            </div>
            <div className="readout-tile">
              <div className="readout-label">Nilai Tercatat</div>
              <div className="readout-value success">
                {existingSubmission ? `${existingSubmission.lecturerGrade}/100` : 'Belum Ujian'}
              </div>
            </div>
          </div>
          <button className="btn btn-primary" onClick={() => setStarted(true)}>
            Mulai {examType.toUpperCase()} Sekarang
          </button>
        </div>
      ) : (
        <div>
          {graded && (
            <div className="callout success" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Award size={24} />
              <div>
                <strong>Hasil Evaluasi {examType.toUpperCase()}: {examScore} / 100</strong> ({correctCount} dari {totalCount} butir tepat).{' '}
                {statusMsg}
              </div>
            </div>
          )}

          {problems.map((prob, pIdx) => (
            <div key={prob.id} className="panel">
              <div className="panel-header">
                <h2 className="panel-title">
                  {pIdx + 1}. {prob.title}
                </h2>
                <span className="tag tag-warning">{prob.topicTag}</span>
              </div>
              <p style={{ margin: '0 0 10px', fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                {prob.description}
              </p>
              <div className="callout info" style={{ marginTop: 0 }}>
                <ul style={{ margin: 0, paddingLeft: 20 }}>
                  {prob.parameters.map((par, i) => (
                    <li key={i} className="mono" style={{ fontSize: '0.82rem' }}>{par}</li>
                  ))}
                </ul>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12, marginTop: 12 }}>
                {prob.fields.map((f) => {
                  const key = `${prob.id}__${f.id}`;
                  const itemRes = results.find((r) => r.key === key)!;
                  return (
                    <div
                      key={key}
                      style={{
                        padding: 12,
                        borderRadius: 8,
                        border: `1px solid ${graded ? (itemRes.ok ? '#14b8a6' : '#f87171') : 'var(--border-subtle)'}`,
                        background: graded ? (itemRes.ok ? '#f0fdfa' : '#fef2f2') : 'var(--bg-elevated)',
                      }}
                    >
                      <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 6 }}>
                        {f.label} ({f.unit})
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        className="field-input mono"
                        disabled={graded}
                        value={answers[key] ?? ''}
                        onChange={(e) => setAnswers((prev) => ({ ...prev, [key]: e.target.value }))}
                        placeholder={`Nilai (${f.unit})`}
                      />
                      {graded && (
                        <div style={{ marginTop: 6, fontSize: '0.76rem', fontWeight: 700, color: itemRes.ok ? '#0f766e' : '#b91c1c' }}>
                          {itemRes.ok ? 'Tepat!' : `Kunci Solver: ${f.expected} ${f.unit}`}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {!graded ? (
            <button className="btn btn-success" onClick={handleFinishExam} disabled={submitting}>
              <Send size={16} /> Kumpulkan &amp; Koreksi Otomatis {examType.toUpperCase()}
            </button>
          ) : (
            <button
              className="btn btn-secondary"
              onClick={() => {
                setGraded(false);
                setAnswers({});
                setSecondsLeft(meeting.durationMinutes * 60);
              }}
            >
              <CheckCircle2 size={16} /> Ulangi Simulasi Ujian
            </button>
          )}
        </div>
      )}
    </div>
  );
};
