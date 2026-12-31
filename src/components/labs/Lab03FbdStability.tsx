import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';

type SupportKind = 'none' | 'roller' | 'pin' | 'fixed';

const SUPPORT_REACTIONS: Record<SupportKind, { count: number; label: string; reactions: string[] }> = {
  none: { count: 0, label: 'Bebas (Tanpa Tumpuan)', reactions: [] },
  roller: { count: 1, label: 'Rol (Roller)', reactions: ['Rv (Vertikal)'] },
  pin: { count: 2, label: 'Sendi (Pin)', reactions: ['Rv (Vertikal)', 'Rh (Horizontal)'] },
  fixed: { count: 3, label: 'Jepit (Fixed)', reactions: ['Rv', 'Rh', 'M (Momen)'] },
};

const REAL_CASES = [
  { name: 'Jembatan Balok Sederhana', left: 'pin' as SupportKind, right: 'roller' as SupportKind, hinge: false, desc: 'Sendi menahan gaya horizontal rem kendaraan, Rol mengakomodasi muai-susut termal.' },
  { name: 'Kanopi Beton Kantilever', left: 'fixed' as SupportKind, right: 'none' as SupportKind, hinge: false, desc: 'Ujung tertanam pada kolom/dinding menahan 3 komponen (Rv, Rh, M).' },
  { name: 'Jembatan Labil (Rol–Rol)', left: 'roller' as SupportKind, right: 'roller' as SupportKind, hinge: false, desc: 'Tidak ada penahan gaya horizontal — struktur meluncur saat kena angin/rem!' },
  { name: 'Balok Jepit–Sendi (Tak Tentu)', left: 'fixed' as SupportKind, right: 'pin' as SupportKind, hinge: false, desc: 'Memiliki 5 reaksi (> 3 persamaan kesetimbangan) → Statis Tak Tentu Derajat 2.' },
];

