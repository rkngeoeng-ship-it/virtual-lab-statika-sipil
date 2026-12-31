import React, { useMemo, useState } from 'react';
import { evaluateBeamAtX, solveBeam } from '../../engine/beamSolver';
import type { BeamConfig, ShearNotation, SignConvention } from '../../engine/types';
import { BeamSchematicSvg } from '../BeamSchematicSvg';
import { DiagramPlotter, isBmdPositiveDown } from '../DiagramPlotter';

interface Lab06Props {
  convention: SignConvention;
  shearNotation: ShearNotation;
}

export const Lab06BeamInternalForces: React.FC<Lab06Props> = ({ convention, shearNotation }) => {
  const [L, setL] = useState(8);
  const [q, setQ] = useState(12);
  const [P, setP] = useState(30);
  const [xP, setXP] = useState(3);
  const [angle, setAngle] = useState(75);
  const [cutX, setCutX] = useState(4);

  const config: BeamConfig = useMemo(
    () => ({
      type: 'simple',
      length: L,
      supportA: 0,
      supportB: L,
      pointLoads: P > 0 ? [{ id: 'p1', x: Math.min(xP, L), magnitude: P, angleDeg: angle }] : [],
      moments: [],
      distributedLoads: q > 0 ? [{ id: 'd1', x1: 0, x2: L, q1: q, q2: q }] : [],
    }),
    [L, q, P, xP, angle]
  );

  const res = useMemo(() => solveBeam(config), [config]);
  const slice = useMemo(() => evaluateBeamAtX(config, Math.min(cutX, L)), [config, cutX, L]);

  const bmdDown = isBmdPositiveDown(convention);

  return (
    <div className="lab-grid">
      <div className="controls-box">
        <strong style={{ fontSize: '0.88rem', display: 'block', marginBottom: 12 }}>
          Live Section Slicer & Pembebanan
        </strong>

        <div className="control-group" style={{ background: '#e8f0fe', padding: 10, borderRadius: 8 }}>
          <div className="control-label">
            <span style={{ color: '#1d4ed8' }}>Posisi Potongan x</span>
            <span className="control-val" style={{ color: '#1d4ed8' }}>{Math.min(cutX, L).toFixed(2)} m</span>
          </div>
          <input
            type="range"
            min={0}
            max={L}
            step={0.1}
            value={Math.min(cutX, L)}
            onChange={(e) => setCutX(Number(e.target.value))}
          />
        </div>

        <div className="control-group">
          <div className="control-label"><span>Bentang L</span><span className="control-val">{L} m</span></div>
          <input type="range" min={6} max={12} step={1} value={L} onChange={(e) => setL(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Beban Merata q</span><span className="control-val">{q} kN/m</span></div>
          <input type="range" min={0} max={24} step={2} value={q} onChange={(e) => setQ(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Beban Titik P</span><span className="control-val">{P} kN</span></div>
          <input type="range" min={0} max={60} step={5} value={P} onChange={(e) => setP(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Posisi Beban xP</span><span className="control-val">{Math.min(xP, L)} m</span></div>
          <input type="range" min={1} max={L - 1} step={0.5} value={Math.min(xP, L - 1)} onChange={(e) => setXP(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Sudut Beban α</span><span className="control-val">{angle}°</span></div>
          <input type="range" min={45} max={90} step={5} value={angle} onChange={(e) => setAngle(Number(e.target.value))} />
        </div>

        {/* Mini Free Body Diagram at Cut X */}
        <div style={{ marginTop: 12, padding: 10, background: '#fff', border: '1px solid var(--border-subtle)', borderRadius: 8 }}>
          <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--ink-secondary)', marginBottom: 6 }}>
            GAYA DALAM DI POTONGAN x = {slice.x.toFixed(2)} m
          </div>
          <div className="mono" style={{ fontSize: '0.82rem', display: 'grid', gap: 4 }}>
            <div>N(x) = <strong>{slice.N.toFixed(2)} kN</strong> {slice.N > 0.05 ? '(Tarik)' : slice.N < -0.05 ? '(Tekan)' : ''}</div>
            <div>{shearNotation}(x) = <strong>{slice.D.toFixed(2)} kN</strong></div>
            <div>M(x) = <strong style={{ color: '#1d4ed8' }}>{slice.M.toFixed(2)} kNm</strong></div>
          </div>
        </div>
      </div>

      <div>
        <BeamSchematicSvg config={config} result={res} cutX={Math.min(cutX, L)} />

        <DiagramPlotter
          title="Diagram Gaya Normal (NFD)"
          unit="kN"
          length={L}
          points={res.points.map((p) => ({ x: p.x, y: p.N }))}
          color="#0f766e"
          fillColor="rgba(15, 118, 110, 0.14)"
          markerX={Math.min(cutX, L)}
          height={130}
        />

        <DiagramPlotter
          title={`Diagram Gaya Lintang (SFD — ${shearNotation})`}
          unit="kN"
          length={L}
          points={res.points.map((p) => ({ x: p.x, y: p.D }))}
          color="#0284c7"
          fillColor="rgba(2, 132, 199, 0.15)"
          markerX={Math.min(cutX, L)}
          height={155}
        />

        <DiagramPlotter
          title="Diagram Momen Lentur (BMD)"
          unit="kNm"
          length={L}
          points={res.points.map((p) => ({ x: p.x, y: p.M }))}
          color="#1d4ed8"
          fillColor="rgba(29, 78, 216, 0.15)"
          positiveDown={bmdDown}
          markerX={Math.min(cutX, L)}
          height={175}
          conventionHint={bmdDown ? '(Standar Indonesia: M+ ke bawah / serat tarik)' : '(Standar AS: M+ ke atas)'}
        />

        <div className="readout-grid">
          <div className="readout-tile">
            <div className="readout-label">Momen Maksimum M_maks</div>
            <div className="readout-value tension">
              {res.extrema.maxM.value.toFixed(2)} kNm @ {res.extrema.maxM.x.toFixed(2)}m
            </div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Lintang Ekstrem (+ / −)</div>
            <div className="readout-value">
              +{res.extrema.maxD.value.toFixed(1)} / {res.extrema.minD.value.toFixed(1)} kN
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
