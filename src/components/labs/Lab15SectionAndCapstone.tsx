import React, { useMemo, useState } from 'react';
import { buildSectionPreset, solveCompositeSection } from '../../engine/sectionSolver';

export const Lab15SectionAndCapstone: React.FC = () => {
  const [preset, setPreset] = useState<'t-beam' | 'i-beam' | 'l-angle' | 'box' | 'rect'>('t-beam');
  const [scale, setScale] = useState(1.0);
  // Capstone Mini-Design Challenge parameters
  const [bridgeSpan, setBridgeSpan] = useState(8);
  const [liveQ, setLiveQ] = useState(18);
  const [allowStress, setAllowStress] = useState(160); // MPa (steel / composite)

  const rects = useMemo(() => buildSectionPreset(preset, scale), [preset, scale]);
  const res = useMemo(() => solveCompositeSection(rects), [rects]);

  // Capstone calculation: M_max = q * L^2 / 8 (kNm -> Nmm: * 1e6)
  const MmaxKnm = (liveQ * bridgeSpan * bridgeSpan) / 8;
  const MmaxNmm = MmaxKnm * 1e6;
  const yMax = Math.max(res.yTop, res.yBot);
  const sigmaMax = res.Ix > 0 ? (MmaxNmm * yMax) / res.Ix : 0; // N/mm^2 = MPa
  const safetyFactor = sigmaMax > 0 ? allowStress / sigmaMax : 99;
  const isSafe = safetyFactor >= 1.5;

  // SVG bounding box
  const maxDim = Math.max(380, ...rects.flatMap((r) => [r.x + r.width, r.y + r.height])) + 40;
  const svgSize = 270;
  const sc = (svgSize - 50) / maxDim;
  const ox = 40;
  const oy = svgSize - 25;

  return (
    <div className="lab-grid">
      <div className="controls-box">
        <strong style={{ fontSize: '0.88rem', display: 'block', marginBottom: 10 }}>
          Bagian A: Penampang Komposit
        </strong>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
          {(
            [
              ['t-beam', 'Balok-T'],
              ['i-beam', 'Profil I/WF'],
              ['box', 'Box Girder'],
              ['l-angle', 'Profil L'],
              ['rect', 'Persegi'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              className={`btn btn-sm ${preset === id ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setPreset(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="control-group">
          <div className="control-label"><span>Skala Dimensi Profil</span><span className="control-val">{(scale * 100).toFixed(0)}%</span></div>
          <input type="range" min={0.7} max={1.6} step={0.05} value={scale} onChange={(e) => setScale(Number(e.target.value))} />
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--border-subtle)', margin: '14px 0' }} />
        <strong style={{ fontSize: '0.88rem', display: 'block', marginBottom: 10 }}>
          Bagian B: Proyek Mini Desain Gelagar
        </strong>
        <div className="control-group">
          <div className="control-label"><span>Bentang Gelagar L</span><span className="control-val">{bridgeSpan} m</span></div>
          <input type="range" min={4} max={14} step={1} value={bridgeSpan} onChange={(e) => setBridgeSpan(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Beban Merata Rencana q</span><span className="control-val">{liveQ} kN/m</span></div>
          <input type="range" min={6} max={40} step={2} value={liveQ} onChange={(e) => setLiveQ(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Tegangan Izin Material σ_izin</span><span className="control-val">{allowStress} MPa</span></div>
          <input type="range" min={100} max={250} step={10} value={allowStress} onChange={(e) => setAllowStress(Number(e.target.value))} />
        </div>
      </div>

      <div>
        <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 14, alignItems: 'start' }}>
          {/* Cross-section SVG */}
          <div className="eng-viewport">
            <div style={{ fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>Penampang &amp; Garis Netral (ȳ)</div>
            <svg viewBox={`0 0 ${svgSize} ${svgSize}`} className="eng-svg">
              <line x1={ox} y1={oy} x2={svgSize - 10} y2={oy} stroke="#94a3b8" strokeWidth="1.2" />
              <line x1={ox} y1={15} x2={ox} y2={oy} stroke="#94a3b8" strokeWidth="1.2" />

              {rects.map((r) => (
                <rect
                  key={r.id}
                  x={ox + r.x * sc}
                  y={oy - (r.y + r.height) * sc}
                  width={r.width * sc}
                  height={r.height * sc}
                  fill="rgba(29, 78, 216, 0.22)"
                  stroke="#1d4ed8"
                  strokeWidth="2"
                />
              ))}

              {/* Neutral Axis X & Y */}
              <line
                x1={20}
                y1={oy - res.yBar * sc}
                x2={svgSize - 10}
                y2={oy - res.yBar * sc}
                stroke="#dc2626"
                strokeWidth="1.8"
                strokeDasharray="5 3"
              />
              <line
                x1={ox + res.xBar * sc}
                y1={15}
                x2={ox + res.xBar * sc}
                y2={oy + 10}
                stroke="#0f766e"
                strokeWidth="1.5"
                strokeDasharray="5 3"
              />
              <circle cx={ox + res.xBar * sc} cy={oy - res.yBar * sc} r="5.5" fill="#dc2626" stroke="#fff" strokeWidth="1.5" />
              <text x={svgSize - 14} y={oy - res.yBar * sc - 5} textAnchor="end" fontSize="9.5" fontWeight="700" fill="#dc2626" fontFamily="JetBrains Mono">
                ȳ={res.yBar.toFixed(1)}mm
              </text>
            </svg>
          </div>

          {/* Capstone Verdict & Properties */}
          <div>
            <div className={`callout ${isSafe ? 'success' : 'danger'}`} style={{ marginTop: 0 }}>
              <strong>
                {isSafe
                  ? `DESAIN AMAN (Safety Factor = ${safetyFactor.toFixed(2)} ≥ 1,50)`
                  : `DESAIN TIDAK AMAN (Safety Factor = ${safetyFactor.toFixed(2)} < 1,50)`}
              </strong>
              <div style={{ fontSize: '0.82rem', marginTop: 4 }}>
                Momen rencana <span className="mono">M_maks = {MmaxKnm.toFixed(1)} kNm</span> menghasilkan tegangan lentur{' '}
                <span className="mono">σ_maks = {sigmaMax.toFixed(1)} MPa</span> (batas izin {allowStress} MPa).
                {!isSafe && ' Perbesar skala profil atau pilih profil I/Box yang memiliki inersia Ix lebih efisien!'}
              </div>
            </div>

            <div className="readout-grid" style={{ marginTop: 8 }}>
              <div className="readout-tile">
                <div className="readout-label">Luas Total A</div>
                <div className="readout-value">{res.totalArea.toFixed(0)} mm²</div>
              </div>
              <div className="readout-tile">
                <div className="readout-label">Titik Berat (x̄, ȳ)</div>
                <div className="readout-value">{res.xBar.toFixed(1)}, {res.yBar.toFixed(1)} mm</div>
              </div>
              <div className="readout-tile">
                <div className="readout-label">Inersia Ix</div>
                <div className="readout-value tension">{(res.Ix / 1e6).toFixed(2)} ×10⁶ mm⁴</div>
              </div>
              <div className="readout-tile">
                <div className="readout-label">Jari-jari Girasi rx</div>
                <div className="readout-value">{res.rx.toFixed(1)} mm</div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ marginTop: 12, overflowX: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 8 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Sub-Elemen</th>
                <th>Luas Ai (mm²)</th>
                <th>yi (mm)</th>
                <th>dy = yi − ȳ</th>
                <th>Ix0 (×10⁶)</th>
                <th>A·dy² (×10⁶)</th>
                <th>Total Ix (×10⁶ mm⁴)</th>
              </tr>
            </thead>
            <tbody>
              {res.parts.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 600 }}>{p.label}</td>
                  <td className="mono">{p.area.toFixed(0)}</td>
                  <td className="mono">{p.cy.toFixed(1)}</td>
                  <td className="mono">{p.dy.toFixed(1)}</td>
                  <td className="mono">{(p.Ix0 / 1e6).toFixed(2)}</td>
                  <td className="mono">{((p.area * p.dy * p.dy) / 1e6).toFixed(2)}</td>
                  <td className="mono" style={{ fontWeight: 700 }}>{(p.IxContrib / 1e6).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
