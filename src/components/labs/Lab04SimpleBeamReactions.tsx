import React, { useMemo, useState } from 'react';
import { solveBeam } from '../../engine/beamSolver';
import type { BeamConfig } from '../../engine/types';
import { BeamSchematicSvg } from '../BeamSchematicSvg';

export const Lab04SimpleBeamReactions: React.FC = () => {
  const [L, setL] = useState(8);
  const [P, setP] = useState(40);
  const [xP, setXP] = useState(3);
  const [angle, setAngle] = useState(60);
  const [M0, setM0] = useState(20);
  const [xM, setXM] = useState(5);

  const config: BeamConfig = useMemo(
    () => ({
      type: 'simple',
      length: L,
      supportA: 0,
      supportB: L,
      pointLoads: [{ id: 'p1', x: Math.min(xP, L), magnitude: P, angleDeg: angle }],
      moments: M0 !== 0 ? [{ id: 'm1', x: Math.min(xM, L), magnitudeCW: M0 }] : [],
      distributedLoads: [],
    }),
    [L, P, xP, angle, M0, xM]
  );

  const res = useMemo(() => solveBeam(config), [config]);
  const Pv = P * Math.sin((angle * Math.PI) / 180);
  const Ph = P * Math.cos((angle * Math.PI) / 180);

  return (
    <div className="lab-grid">
      <div className="controls-box">
        <strong style={{ fontSize: '0.88rem', display: 'block', marginBottom: 12 }}>
          Pengaturan Beban & Bentang
        </strong>
        <div className="control-group">
          <div className="control-label"><span>Bentang Balok L</span><span className="control-val">{L} m</span></div>
          <input type="range" min={4} max={12} step={1} value={L} onChange={(e) => setL(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Beban Terpusat P</span><span className="control-val">{P} kN</span></div>
          <input type="range" min={0} max={100} step={5} value={P} onChange={(e) => setP(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Posisi Beban xP</span><span className="control-val">{Math.min(xP, L).toFixed(1)} m</span></div>
          <input type="range" min={0.5} max={L - 0.5} step={0.5} value={Math.min(xP, L - 0.5)} onChange={(e) => setXP(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Sudut Beban α (90° = vertikal)</span><span className="control-val">{angle}°</span></div>
          <input type="range" min={30} max={150} step={5} value={angle} onChange={(e) => setAngle(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Momen Luar M0 (CW +)</span><span className="control-val">{M0} kNm</span></div>
          <input type="range" min={-60} max={60} step={5} value={M0} onChange={(e) => setM0(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Posisi Momen xM</span><span className="control-val">{Math.min(xM, L).toFixed(1)} m</span></div>
          <input type="range" min={0.5} max={L - 0.5} step={0.5} value={Math.min(xM, L - 0.5)} onChange={(e) => setXM(Number(e.target.value))} />
        </div>
      </div>

      <div>
        <BeamSchematicSvg config={config} result={res} />

        <div className="readout-grid">
          <div className="readout-tile">
            <div className="readout-label">Sensor Load-Cell RAv</div>
            <div className="readout-value success">{res.reactions.RAv.toFixed(2)} kN</div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Sensor Horizontal RAh</div>
            <div className="readout-value tension">{res.reactions.RAh.toFixed(2)} kN</div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Sensor Load-Cell RBv</div>
            <div className="readout-value success">{res.reactions.RBv.toFixed(2)} kN</div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Uraian P (Pv / Ph)</div>
            <div className="readout-value">{Pv.toFixed(1)} / {Ph.toFixed(1)} kN</div>
          </div>
        </div>

        <div className="callout info">
          <strong>Kontrol Kesetimbangan:</strong>{' '}
          <span className="mono">
            ΣFx = {res.equilibriumCheck.sumFx.toFixed(3)} kN | ΣFy = {res.equilibriumCheck.sumFy.toFixed(3)} kN | ΣMA = {res.equilibriumCheck.sumMA.toFixed(3)} kNm
          </span>
        </div>
      </div>
    </div>
  );
};
