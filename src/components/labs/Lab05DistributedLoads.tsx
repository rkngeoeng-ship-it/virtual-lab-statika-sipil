import React, { useMemo, useState } from 'react';
import { solveBeam } from '../../engine/beamSolver';
import type { BeamConfig } from '../../engine/types';
import { BeamSchematicSvg } from '../BeamSchematicSvg';

export const Lab05DistributedLoads: React.FC = () => {
  const [L, setL] = useState(10);
  const [supportB, setSupportB] = useState(8); // < L creates overhang!
  const [q1, setQ1] = useState(6);
  const [q2, setQ2] = useState(24);
  const [x1, setX1] = useState(0);
  const [x2, setX2] = useState(10);
  const [showEq, setShowEq] = useState(true);

  const clampedX2 = Math.max(x1 + 1, Math.min(x2, L));

  const config: BeamConfig = useMemo(
    () => ({
      type: supportB < L ? 'overhang' : 'simple',
      length: L,
      supportA: 0,
      supportB: Math.min(supportB, L),
      pointLoads: [],
      moments: [],
      distributedLoads: [{ id: 'dl1', x1, x2: clampedX2, q1, q2 }],
    }),
    [L, supportB, x1, clampedX2, q1, q2]
  );

  const res = useMemo(() => solveBeam(config), [config]);
  const spanLoad = clampedX2 - x1;
  const Q = 0.5 * (q1 + q2) * spanLoad;
  const xBar = q1 + q2 > 0 ? x1 + (spanLoad / 3) * ((q1 + 2 * q2) / (q1 + q2)) : x1 + spanLoad / 2;

  return (
    <div className="lab-grid">
      <div className="controls-box">
        <strong style={{ fontSize: '0.88rem', display: 'block', marginBottom: 10 }}>
          Bentuk Beban Terdistribusi
        </strong>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
          <button className="btn btn-secondary btn-sm" onClick={() => { setQ1(15); setQ2(15); }}>Merata</button>
          <button className="btn btn-secondary btn-sm" onClick={() => { setQ1(0); setQ2(24); }}>Segitiga</button>
          <button className="btn btn-secondary btn-sm" onClick={() => { setQ1(8); setQ2(24); }}>Trapesium</button>
        </div>

        <div className="control-group">
          <div className="control-label"><span>Posisi Tumpuan B (Overstek jika &lt; L)</span><span className="control-val">{supportB} m / {L} m</span></div>
          <input type="range" min={4} max={L} step={0.5} value={supportB} onChange={(e) => setSupportB(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Intensitas Kiri q1</span><span className="control-val">{q1} kN/m</span></div>
          <input type="range" min={0} max={36} step={2} value={q1} onChange={(e) => setQ1(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Intensitas Kanan q2</span><span className="control-val">{q2} kN/m</span></div>
          <input type="range" min={0} max={36} step={2} value={q2} onChange={(e) => setQ2(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Rentang Beban (x1 – x2)</span><span className="control-val">{x1}–{clampedX2} m</span></div>
          <input type="range" min={0} max={L - 2} step={1} value={x1} onChange={(e) => setX1(Number(e.target.value))} />
          <input type="range" min={x1 + 1} max={L} step={1} value={clampedX2} onChange={(e) => setX2(Number(e.target.value))} />
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', cursor: 'pointer' }}>
          <input type="checkbox" checked={showEq} onChange={(e) => setShowEq(e.target.checked)} />
          Tampilkan Vektor Resultan Ekuivalen (Q)
        </label>
      </div>

      <div>
        <BeamSchematicSvg config={config} result={res} showEquivalentQ={showEq} />

        <div className="readout-grid">
          <div className="readout-tile">
            <div className="readout-label">Resultan Beban Q</div>
            <div className="readout-value compression">{Q.toFixed(2)} kN</div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Titik Berat Beban x̄</div>
            <div className="readout-value tension">{xBar.toFixed(2)} m</div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Reaksi RAv</div>
            <div className={`readout-value ${res.reactions.RAv < 0 ? 'compression' : 'success'}`}>
              {res.reactions.RAv.toFixed(2)} kN
            </div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Reaksi RBv</div>
            <div className="readout-value success">{res.reactions.RBv.toFixed(2)} kN</div>
          </div>
        </div>

        {res.reactions.RAv < 0 && (
          <div className="callout warning">
            <strong>Perhatian Uplift!</strong> Karena panjang overstek di kanan tumpuan B cukup besar, tumpuan A mengalami reaksi <strong>negatif (tarik ke bawah)</strong> sebesar {res.reactions.RAv.toFixed(2)} kN untuk mencegah balok terjungkit!
          </div>
        )}
      </div>
    </div>
  );
};
