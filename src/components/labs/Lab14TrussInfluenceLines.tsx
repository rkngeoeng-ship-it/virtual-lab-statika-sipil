import React, { useMemo, useState } from 'react';
import { computeTrussInfluenceLine, sampleInfluenceAt } from '../../engine/influenceLineSolver';
import { buildTrussPreset } from '../../engine/trussSolver';
import { DiagramPlotter } from '../DiagramPlotter';

export const Lab14TrussInfluenceLines: React.FC = () => {
  const [preset, setPreset] = useState<'pratt-4' | 'howe-4' | 'warren-4'>('pratt-4');
  const [targetMemberId, setTargetMemberId] = useState('M11'); // Diagonal D2 on Pratt/Howe
  const [loadX, setLoadX] = useState(8);
  const [truckP, setTruckP] = useState(60);

  const panelW = 4;
  const height = 3;
  const span = 16;

  const cfg = useMemo(() => buildTrussPreset(preset, panelW, height, 0, 0), [preset]);
  const validTarget = cfg.members.some((m) => m.id === targetMemberId) ? targetMemberId : cfg.members[0].id;
  const targetMeta = cfg.members.find((m) => m.id === validTarget)!;

  const il = useMemo(
    () => computeTrussInfluenceLine(preset, panelW, height, validTarget),
    [preset, validTarget]
  );

  const currentOrd = sampleInfluenceAt(il.points, loadX);
  const currentForce = currentOrd * truckP;

  const nodeMap = new Map(cfg.nodes.map((n) => [n.id, n]));
  const W = 740;
  const H = 200;
  const padX = 56;
  const scaleX = (W - 2 * padX) / span;
  const baseY = 152;
  const toSvg = (x: number, y: number) => ({ sx: padX + x * scaleX, sy: baseY - y * 36 });

  return (
    <div className="lab-grid">
      <div className="controls-box">
        <strong style={{ fontSize: '0.88rem', display: 'block', marginBottom: 10 }}>
          Pilih Jembatan &amp; Batang Target
        </strong>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 12 }}>
          {(['pratt-4', 'howe-4', 'warren-4'] as const).map((p) => (
            <button
              key={p}
              className={`btn btn-sm ${preset === p ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => { setPreset(p); setTargetMemberId(p === 'warren-4' ? 'M11' : 'M11'); }}
            >
              {p === 'pratt-4' ? 'Pratt' : p === 'howe-4' ? 'Howe' : 'Warren'}
            </button>
          ))}
        </div>

        <div className="control-group">
          <div className="control-label"><span>Batang Target Garis Pengaruh</span></div>
          <select className="field-select" value={validTarget} onChange={(e) => setTargetMemberId(e.target.value)}>
            {cfg.members.map((m) => (
              <option key={m.id} value={m.id}>
                Batang {m.label} ({nodeMap.get(m.start)?.label}–{nodeMap.get(m.end)?.label})
              </option>
            ))}
          </select>
        </div>

        <div className="control-group" style={{ background: '#e8f0fe', padding: 10, borderRadius: 8 }}>
          <div className="control-label">
            <span style={{ color: '#1d4ed8' }}>Posisi Beban Kendaraan x</span>
            <span className="control-val" style={{ color: '#1d4ed8' }}>{loadX.toFixed(1)} m</span>
          </div>
          <input type="range" min={0} max={span} step={0.5} value={loadX} onChange={(e) => setLoadX(Number(e.target.value))} />
        </div>

        <div className="control-group">
          <div className="control-label"><span>Beban Kendaraan P</span><span className="control-val">{truckP} kN</span></div>
          <input type="range" min={20} max={120} step={10} value={truckP} onChange={(e) => setTruckP(Number(e.target.value))} />
        </div>

        {il.hasStressReversal ? (
          <div className="callout warning" style={{ marginBottom: 0 }}>
            <strong>Terdeteksi Pembalikan Gaya (Stress Reversal)!</strong> Batang <strong>{targetMeta.label}</strong> mengalami baik <strong>Tarik (+)</strong> maupun <strong>Tekan (−)</strong> saat kendaraan melintas.
          </div>
        ) : (
          <div className="callout info" style={{ marginBottom: 0 }}>
            Batang <strong>{targetMeta.label}</strong> selalu bekerja pada satu tanda gaya (tidak mengalami pembalikan gaya).
          </div>
        )}
      </div>

      <div>
        <div className="eng-viewport" style={{ marginBottom: 12 }}>
          <svg viewBox={`0 0 ${W} ${H}`} className="eng-svg">
            {cfg.members.map((m) => {
              const p1 = toSvg(nodeMap.get(m.start)!.x, nodeMap.get(m.start)!.y);
              const p2 = toSvg(nodeMap.get(m.end)!.x, nodeMap.get(m.end)!.y);
              const isTarget = m.id === validTarget;
              const col = isTarget
                ? currentForce > 0.05
                  ? '#0284c7'
                  : currentForce < -0.05
                  ? '#dc2626'
                  : '#d97706'
                : '#cbd5e1';
              return (
                <line key={m.id} x1={p1.sx} y1={p1.sy} x2={p2.sx} y2={p2.sy} stroke={col} strokeWidth={isTarget ? 6 : 2.2} strokeLinecap="round" />
              );
            })}

            {/* Moving load marker on floor deck */}
            <circle cx={toSvg(loadX, 0).sx} cy={baseY + 2} r="7" fill="#dc2626" />
            <text x={toSvg(loadX, 0).sx} y={baseY + 26} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#dc2626" fontFamily="JetBrains Mono">
              P={truckP}kN @ {loadX}m
            </text>

            {cfg.nodes.map((n) => {
              const p = toSvg(n.x, n.y);
              return (
                <g key={n.id}>
                  <circle cx={p.sx} cy={p.sy} r="4.5" fill="#fff" stroke="#10203a" strokeWidth="1.8" />
                  <text x={p.sx} y={p.sy - 9} textAnchor="middle" fontSize="10" fontWeight="700">{n.label}</text>
                </g>
              );
            })}
          </svg>
        </div>

        <DiagramPlotter
          title={`Garis Pengaruh Gaya Batang ${targetMeta.label} (Transfer Panel Lantai)`}
          unit="kN/kN"
          length={span}
          points={il.points.map((p) => ({ x: p.x, y: p.value }))}
          color="#1d4ed8"
          fillColor="rgba(29,78,216,0.14)"
          markerX={loadX}
          height={175}
          conventionHint="(+ Tarik di atas, − Tekan di bawah)"
        />

        <div className="readout-grid">
          <div className="readout-tile">
            <div className="readout-label">Gaya Batang {targetMeta.label} Saat Ini</div>
            <div className={`readout-value ${currentForce > 0.05 ? 'tension' : currentForce < -0.05 ? 'compression' : ''}`}>
              {currentForce > 0 ? `+${currentForce.toFixed(2)}` : currentForce.toFixed(2)} kN
            </div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Tarik Maksimum (+)</div>
            <div className="readout-value tension">
              +{(il.maxTension.value * truckP).toFixed(2)} kN (@ {il.maxTension.x}m)
            </div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Tekan Maksimum (−)</div>
            <div className="readout-value compression">
              {(il.maxCompression.value * truckP).toFixed(2)} kN (@ {il.maxCompression.x}m)
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
