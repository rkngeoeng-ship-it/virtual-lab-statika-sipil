import React, { useEffect, useState } from 'react';
import { BookOpen, Compass, GraduationCap, LayoutGrid } from 'lucide-react';
import { CURRICULUM } from './data/curriculum';
import type { LabSettings, SubmissionRecord, UserRole } from './engine/types';
import { fetchStore, saveSettings } from './api';
import { LabWorkspace } from './components/LabWorkspace';
import { ExamPortal } from './components/ExamPortal';
import { LecturerDashboard } from './components/LecturerDashboard';

type ActiveView =
  | { kind: 'overview' }
  | { kind: 'meeting'; meetingNumber: number }
  | { kind: 'dashboard' };

const DEFAULT_SETTINGS: LabSettings = {
  signConvention: 'indonesia',
  shearNotation: 'D',
  weights: { pretest: 10, lab: 40, uts: 25, uas: 25 },
  courseTitle: 'Praktikum Statika Teknik Sipil',
  semester: 'Semester Ganjil 2026/2027',
};

export const App: React.FC = () => {
  const [view, setView] = useState<ActiveView>({ kind: 'overview' });
  const [role, setRole] = useState<UserRole>('student');
  const [studentName, setStudentName] = useState('Andi Pratama');
  const [nim, setNim] = useState('230101042');
  const [settings, setSettings] = useState<LabSettings>(DEFAULT_SETTINGS);
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);

  useEffect(() => {
    fetchStore()
      .then((data) => {
        if (data.settings) setSettings(data.settings);
        if (Array.isArray(data.submissions)) setSubmissions(data.submissions);
      })
      .catch(() => {
        // Keep clean defaults if API is unavailable during standalone static preview
      });
  }, []);

  const handleToggleConvention = async (conv: 'indonesia' | 'us') => {
    const next: LabSettings = {
      ...settings,
      signConvention: conv,
      shearNotation: conv === 'indonesia' ? 'D' : 'V',
    };
    setSettings(next);
    try {
      await saveSettings({ signConvention: conv, shearNotation: next.shearNotation });
    } catch {
      // ignore offline
    }
  };

  const handleUpsertSubmission = (rec: SubmissionRecord) => {
    setSubmissions((prev) => {
      const idx = prev.findIndex((s) => s.id === rec.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = rec;
        return copy;
      }
      return [...prev, rec];
    });
  };

  const mySubmissionsByMeeting = new Map<number, SubmissionRecord>();
  submissions
    .filter((s) => s.nim === nim.trim())
    .forEach((s) => mySubmissionsByMeeting.set(s.meetingNumber, s));

  const completedLabsCount = Array.from(mySubmissionsByMeeting.values()).filter(
    (s) => s.type === 'lab'
  ).length;
  const completedExamsCount = Array.from(mySubmissionsByMeeting.values()).filter(
    (s) => s.type !== 'lab'
  ).length;

  const fase1 = CURRICULUM.filter((m) => m.meetingNumber <= 8);
  const fase2 = CURRICULUM.filter((m) => m.meetingNumber >= 9);

  const activeMeeting =
    view.kind === 'meeting'
      ? CURRICULUM.find((m) => m.meetingNumber === view.meetingNumber)
      : undefined;

  return (
    <div className="app-shell">
      {/* Sidebar Curriculum Navigator */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="brand-row">
            <div className="brand-mark">
              <Compass size={20} />
            </div>
            <div>
              <p className="brand-title">Virtual Lab Statika</p>
              <p className="brand-subtitle">Teknik Sipil • 14 Modul + 2 Evaluasi</p>
            </div>
          </div>
        </div>

        <div className="sidebar-nav-actions">
          <button
            className={`nav-pill-btn ${view.kind === 'overview' ? 'active' : ''}`}
            onClick={() => setView({ kind: 'overview' })}
          >
            <LayoutGrid size={14} /> Silabus 16P
          </button>
          <button
            className={`nav-pill-btn ${view.kind === 'dashboard' ? 'active' : ''}`}
            onClick={() => {
              setRole('lecturer');
              setView({ kind: 'dashboard' });
            }}
          >
            <GraduationCap size={14} /> Rekap Dosen
          </button>
        </div>

        <nav className="sidebar-list" aria-label="Daftar 16 Pertemuan Praktikum Statika">
          <div className="phase-label">Fase 1: Dasar Gaya &amp; Balok (P1–P8)</div>
          {fase1.map((m) => {
            const isAct = view.kind === 'meeting' && view.meetingNumber === m.meetingNumber;
            const done = mySubmissionsByMeeting.has(m.meetingNumber);
            return (
              <button
                key={m.meetingNumber}
                className={`meeting-item ${isAct ? 'active' : ''} ${m.type !== 'lab' ? 'exam-item' : ''}`}
                onClick={() => setView({ kind: 'meeting', meetingNumber: m.meetingNumber })}
              >
                <span className="meeting-num">P{m.meetingNumber}</span>
                <div className="meeting-text">
                  <div className="meeting-short">{m.shortTitle}</div>
                  <div className="meeting-meta">{m.type === 'lab' ? 'Modul Praktikum' : 'Ujian Evaluasi'}</div>
                </div>
                <span className={`status-dot ${done ? 'done' : ''}`} title={done ? 'Sudah dikumpulkan' : 'Belum dikumpulkan'} />
              </button>
            );
          })}

          <div className="phase-label">Fase 2: Rangka, Portal &amp; GP (P9–P16)</div>
          {fase2.map((m) => {
            const isAct = view.kind === 'meeting' && view.meetingNumber === m.meetingNumber;
            const done = mySubmissionsByMeeting.has(m.meetingNumber);
            return (
              <button
                key={m.meetingNumber}
                className={`meeting-item ${isAct ? 'active' : ''} ${m.type !== 'lab' ? 'exam-item' : ''}`}
                onClick={() => setView({ kind: 'meeting', meetingNumber: m.meetingNumber })}
              >
                <span className="meeting-num">P{m.meetingNumber}</span>
                <div className="meeting-text">
                  <div className="meeting-short">{m.shortTitle}</div>
                  <div className="meeting-meta">{m.type === 'lab' ? 'Modul Praktikum' : 'Ujian Evaluasi'}</div>
                </div>
                <span className={`status-dot ${done ? 'done' : ''}`} title={done ? 'Sudah dikumpulkan' : 'Belum dikumpulkan'} />
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Column */}
      <div className="main-column">
        <header className="topbar">
          <div className="topbar-left">
            <div className="student-badge" title="Identitas Mahasiswa (NIM menjadi seed parameter soal unik)">
              <span style={{ color: 'var(--ink-muted)', fontWeight: 700 }}>Nama:</span>
              <input
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                aria-label="Nama Mahasiswa"
              />
              <span style={{ color: 'var(--border-strong)' }}>|</span>
              <span style={{ color: 'var(--ink-muted)', fontWeight: 700 }}>NIM:</span>
              <input
                className="nim-input"
                value={nim}
                onChange={(e) => setNim(e.target.value)}
                aria-label="NIM Mahasiswa"
              />
            </div>
          </div>

          <div className="topbar-right">
            <div className="convention-toggle" title="Pilih standar konvensi penggambaran BMD & notasi gaya lintang">
              <button
                className={`convention-btn ${settings.signConvention === 'indonesia' ? 'active' : ''}`}
                onClick={() => handleToggleConvention('indonesia')}
              >
                BMD Indonesia (M+ Bawah, D)
              </button>
              <button
                className={`convention-btn ${settings.signConvention === 'us' ? 'active' : ''}`}
                onClick={() => handleToggleConvention('us')}
              >
                Standar AS (M+ Atas, V)
              </button>
            </div>

            <select
              className="role-select"
              value={role}
              onChange={(e) => {
                const r = e.target.value as UserRole;
                setRole(r);
                if (r === 'lecturer' || r === 'asprak') {
                  setView({ kind: 'dashboard' });
                } else if (view.kind === 'dashboard') {
                  setView({ kind: 'overview' });
                }
              }}
              aria-label="Pilih Peran Pengguna"
            >
              <option value="student">Peran: Mahasiswa</option>
              <option value="asprak">Peran: Asisten Praktikum</option>
              <option value="lecturer">Peran: Dosen Pengampu</option>
            </select>
          </div>
        </header>

        <main className="content-wrap">
          {view.kind === 'overview' && (
            <div>
              <div className="page-header">
                <div>
                  <div className="page-kicker">{settings.semester} • Teknik Sipil</div>
                  <h1 className="page-title">Praktikum Statika Teknik Sipil</h1>
                  <p className="page-desc">
                    Laboratorium virtual interaktif 16 pertemuan: <strong>14 modul eksperimen mekanika statis tertentu</strong> dan{' '}
                    <strong>2 pertemuan evaluasi (UTS &amp; UAS)</strong> dengan parameter soal unik berbasis NIM serta konvensi diagram Teknik Sipil Indonesia.
                  </p>
                </div>
                <button
                  className="btn btn-primary"
                  onClick={() => setView({ kind: 'meeting', meetingNumber: 6 })}
                >
                  <BookOpen size={16} /> Coba Lab Populer (P6: SFD &amp; BMD)
                </button>
              </div>

              <div className="readout-grid" style={{ marginTop: 0, marginBottom: 22 }}>
                <div className="readout-tile">
                  <div className="readout-label">Progres Modul Praktikum</div>
                  <div className="readout-value tension">{completedLabsCount} / 14 Modul</div>
                </div>
                <div className="readout-tile">
                  <div className="readout-label">Evaluasi Selesai</div>
                  <div className="readout-value success">{completedExamsCount} / 2 Ujian</div>
                </div>
                <div className="readout-tile">
                  <div className="readout-label">Konvensi Diagram Aktif</div>
                  <div className="readout-value" style={{ fontSize: '0.88rem' }}>
                    {settings.signConvention === 'indonesia' ? 'Indonesia (Serat Tarik)' : 'AS / Hibbeler'}
                  </div>
                </div>
                <div className="readout-tile">
                  <div className="readout-label">Seed NIM Aktif</div>
                  <div className="readout-value">{nim}</div>
                </div>
              </div>

              <h2 style={{ fontSize: '1.05rem', margin: '0 0 12px', color: 'var(--ink-secondary)' }}>
                Fase 1 — Fondasi Gaya, Kesetimbangan, &amp; Balok Statis Tertentu (Pertemuan 1–8)
              </h2>
              <div className="semester-grid" style={{ marginBottom: 26 }}>
                {fase1.map((m) => {
                  const sub = mySubmissionsByMeeting.get(m.meetingNumber);
                  return (
                    <button
                      key={m.meetingNumber}
                      className={`module-card ${m.type !== 'lab' ? 'exam' : ''}`}
                      onClick={() => setView({ kind: 'meeting', meetingNumber: m.meetingNumber })}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                          <span className={`tag ${m.type !== 'lab' ? 'tag-warning' : 'tag-primary'}`}>
                            Pertemuan {m.meetingNumber}
                          </span>
                          {sub ? (
                            <span className="tag tag-success">Skor {sub.lecturerGrade}</span>
                          ) : (
                            <span style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>{m.durationMinutes} mnt</span>
                          )}
                        </div>
                        <div style={{ fontWeight: 700, fontSize: '0.93rem', color: 'var(--ink-primary)', marginBottom: 6 }}>
                          {m.title}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>{m.summary}</div>
                      </div>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                        {m.type === 'lab' ? 'Buka Eksperimen →' : 'Masuk Portal Ujian →'}
                      </div>
                    </button>
                  );
                })}
              </div>

              <h2 style={{ fontSize: '1.05rem', margin: '0 0 12px', color: 'var(--ink-secondary)' }}>
                Fase 2 — Rangka Batang, Portal, Pelengkung, Garis Pengaruh, &amp; Evaluasi Akhir (Pertemuan 9–16)
              </h2>
              <div className="semester-grid">
                {fase2.map((m) => {
                  const sub = mySubmissionsByMeeting.get(m.meetingNumber);
                  return (
                    <button
                      key={m.meetingNumber}
                      className={`module-card ${m.type !== 'lab' ? 'exam' : ''}`}
                      onClick={() => setView({ kind: 'meeting', meetingNumber: m.meetingNumber })}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                          <span className={`tag ${m.type !== 'lab' ? 'tag-warning' : 'tag-primary'}`}>
                            Pertemuan {m.meetingNumber}
                          </span>
                          {sub ? (
                            <span className="tag tag-success">Skor {sub.lecturerGrade}</span>
                          ) : (
                            <span style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>{m.durationMinutes} mnt</span>
                          )}
                        </div>
                        <div style={{ fontWeight: 700, fontSize: '0.93rem', color: 'var(--ink-primary)', marginBottom: 6 }}>
                          {m.title}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>{m.summary}</div>
                      </div>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--accent-primary)' }}>
                        {m.type === 'lab' ? 'Buka Eksperimen →' : 'Masuk Portal Ujian →'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {view.kind === 'meeting' && activeMeeting && (
            activeMeeting.type === 'lab' ? (
              <LabWorkspace
                key={`${activeMeeting.meetingNumber}-${nim}`}
                meeting={activeMeeting}
                nim={nim}
                studentName={studentName}
                settings={settings}
                existingSubmission={mySubmissionsByMeeting.get(activeMeeting.meetingNumber)}
                onSubmitted={handleUpsertSubmission}
              />
            ) : (
              <ExamPortal
                key={`${activeMeeting.meetingNumber}-${nim}`}
                meeting={activeMeeting}
                nim={nim}
                studentName={studentName}
                existingSubmission={mySubmissionsByMeeting.get(activeMeeting.meetingNumber)}
                onSubmitted={handleUpsertSubmission}
              />
            )
          )}

          {view.kind === 'dashboard' && (
            <LecturerDashboard
              settings={settings}
              submissions={submissions}
              onSettingsChanged={setSettings}
              onSubmissionUpdated={handleUpsertSubmission}
            />
          )}
        </main>
      </div>
    </div>
  );
};
