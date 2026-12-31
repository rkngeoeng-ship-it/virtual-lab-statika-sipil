import React, { useMemo, useState } from 'react';
import { solveThreeHingedArch } from '../../engine/frameArchSolver';
import type { SignConvention } from '../../engine/types';
import { DiagramPlotter, isBmdPositiveDown } from '../DiagramPlotter';

interface Lab12Props {
  convention: SignConvention;
}

export const Lab12ThreeHingedArch: React.FC<Lab12Props> = ({ convention }) => {
  const [shape, setShape] = useState<'parabolic' | 'circular'>('parabolic');
  const [span, setSpan] = useState(20);
  const [rise, setRise] = useState(5);
  const [udl, setUdl] = useState(12);
  const [P, setP] = useState(0);
  const [xP, setXP] = useState(5);

  const res = useMemo(
    () =>
      solveThreeHingedArch({
        shape,
        span,
        rise,
        pointLoad: { P, x: Math.min(xP, span) },
        udl: { q: udl, x1: 0, x2: span },
      }),
    [shape, span, rise, udl, P, xP]
  );

  const W = 740;
  const H = 230;
  const padX = 56;
  const baseY = 186;
  const plotW = W - 2 * padX;
  const xToSvg = (x: number) => padX + (x / span) * plotW;
  const yToSvg = (y: number) => baseY - (y / Math.max(8, rise + 1)) * 135;

  const archPath = res.points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xToSvg(p.x).toFixed(1)} ${yToSvg(p.y).toFixed(1)}`)
    .join(' ');

  return (
    <div className="lab-grid">
      <div className="controls-box">
        <strong style={{ fontSize: '0.88rem', display: 'block', marginBottom: 10 }}>
          Geometri Pelengkung &amp; Rasio f/L
        </strong>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 12 }}>
          <button
            className={`btn btn-sm ${shape === 'parabolic' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setShape('parabolic')}
          >
            Parabola
          </button>
          <button
            className={`btn btn-sm ${shape === 'circular' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setShape('circular')}
          >
            Lingkaran
          </button>
        </div>

        <div className="control-group">
          <div className="control-label"><span>Bentang L</span><span className="control-val">{span} m</span></div>
          <input type="range" min={12} max={30} step={2} value={span} onChange={(e) => setSpan(Number(e.target.value))} />
        </div>
        <div className="control-group" style={{ background: '#e8f0fe', padding: 10, borderRadius: 8 }}>
          <div className="control-label">
            <span style={{ color: '#1d4ed8' }}>Tinggi Puncak f (f/L = {(rise / span).toFixed(2)})</span>
            <span className="control-val" style={{ color: '#1d4ed8' }}>{rise} m</span>
          </div>
          <input type="range" min={2} max={8} step={0.5} value={rise} onChange={(e) => setRise(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Beban Merata Penuh q</span><span className="control-val">{udl} kN/m</span></div>
          <input type="range" min={0} max={24} step={2} value={udl} onChange={(e) => setUdl(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Beban Titik Tak Simetris P</span><span className="control-val">{P} kN</span></div>
          <input type="range" min={0} max={80} step={10} value={P} onChange={(e) => setP(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Posisi Beban xP</span><span className="control-val">{Math.min(xP, span)} m</span></div>
          <input type="range" min={2} max={span - 2} step={1} value={Math.min(xP, span - 2)} onChange={(e) => setXP(Number(e.target.value))} />
        </div>
      </div>

      <div>
        <div className="eng-viewport" style={{ marginBottom: 12 }}>
          <svg viewBox={`0 0 ${W} ${H}`} className="eng-svg">
            {/* Baseline */}
            <line x1={padX} y1={baseY} x2={W - padX} y2={baseY} stroke="#cbd5e1" strokeDasharray="4 4" />
            {/* Arch Curve */}
            <path d={archPath} fill="none" stroke="#1e3a5f" strokeWidth="6" strokeLinecap="round" />

            {/* Crown Hinge C */}
            <circle cx={xToSvg(span / 2)} cy={yToSvg(rise)} r="6.5" fill="#fef3c7" stroke="#d97706" strokeWidth="2.4" />
            <text x={xToSvg(span / 2)} y={yToSvg(rise) - 12} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#b45309">
              Sendi Puncak C (f={rise}m)
            </text>

            {/* Point Load */}
            {P > 0 && (() => {
              const pt = res.points.reduce((best, cur) =>
                Math.abs(cur.x - xP) < Math.abs(best.x - xP) ? cur : best
              );
              return (
                <g>
                  <line x1={xToSvg(pt.x)} y1={16} x2={xToSvg(pt.x)} y2={yToSvg(pt.y) - 8} stroke="#dc2626" strokeWidth="2.5" />
                  <text x={xToSvg(pt.x)} y={13} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#dc2626" fontFamily="JetBrains Mono">
                    P={P}kN
                  </text>
                </g>
              );
            })()}

            {/* Pins A & B + Horizontal Thrust Labels */}
            <circle cx={xToSvg(0)} cy={baseY} r="5" fill="#fff" stroke="#10203a" strokeWidth="2" />
            <circle cx={xToSvg(span)} cy={baseY} r="5" fill="#fff" stroke="#10203a" strokeWidth="2" />
            <text x={xToSvg(0)} y={baseY + 22} fontSize="10.5" fontWeight="700" fill="#0f766e" fontFamily="JetBrains Mono">
              VA={res.VA.toFixed(1)}kN | H={res.H.toFixed(1)}kN →
            </text>
            <text x={xToSvg(span)} y={baseY + 22} textAnchor="end" fontSize="10.5" fontWeight="700" fill="#0f766e" fontFamily="JetBrains Mono">
              ← H={res.H.toFixed(1)}kN | VB={res.VB.toFixed(1)}kN
            </text>
          </svg>
        </div>

        <DiagramPlotter
          title="Perbandingan Momen Pelengkung M_arch(x) = M0(x) − H·y(x)"
          unit="kNm"
          length={span}
          points={res.points.map((p) => ({ x: p.x, y: p.M_arch }))}
          color="#1d4ed8"
          fillColor="rgba(29,78,216,0.16)"
          positiveDown={isBmdPositiveDown(convention)}
          height={150}
          conventionHint={`Reduksi momen vs balok lurus: ${res.momentReductionPct.toFixed(1)}%`}
        />

        <DiagramPlotter
          title="Gaya Aksial Tekan Pelengkung N(x)"
          unit="kN"
          length={span}
          points={res.points.map((p) => ({ x: p.x, y: p.N_arch }))}
          color="#dc2626"
          fillColor="rgba(220,38,38,0.12)"
          height={130}
        />

        <div className="readout-grid">
          <div className="readout-tile">
            <div className="readout-label">Gaya Dorong Horizontal H</div>
            <div className="readout-value compression">{res.H.toFixed(2)} kN</div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Momen Balok Lurus M0_maks</div>
            <div className="readout-value">{res.maxBeamMoment.value.toFixed(2)} kNm</div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Momen Pelengkung |M_arch|_maks</div>
            <div className="readout-value success">{Math.abs(res.maxArchMoment.value).toFixed(2)} kNm</div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Efisiensi Reduksi Momen</div>
            <div className="readout-value tension">{res.momentReductionPct.toFixed(1)}%</div>
          </div>
        </div>
      </div>
    </div>
  );
};
