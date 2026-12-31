import React, { useEffect, useMemo, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import {
  computeBeamInfluenceLine,
  evaluateMovingTrain,
  sampleInfluenceAt,
  type BeamInfluenceMetric,
} from '../../engine/influenceLineSolver';
import { DiagramPlotter } from '../DiagramPlotter';

export const Lab13BeamInfluenceLines: React.FC = () => {
  const [beamMode, setBeamMode] = useState<'simple' | 'gerber'>('simple');
  const [metric, setMetric] = useState<BeamInfluenceMetric>('MC');
  const [sectionC, setSectionC] = useState(4);
  const [unitX, setUnitX] = useState(4);
  const [playing, setPlaying] = useState(false);
  const [truckP1, setTruckP1] = useState(60);
  const [truckP2, setTruckP2] = useState(80);
  const [axleSpacing, setAxleSpacing] = useState(3);

  const length = beamMode === 'simple' ? 12 : 14;
  const clampedC = Math.min(sectionC, beamMode === 'simple' ? 10 : 5);

  const il = useMemo(
    () =>
      computeBeamInfluenceLine(
        beamMode === 'simple'
          ? { type: 'simple', length: 12, supportA: 0, supportB: 12 }
          : { type: 'gerber', length: 14, supportA: 0, supportB: 6, supportC: 14, hingeX: 8 },
        metric,
        clampedC
      ),
    [beamMode, metric, clampedC]
  );

  const envelope = useMemo(
    () =>
      evaluateMovingTrain(il.points, length, [
        { load: truckP1, offsetBehindLead: 0 },
        { load: truckP2, offsetBehindLead: axleSpacing },
      ]),
    [il, length, truckP1, truckP2, axleSpacing]
  );

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setUnitX((prev) => (prev >= length ? 0 : Number((prev + 0.25).toFixed(2))));
    }, 60);
    return () => window.clearInterval(id);
  }, [playing, length]);

  const currentOrd = sampleInfluenceAt(il.points, unitX);
  const currentTruckResp =
    truckP1 * sampleInfluenceAt(il.points, unitX) +
    truckP2 * sampleInfluenceAt(il.points, unitX - axleSpacing);

  const metricLabel =
    metric === 'RA' ? 'GP Reaksi RA' : metric === 'RB' ? 'GP Reaksi RB' : metric === 'DC' ? `GP Gaya Lintang di C (x=${clampedC}m)` : `GP Momen di C (x=${clampedC}m)`;
  const unit = metric === 'MC' ? 'm' : 'kN/kN';

  return (
    <div className="lab-grid">
      <div className="controls-box">
        <strong style={{ fontSize: '0.88rem', display: 'block', marginBottom: 10 }}>
          Simulator Beban Bergerak (Moving Load)
        </strong>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 10 }}>
          <button
            className={`btn btn-sm ${beamMode === 'simple' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => { setBeamMode('simple'); setUnitX(4); }}
          >
            Balok Sederhana
          </button>
          <button
            className={`btn btn-sm ${beamMode === 'gerber' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => { setBeamMode('gerber'); setUnitX(4); }}
          >
            Balok Gerber
          </button>
        </div>

        <div className="control-group">
          <div className="control-label"><span>Fungsi Garis Pengaruh</span></div>
          <select className="field-select" value={metric} onChange={(e) => setMetric(e.target.value as BeamInfluenceMetric)}>
            <option value="MC">GP Momen Lentur di C (MC)</option>
            <option value="DC">GP Gaya Lintang di C (DC)</option>
            <option value="RA">GP Reaksi Tumpuan A (RA)</option>
            <option value="RB">GP Reaksi Tumpuan B (RB)</option>
          </select>
        </div>

        {(metric === 'MC' || metric === 'DC') && (
          <div className="control-group">
            <div className="control-label"><span>Potongan Tinjau C</span><span className="control-val">xC = {clampedC} m</span></div>
            <input type="range" min={1} max={beamMode === 'simple' ? 11 : 5} step={0.5} value={clampedC} onChange={(e) => setSectionC(Number(e.target.value))} />
          </div>
        )}

        <div className="control-group" style={{ background: '#e8f0fe', padding: 10, borderRadius: 8 }}>
          <div className="control-label">
            <span style={{ color: '#1d4ed8' }}>Posisi Roda Depan Truk (x)</span>
            <span className="control-val" style={{ color: '#1d4ed8' }}>{unitX.toFixed(2)} m</span>
          </div>
          <input type="range" min={0} max={length} step={0.2} value={Math.min(unitX, length)} onChange={(e) => setUnitX(Number(e.target.value))} />
          <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
            <button className="btn btn-primary btn-sm" onClick={() => setPlaying((p) => !p)} style={{ flex: 1 }}>
              {playing ? <><Pause size={14} /> Jeda</> : <><Play size={14} /> Jalankan Truk</>}
            </button>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => { setPlaying(false); setUnitX(Math.min(length, envelope.maxPosLeadX)); }}
            >
              Posisi Kritis
            </button>
          </div>
        </div>

        <div className="control-group">
          <div className="control-label"><span>Beban Gandar Depan P1</span><span className="control-val">{truckP1} kN</span></div>
          <input type="range" min={20} max={120} step={10} value={truckP1} onChange={(e) => setTruckP1(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Beban Gandar Belakang P2</span><span className="control-val">{truckP2} kN</span></div>
          <input type="range" min={20} max={150} step={10} value={truckP2} onChange={(e) => setTruckP2(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Jarak Antar Gandar</span><span className="control-val">{axleSpacing} m</span></div>
          <input type="range" min={1.5} max={5} step={0.5} value={axleSpacing} onChange={(e) => setAxleSpacing(Number(e.target.value))} />
        </div>
      </div>

      <div>
        {/* Moving Truck Bridge Graphic */}
        <div className="eng-viewport" style={{ marginBottom: 12 }}>
          <svg viewBox="0 0 760 130" className="eng-svg">
            {(() => {
              const padL = 56;
              const padR = 28;
              const plotW = 760 - padL - padR;
              const x2s = (x: number) => padL + (x / length) * plotW;
              const leadSvg = x2s(Math.min(unitX, length));
              const rearX = unitX - axleSpacing;
              const rearSvg = x2s(Math.max(0, rearX));
              return (
                <g>
                  {/* Bridge Deck */}
                  <rect x={padL} y={84} width={plotW} height={10} rx="2" fill="#1e3a5f" />
                  {/* Section C marker */}
                  <line x1={x2s(clampedC)} y1={22} x2={x2s(clampedC)} y2={112} stroke="#0f766e" strokeWidth="1.8" strokeDasharray="4 3" />
                  <text x={x2s(clampedC)} y={18} textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f766e">Potongan C</text>

                  {/* Supports */}
                  <polygon points={`${x2s(0)},94 ${x2s(0) - 9},110 ${x2s(0) + 9},110`} fill="#cbd5e1" stroke="#1e293b" strokeWidth="1.6" />
                  <polygon points={`${x2s(beamMode === 'simple' ? 12 : 6)},94 ${x2s(beamMode === 'simple' ? 12 : 6) - 9},110 ${x2s(beamMode === 'simple' ? 12 : 6) + 9},110`} fill="#cbd5e1" stroke="#1e293b" strokeWidth="1.6" />
                  {beamMode === 'gerber' && (
                    <>
                      <circle cx={x2s(8)} cy={89} r="5.5" fill="#fef3c7" stroke="#d97706" strokeWidth="2" />
                      <polygon points={`${x2s(14)},94 ${x2s(14) - 9},110 ${x2s(14) + 9},110`} fill="#cbd5e1" stroke="#1e293b" strokeWidth="1.6" />
                    </>
                  )}

                  {/* Truck Body */}
                  <rect x={rearSvg - 12} y={42} width={Math.max(36, leadSvg - rearSvg + 24)} height={28} rx="5" fill="#1d4ed8" />
                  <circle cx={leadSvg} cy={76} r="7" fill="#10203a" />
                  {rearX >= 0 && <circle cx={rearSvg} cy={76} r="7" fill="#10203a" />}
                  <text x={(leadSvg + rearSvg) / 2} y={60} textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff" fontFamily="JetBrains Mono">
                    {truckP2}kN | {truckP1}kN
                  </text>
                </g>
              );
            })()}
          </svg>
        </div>

        <DiagramPlotter
          title={metricLabel}
          unit={unit}
          length={length}
          points={il.points.map((p) => ({ x: p.x, y: p.value }))}
          color="#0f766e"
          fillColor="rgba(15, 118, 110, 0.16)"
          markerX={Math.min(unitX, length)}
          height={185}
          conventionHint="(Sumbu X = posisi beban satuan P = 1 bergerak)"
        />

        <div className="readout-grid">
          <div className="readout-tile">
            <div className="readout-label">Ordinat GP di x = {unitX.toFixed(1)}m</div>
            <div className="readout-value">{currentOrd.toFixed(3)} {unit}</div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Respons Truk Saat Ini</div>
            <div className="readout-value tension">{currentTruckResp.toFixed(2)} {metric === 'MC' ? 'kNm' : 'kN'}</div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Maksimum Positif Konvoi</div>
            <div className="readout-value success">
              +{envelope.maxPosValue.toFixed(2)} @ x={envelope.maxPosLeadX}m
            </div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Ekstrem Negatif Konvoi</div>
            <div className="readout-value compression">
              {envelope.maxNegValue.toFixed(2)} @ x={envelope.maxNegLeadX}m
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