export const Lab03FbdStability: React.FC = () => {
  const [leftSup, setLeftSup] = useState<SupportKind>('pin');
  const [rightSup, setRightSup] = useState<SupportKind>('roller');
  const [hasHinge, setHasHinge] = useState(false);
  const [testLateralLoad, setTestLateralLoad] = useState(false);

  const r = SUPPORT_REACTIONS[leftSup].count + SUPPORT_REACTIONS[rightSup].count;
  const eqCount = 3 + (hasHinge ? 1 : 0);
  const hasHorizontalRestraint =
    leftSup === 'pin' || leftSup === 'fixed' || rightSup === 'pin' || rightSup === 'fixed';

  let status: 'determinate' | 'indeterminate' | 'unstable' = 'determinate';
  let reason = 'Statis Tertentu Stabil (r = persamaan kesetimbangan dan terkekang secara geometris).';

  if (!hasHorizontalRestraint || r < eqCount || (leftSup === 'none' && rightSup !== 'fixed') || (rightSup === 'none' && leftSup !== 'fixed')) {
    status = 'unstable';
    reason = !hasHorizontalRestraint
      ? 'LABIL (Instabilitas Horizontal): tidak ada tumpuan yang mampu menahan gaya horizontal!'
      : `LABIL (Kurang Tumpuan): jumlah reaksi r = ${r} < persamaan kesetimbangan (${eqCount}).`;
  } else if (hasHinge && leftSup === 'pin' && rightSup === 'roller') {
    status = 'unstable';
    reason = 'LABIL (Mekanisme Sendi Dalam): balok Sendi–Rol dengan sendi dalam di tengah dapat melipat runtuh!';
  } else if (r > eqCount) {
    status = 'indeterminate';
    reason = `Statis Tak Tentu Derajat ${r - eqCount} (r = ${r} > ${eqCount} persamaan statika). Memerlukan metode deformasi/Mekanika Rekayasa Lanjut.`;
  }

  const unstableShift = status === 'unstable' && testLateralLoad;

  return (
    <div className="lab-grid">
      <div className="controls-box">
        <strong style={{ fontSize: '0.88rem', display: 'block', marginBottom: 10 }}>
          Konfigurator Tumpuan & DBB
        </strong>

        <div className="control-group">
          <div className="control-label"><span>Tumpuan Kiri (A)</span></div>
          <select className="field-select" value={leftSup} onChange={(e) => setLeftSup(e.target.value as SupportKind)}>
            {Object.entries(SUPPORT_REACTIONS).map(([k, v]) => (
              <option key={k} value={k}>{v.label} ({v.count} reaksi)</option>
            ))}
          </select>
        </div>

        <div className="control-group">
          <div className="control-label"><span>Tumpuan Kanan (B)</span></div>
          <select className="field-select" value={rightSup} onChange={(e) => setRightSup(e.target.value as SupportKind)}>
            {Object.entries(SUPPORT_REACTIONS).map(([k, v]) => (
              <option key={k} value={k}>{v.label} ({v.count} reaksi)</option>
            ))}
          </select>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', marginBottom: 10, cursor: 'pointer' }}>
          <input type="checkbox" checked={hasHinge} onChange={(e) => setHasHinge(e.target.checked)} />
          Tambahkan Sendi Dalam (s = 1) di tengah
        </label>

        <button
          className={`btn ${testLateralLoad ? 'btn-primary' : 'btn-secondary'}`}
          style={{ width: '100%', marginBottom: 14 }}
          onClick={() => setTestLateralLoad((v) => !v)}
        >
          {testLateralLoad ? 'Hentikan Uji Beban Miring' : 'Uji Kestabilan dengan Beban Miring'}
        </button>

        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-muted)', marginBottom: 6 }}>
          PRESET KASUS STRUKTUR SIPIL
        </div>
        <div style={{ display: 'grid', gap: 6 }}>
          {REAL_CASES.map((c) => (
            <button
              key={c.name}
              className="btn btn-secondary btn-sm"
              style={{ justifyContent: 'flex-start', textAlign: 'left' }}
              onClick={() => {
                setLeftSup(c.left);
                setRightSup(c.right);
                setHasHinge(c.hinge);
              }}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div
          className={`callout ${
            status === 'determinate' ? 'success' : status === 'indeterminate' ? 'warning' : 'danger'
          }`}
          style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 0 }}
        >
          {status === 'determinate' ? (
            <CheckCircle2 size={20} />
          ) : status === 'indeterminate' ? (
            <AlertTriangle size={20} />
          ) : (
            <ShieldAlert size={20} />
          )}
          <div>
            <strong>{status === 'determinate' ? 'STATIS TERTENTU STABIL' : status === 'indeterminate' ? 'STATIS TAK TENTU' : 'STRUKTUR LABIL / RUNTUH'}</strong>
            <div style={{ fontSize: '0.82rem' }}>{reason}</div>
          </div>
        </div>

        <div className="eng-viewport">
          <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
            Diagram Benda Bebas (DBB) & Uji Kestabilan Geometris
          </div>
          <svg viewBox="0 0 720 220" className="eng-svg">
            <defs>
              <marker id="fbdTeal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#0f766e" />
              </marker>
              <marker id="fbdRed" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
              </marker>
            </defs>

            <g
              style={{
                transition: 'transform 0.6s ease',
                transform: unstableShift
                  ? !hasHorizontalRestraint
                    ? 'translateX(68px)'
                    : 'rotate(7deg)'
                  : 'none',
                transformOrigin: '360px 115px',
              }}
            >
              {/* Beam */}
              <rect x={110} y={108} width={500} height={14} rx="3" fill="#1e3a5f" />
              {hasHinge && <circle cx={360} cy={115} r="7" fill="#fef3c7" stroke="#d97706" strokeWidth="2.5" />}

              {/* Applied inclined test load */}
              <line x1={310} y1={35} x2={360} y2={106} stroke="#dc2626" strokeWidth="2.8" markerEnd="url(#fbdRed)" />
              <text x={295} y={30} fontSize="11" fontWeight="700" fill="#dc2626" fontFamily="JetBrains Mono">
                P (Beban Miring)
              </text>

              {/* Left reaction arrows */}
              {leftSup !== 'none' && (
                <g>
                  <line x1={110} y1={174} x2={110} y2={128} stroke="#0f766e" strokeWidth="2.4" markerEnd="url(#fbdTeal)" />
                  <text x={116} y={168} fontSize="11" fontWeight="700" fill="#0f766e" fontFamily="JetBrains Mono">RAv</text>
                  {(leftSup === 'pin' || leftSup === 'fixed') && (
                    <>
                      <line x1={48} y1={115} x2={104} y2={115} stroke="#0f766e" strokeWidth="2.4" markerEnd="url(#fbdTeal)" />
                      <text x={45} y={106} fontSize="11" fontWeight="700" fill="#0f766e" fontFamily="JetBrains Mono">RAh</text>
                    </>
                  )}
                  {leftSup === 'fixed' && (
                    <>
                      <path d="M 94 92 A 22 22 0 0 0 94 138" fill="none" stroke="#0f766e" strokeWidth="2.2" markerEnd="url(#fbdTeal)" />
                      <text x={72} y={84} fontSize="11" fontWeight="700" fill="#0f766e" fontFamily="JetBrains Mono">MA</text>
                    </>
                  )}
                </g>
              )}

              {/* Right reaction arrows */}
              {rightSup !== 'none' && (
                <g>
                  <line x1={610} y1={174} x2={610} y2={128} stroke="#0f766e" strokeWidth="2.4" markerEnd="url(#fbdTeal)" />
                  <text x={616} y={168} fontSize="11" fontWeight="700" fill="#0f766e" fontFamily="JetBrains Mono">RBv</text>
                  {(rightSup === 'pin' || rightSup === 'fixed') && (
                    <>
                      <line x1={672} y1={115} x2={616} y2={115} stroke="#0f766e" strokeWidth="2.4" markerEnd="url(#fbdTeal)" />
                      <text x={636} y={106} fontSize="11" fontWeight="700" fill="#0f766e" fontFamily="JetBrains Mono">RBh</text>
                    </>
                  )}
                  {rightSup === 'fixed' && (
                    <>
                      <path d="M 626 92 A 22 22 0 0 1 626 138" fill="none" stroke="#0f766e" strokeWidth="2.2" markerEnd="url(#fbdTeal)" />
                      <text x={625} y={84} fontSize="11" fontWeight="700" fill="#0f766e" fontFamily="JetBrains Mono">MB</text>
                    </>
                  )}
                </g>
              )}
            </g>
          </svg>
        </div>

        <div className="readout-grid">
          <div className="readout-tile">
            <div className="readout-label">Jumlah Reaksi Luar (r)</div>
            <div className="readout-value">{r}</div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Persamaan Statika (3 + s)</div>
            <div className="readout-value">{eqCount}</div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Derajat Ketidaktentuan</div>
            <div className="readout-value">{r - eqCount}</div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Kekangan Horizontal</div>
            <div className={`readout-value ${hasHorizontalRestraint ? 'success' : 'compression'}`}>
              {hasHorizontalRestraint ? 'Terkekang' : 'Bebas (Labil)'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
