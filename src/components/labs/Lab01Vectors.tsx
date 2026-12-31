import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { solveVectors2D } from '../../engine/vectors';
import type { VectorForce2D } from '../../engine/types';

export const Lab01Vectors: React.FC = () => {
  const [forces, setForces] = useState<VectorForce2D[]>([
    { id: 'f1', label: 'F1', magnitude: 40, angleDeg: 30, x: 0, y: 0 },
    { id: 'f2', label: 'F2', magnitude: 50, angleDeg: 120, x: 0, y: 0 },
    { id: 'f3', label: 'F3', magnitude: 30, angleDeg: 315, x: 0, y: 0 },
  ]);
  const [showEquilibrant, setShowEquilibrant] = useState(true);

  const res = useMemo(() => solveVectors2D(forces), [forces]);

  const updateForce = (id: string, patch: Partial<VectorForce2D>) => {
    setForces((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  };

  const addForce = () => {
    if (forces.length >= 6) return;
    const n = forces.length + 1;
    setForces((prev) => [
      ...prev,
      { id: `f-${Date.now()}`, label: `F${n}`, magnitude: 35, angleDeg: (n * 55) % 360, x: 0, y: 0 },
    ]);
  };

  const removeForce = (id: string) => {
    if (forces.length <= 1) return;
    setForces((prev) => prev.filter((f) => f.id !== id));
  };

  const maxCoord = Math.max(
    40,
    ...forces.map((f) => f.magnitude),
    ...res.polygonPoints.flatMap((p) => [Math.abs(p.x), Math.abs(p.y)])
  );
  const scale = 115 / maxCoord;
  const cx = 165;
  const cy = 155;
  const colors = ['#1d4ed8', '#0284c7', '#d97706', '#0f766e', '#7c3aed', '#be123c'];

  return (
    <div className="lab-grid">
      <div className="controls-box">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <strong style={{ fontSize: '0.88rem' }}>Daftar Vektor Gaya 2D</strong>
          <button className="btn btn-secondary btn-sm" onClick={addForce} disabled={forces.length >= 6}>
            <Plus size={14} /> Tambah Gaya
          </button>
        </div>

        {forces.map((f, idx) => (
          <div
            key={f.id}
            style={{
              background: '#fff',
              border: '1px solid var(--border-subtle)',
              borderRadius: 8,
              padding: 10,
              marginBottom: 10,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span className="mono" style={{ fontWeight: 700, color: colors[idx % colors.length] }}>
                {f.label}
              </span>
              <button
                className="btn btn-secondary btn-sm"
                style={{ padding: '2px 6px' }}
                onClick={() => removeForce(f.id)}
                disabled={forces.length <= 1}
                aria-label={`Hapus ${f.label}`}
              >
                <Trash2 size={13} />
              </button>
            </div>
            <div className="control-group" style={{ marginBottom: 6 }}>
              <div className="control-label">
                <span>Besar Gaya</span>
                <span className="control-val">{f.magnitude} kN</span>
              </div>
              <input
                type="range"
                min={5}
                max={100}
                step={5}
                value={f.magnitude}
                onChange={(e) => updateForce(f.id, { magnitude: Number(e.target.value) })}
              />
            </div>
            <div className="control-group" style={{ marginBottom: 0 }}>
              <div className="control-label">
                <span>Sudut θ (CCW dari +X)</span>
                <span className="control-val">{f.angleDeg}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={355}
                step={5}
                value={f.angleDeg}
                onChange={(e) => updateForce(f.id, { angleDeg: Number(e.target.value) })}
              />
            </div>
          </div>
        ))}

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={showEquilibrant}
            onChange={(e) => setShowEquilibrant(e.target.checked)}
          />
          Tampilkan Gaya Penyeimbang (Equilibrant −R)
        </label>
      </div>

      <div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 12 }}>
          {/* Force Table (Concurrent at Origin) */}
          <div className="eng-viewport">
            <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
              1. Papan Gaya Konkuren (Force Table Virtual)
            </div>
            <svg viewBox="0 0 330 310" className="eng-svg">
              <defs>
                <marker id="vecArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="context-stroke" />
                </marker>
              </defs>
              <circle cx={cx} cy={cy} r={120} fill="#f8fafc" stroke="#cbd5e1" strokeDasharray="3 3" />
              <circle cx={cx} cy={cy} r={60} fill="none" stroke="#e2e8f0" strokeDasharray="3 3" />
              <line x1={20} y1={cy} x2={310} y2={cy} stroke="#94a3b8" strokeWidth="1.2" />
              <line x1={cx} y1={20} x2={cx} y2={290} stroke="#94a3b8" strokeWidth="1.2" />
              <text x={304} y={cy - 6} fontSize="10" fill="#64748b" fontFamily="JetBrains Mono">+X</text>
              <text x={cx + 6} y={28} fontSize="10" fill="#64748b" fontFamily="JetBrains Mono">+Y</text>

              {res.components.map((c, idx) => {
                const ex = cx + c.fx * scale;
                const ey = cy - c.fy * scale;
                const col = colors[idx % colors.length];
                return (
                  <g key={c.id}>
                    <line x1={cx} y1={cy} x2={ex} y2={ey} stroke={col} strokeWidth="2.5" markerEnd="url(#vecArrow)" />
                    <text x={ex + (c.fx >= 0 ? 6 : -18)} y={ey + (c.fy >= 0 ? -5 : 13)} fontSize="11" fontWeight="700" fill={col} fontFamily="JetBrains Mono">
                      {c.label}
                    </text>
                  </g>
                );
              })}

              {/* Resultant */}
              {res.resultant > 0.1 && (
                <g>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={cx + res.sumFx * scale}
                    y2={cy - res.sumFy * scale}
                    stroke="#dc2626"
                    strokeWidth="3.2"
                    markerEnd="url(#vecArrow)"
                  />
                  <text
                    x={cx + res.sumFx * scale + 6}
                    y={cy - res.sumFy * scale - 6}
                    fontSize="11.5"
                    fontWeight="800"
                    fill="#dc2626"
                    fontFamily="JetBrains Mono"
                  >
                    R={res.resultant.toFixed(1)}
                  </text>
                </g>
              )}

              {/* Equilibrant */}
              {showEquilibrant && res.resultant > 0.1 && (
                <g>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={cx - res.sumFx * scale}
                    y2={cy + res.sumFy * scale}
                    stroke="#0f766e"
                    strokeWidth="2.2"
                    strokeDasharray="5 3"
                    markerEnd="url(#vecArrow)"
                  />
                  <text
                    x={cx - res.sumFx * scale - 10}
                    y={cy + res.sumFy * scale + 14}
                    fontSize="10.5"
                    fontWeight="700"
                    fill="#0f766e"
                    fontFamily="JetBrains Mono"
                  >
                    −R (Penyeimbang)
                  </text>
                </g>
              )}
              <circle cx={cx} cy={cy} r="4" fill="#10203a" />
            </svg>
          </div>

          {/* Force Polygon (Graphical Method) */}
          <div className="eng-viewport">
            <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
              2. Metode Grafis — Poligon Gaya (Head-to-Tail)
            </div>
            <svg viewBox="0 0 330 310" className="eng-svg">
              <line x1={20} y1={cy} x2={310} y2={cy} stroke="#e2e8f0" strokeWidth="1" />
              <line x1={cx} y1={20} x2={cx} y2={290} stroke="#e2e8f0" strokeWidth="1" />

              {res.polygonPoints.slice(0, -1).map((p, idx) => {
                const next = res.polygonPoints[idx + 1];
                const x1 = cx + p.x * scale;
                const y1 = cy - p.y * scale;
                const x2 = cx + next.x * scale;
                const y2 = cy - next.y * scale;
                const col = colors[idx % colors.length];
                return (
                  <g key={idx}>
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={col} strokeWidth="2.4" markerEnd="url(#vecArrow)" />
                    <text x={(x1 + x2) / 2 + 5} y={(y1 + y2) / 2 - 4} fontSize="10.5" fontWeight="700" fill={col} fontFamily="JetBrains Mono">
                      {next.label}
                    </text>
                  </g>
                );
              })}

              {/* Closing vector R */}
              {res.resultant > 0.1 && (
                <line
                  x1={cx}
                  y1={cy}
                  x2={cx + res.sumFx * scale}
                  y2={cy - res.sumFy * scale}
                  stroke="#dc2626"
                  strokeWidth="3"
                  strokeDasharray="6 3"
                  markerEnd="url(#vecArrow)"
                />
              )}
              <circle cx={cx} cy={cy} r="4" fill="#10203a" />
              <text x={cx + 6} y={cy + 14} fontSize="10" fill="#475569" fontFamily="JetBrains Mono">O(0,0)</text>
            </svg>
          </div>
        </div>

        <div className="readout-grid">
          <div className="readout-tile">
            <div className="readout-label">Komponen ΣFx (Rx)</div>
            <div className="readout-value">{res.sumFx.toFixed(2)} kN</div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Komponen ΣFy (Ry)</div>
            <div className="readout-value">{res.sumFy.toFixed(2)} kN</div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Resultan R</div>
            <div className="readout-value compression">{res.resultant.toFixed(2)} kN</div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Sudut Arah θR</div>
            <div className="readout-value">{res.resultantAngleDeg.toFixed(1)}°</div>
          </div>
        </div>

        <div style={{ marginTop: 12, overflowX: 'auto' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Gaya</th>
                <th>F (kN)</th>
                <th>θ (°)</th>
                <th>Fx = F cos θ (kN)</th>
                <th>Fy = F sin θ (kN)</th>
              </tr>
            </thead>
            <tbody>
              {forces.map((f, idx) => (
                <tr key={f.id}>
                  <td className="mono" style={{ fontWeight: 700, color: colors[idx % colors.length] }}>{f.label}</td>
                  <td className="mono">{f.magnitude.toFixed(1)}</td>
                  <td className="mono">{f.angleDeg}°</td>
                  <td className="mono">{res.components[idx].fx.toFixed(2)}</td>
                  <td className="mono">{res.components[idx].fy.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
