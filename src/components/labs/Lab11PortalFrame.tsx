import React, { useMemo, useState } from 'react';
import { solvePortalFrame } from '../../engine/frameArchSolver';
import type { ShearNotation, SignConvention } from '../../engine/types';
import { DiagramPlotter, isBmdPositiveDown } from '../DiagramPlotter';

interface Lab11Props {
  convention: SignConvention;
  shearNotation: ShearNotation;
}

export const Lab11PortalFrame: React.FC<Lab11Props> = ({ convention, shearNotation }) => {
  const [type, setType] = useState<'portal-biasa' | 'portal-tiga-sendi'>('portal-tiga-sendi');
  const [span, setSpan] = useState(8);
  const [hLeft, setHLeft] = useState(4);
  const [hRight, setHRight] = useState(4);
  const [udl, setUdl] = useState(12);
  const [wind, setWind] = useState(15);

  const res = useMemo(
    () =>
      solvePortalFrame({
        type,
        span,
        heightLeft: hLeft,
        heightRight: hRight,
        hingeX: span / 2,
        udlBeam: udl,
        pointLoadBeam: { P: 0, x: span / 2 },
        windLoadLeftCol: { H: wind, y: hLeft / 2 },
      }),
    [type, span, hLeft, hRight, udl, wind]
  );

  const bmdDown = isBmdPositiveDown(convention);

  // Schematic SVG coordinates
  const W = 740;
  const H = 260;
  const baseX = 190;
  const topY = 58;
  const sc = 36;
  const bx = baseX;
  const by = topY;
  const cx = baseX + span * sc;
  const cy = topY;
  const ax = bx;
  const ay = by + hLeft * sc;
  const dx = cx;
  const dy = cy + hRight * sc;

  return (
    <div className="lab-grid">
      <div className="controls-box">
        <strong style={{ fontSize: '0.88rem', display: 'block', marginBottom: 10 }}>
          Konfigurasi Portal 2D
        </strong>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 12 }}>
          <button
            className={`btn btn-sm ${type === 'portal-biasa' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setType('portal-biasa')}
          >
            Portal Biasa (Sendi–Rol)
          </button>
          <button
            className={`btn btn-sm ${type === 'portal-tiga-sendi' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setType('portal-tiga-sendi')}
          >
            Portal 3 Sendi
          </button>
        </div>

        <div className="control-group">
          <div className="control-label"><span>Bentang Balok L</span><span className="control-val">{span} m</span></div>
          <input type="range" min={6} max={10} step={1} value={span} onChange={(e) => setSpan(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Tinggi Kolom Kiri (hL)</span><span className="control-val">{hLeft} m</span></div>
          <input type="range" min={3} max={5} step={0.5} value={hLeft} onChange={(e) => setHLeft(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Tinggi Kolom Kanan (hR)</span><span className="control-val">{hRight} m</span></div>
          <input type="range" min={3} max={5} step={0.5} value={hRight} onChange={(e) => setHRight(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Beban Merata Balok q</span><span className="control-val">{udl} kN/m</span></div>
          <input type="range" min={0} max={24} step={2} value={udl} onChange={(e) => setUdl(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Beban Angin Lateral Hw (Kolom Kiri)</span><span className="control-val">{wind} kN</span></div>
          <input type="range" min={0} max={40} step={5} value={wind} onChange={(e) => setWind(Number(e.target.value))} />
        </div>
      </div>

      <div>
        <div className="eng-viewport" style={{ marginBottom: 12 }}>
          <svg viewBox={`0 0 ${W} ${H}`} className="eng-svg">
            <defs>
              <marker id="pfRed" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
              </marker>
              <marker id="pfTeal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#0f766e" />
              </marker>
            </defs>

            {/* UDL on beam */}
            {udl > 0 && (
              <g>
                <rect x={bx} y={by - 28} width={cx - bx} height={24} fill="rgba(220,38,38,0.12)" stroke="#dc2626" strokeWidth="1.4" />
                <text x={(bx + cx) / 2} y={by - 34} textAnchor="middle" fontSize="11" fontWeight="700" fill="#dc2626" fontFamily="JetBrains Mono">
                  q = {udl} kN/m
                </text>
              </g>
            )}

            {/* Wind load on left column */}
            {wind > 0 && (
              <g>
                <line x1={ax - 60} y1={(ay + by) / 2} x2={ax - 8} y2={(ay + by) / 2} stroke="#dc2626" strokeWidth="2.6" markerEnd="url(#pfRed)" />
                <text x={ax - 65} y={(ay + by) / 2 + 4} textAnchor="end" fontSize="11" fontWeight="700" fill="#dc2626" fontFamily="JetBrains Mono">
                  Hw={wind}kN
                </text>
              </g>
            )}

            {/* Frame members */}
            <polyline points={`${ax},${ay} ${bx},${by} ${cx},${cy} ${dx},${dy}`} fill="none" stroke="#1e3a5f" strokeWidth="7" strokeLinejoin="miter" />

            {/* Internal hinge for 3-hinged portal */}
            {type === 'portal-tiga-sendi' && (
              <g>
                <circle cx={(bx + cx) / 2} cy={by} r="6.5" fill="#fef3c7" stroke="#d97706" strokeWidth="2.4" />
                <text x={(bx + cx) / 2} y={by + 20} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#b45309">
                  Sendi S (M=0)
                </text>
              </g>
            )}

            {/* Labels */}
            <text x={ax - 16} y={ay + 6} fontSize="11" fontWeight="800">A</text>
            <text x={bx - 16} y={by - 6} fontSize="11" fontWeight="800">B</text>
            <text x={cx + 10} y={cy - 6} fontSize="11" fontWeight="800">C</text>
            <text x={dx + 10} y={dy + 6} fontSize="11" fontWeight="800">D</text>

            {/* Support symbols */}
            <polygon points={`${ax},${ay + 4} ${ax - 10},${ay + 20} ${ax + 10},${ay + 20}`} fill="#e2e8f0" stroke="#1e293b" strokeWidth="1.8" />
            <polygon points={`${dx},${dy + 4} ${dx - 10},${dy + 20} ${dx + 10},${dy + 20}`} fill="#e2e8f0" stroke="#1e293b" strokeWidth="1.8" />
            {type === 'portal-biasa' && (
              <>
                <circle cx={dx - 5} cy={dy + 24} r="3" fill="#fff" stroke="#1e293b" strokeWidth="1.5" />
                <circle cx={dx + 5} cy={dy + 24} r="3" fill="#fff" stroke="#1e293b" strokeWidth="1.5" />
              </>
            )}

            {/* Reaction Labels */}
            <text x={ax} y={ay + 38} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f766e" fontFamily="JetBrains Mono">
              RAv={res.reactions.RAv.toFixed(1)} | RAh={res.reactions.RAh.toFixed(1)}
            </text>
            <text x={dx} y={dy + 38} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f766e" fontFamily="JetBrains Mono">
              RDv={res.reactions.RDv.toFixed(1)} | RDh={res.reactions.RDh.toFixed(1)}
            </text>
          </svg>
        </div>

        <DiagramPlotter
          title={`Diagram Momen Balok BC (BMD)`}
          unit="kNm"
          length={span}
          points={res.beam.map((p) => ({ x: p.x, y: p.M }))}
          color="#1d4ed8"
          fillColor="rgba(29,78,216,0.15)"
          positiveDown={bmdDown}
          height={155}
          conventionHint={`Sudut B: M = ${res.beam[0]?.M.toFixed(1)} kNm | Sudut C: M = ${res.beam[res.beam.length - 1]?.M.toFixed(1)} kNm`}
        />

        <DiagramPlotter
          title={`Diagram Gaya Lintang Balok BC (SFD — ${shearNotation})`}
          unit="kN"
          length={span}
          points={res.beam.map((p) => ({ x: p.x, y: p.D }))}
          color="#0284c7"
          fillColor="rgba(2,132,199,0.14)"
          height={135}
        />

        <div className="readout-grid">
          <div className="readout-tile">
            <div className="readout-label">Gaya Aksial Kolom AB / CD</div>
            <div className="readout-value compression">
              {res.leftColumn[0]?.N.toFixed(1)} / {res.rightColumn[0]?.N.toFixed(1)} kN
            </div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Momen Ekstrem Portal</div>
            <div className="readout-value tension">
              {res.maxMoment.value.toFixed(2)} kNm ({res.maxMoment.member})
            </div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Cek Keseimbangan Sudut B</div>
            <div className="readout-value success">
              M_col = M_balok = {res.beam[0]?.M.toFixed(1)} kNm
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
