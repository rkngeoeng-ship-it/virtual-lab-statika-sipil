import React, { useMemo, useState } from 'react';
import { solveVectors2D } from '../../engine/vectors';

export const Lab02Moments: React.FC = () => {
  const [f1, setF1] = useState(30);
  const [x1, setX1] = useState(2);
  const [f2, setF2] = useState(45);
  const [x2, setX2] = useState(6);
  const [coupleM, setCoupleM] = useState(25);
  const [pivotX, setPivotX] = useState(0);

  const res = useMemo(
    () =>
      solveVectors2D(
        [
          { id: '1', label: 'F1', magnitude: f1, angleDeg: 270, x: x1, y: 0 },
          { id: '2', label: 'F2', magnitude: f2, angleDeg: 270, x: x2, y: 0 },
        ],
        [{ id: 'c1', label: 'Mkopel', momentCW: coupleM, x: 5, y: 0 }],
        { x: pivotX, y: 0 }
      ),
    [f1, x1, f2, x2, coupleM, pivotX]
  );

  const L = 10;
  const W = 740;
  const H = 250;
  const padL = 54;
  const padR = 40;
  const plotW = W - padL - padR;
  const beamY = 148;
  const xToSvg = (x: number) => padL + (x / L) * plotW;

  const xRes = res.xIntercept ?? 0;

  return (
    <div className="lab-grid">
      <div className="controls-box">
        <strong style={{ fontSize: '0.88rem', display: 'block', marginBottom: 12 }}>
          Parameter Gaya & Pusat Momen
        </strong>

        <div className="control-group">
          <div className="control-label">
            <span>Gaya F1 (ke bawah)</span>
            <span className="control-val">{f1} kN</span>
          </div>
          <input type="range" min={5} max={80} step={5} value={f1} onChange={(e) => setF1(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label">
            <span>Posisi x1</span>
            <span className="control-val">{x1} m</span>
          </div>
          <input type="range" min={1} max={9} step={0.5} value={x1} onChange={(e) => setX1(Number(e.target.value))} />
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Gaya F2 (ke bawah)</span>
            <span className="control-val">{f2} kN</span>
          </div>
          <input type="range" min={5} max={80} step={5} value={f2} onChange={(e) => setF2(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label">
            <span>Posisi x2</span>
            <span className="control-val">{x2} m</span>
          </div>
          <input type="range" min={1} max={9} step={0.5} value={x2} onChange={(e) => setX2(Number(e.target.value))} />
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Momen Kopel M (CW +)</span>
            <span className="control-val">{coupleM} kNm</span>
          </div>
          <input type="range" min={-80} max={80} step={5} value={coupleM} onChange={(e) => setCoupleM(Number(e.target.value))} />
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>Geser Titik Pusat Momen O(x0)</span>
            <span className="control-val">x0 = {pivotX} m</span>
          </div>
          <input type="range" min={0} max={10} step={0.5} value={pivotX} onChange={(e) => setPivotX(Number(e.target.value))} />
        </div>
      </div>

      <div>
        <div className="eng-viewport">
          <svg viewBox={`0 0 ${W} ${H}`} className="eng-svg">
            <defs>
              <marker id="mArrowRed" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
              </marker>
              <marker id="mArrowBlue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#1d4ed8" />
              </marker>
            </defs>

            {/* Metric ruler */}
            {Array.from({ length: 11 }, (_, i) => (
              <g key={i}>
                <line x1={xToSvg(i)} y1={24} x2={xToSvg(i)} y2={H - 28} stroke="#f1f5f9" />
                <text x={xToSvg(i)} y={H - 10} textAnchor="middle" fontSize="10" fill="#64748b" fontFamily="JetBrains Mono">
                  {i}m
                </text>
              </g>
            ))}

            {/* Rigid bar */}
            <rect x={xToSvg(0)} y={beamY - 6} width={plotW} height={12} rx="3" fill="#1e3a5f" />

            {/* F1 & F2 */}
            <line x1={xToSvg(x1)} y1={beamY - 72} x2={xToSvg(x1)} y2={beamY - 10} stroke="#dc2626" strokeWidth="2.6" markerEnd="url(#mArrowRed)" />
            <text x={xToSvg(x1)} y={beamY - 78} textAnchor="middle" fontSize="11" fontWeight="700" fill="#dc2626" fontFamily="JetBrains Mono">
              F1={f1}kN
            </text>

            <line x1={xToSvg(x2)} y1={beamY - 72} x2={xToSvg(x2)} y2={beamY - 10} stroke="#dc2626" strokeWidth="2.6" markerEnd="url(#mArrowRed)" />
            <text x={xToSvg(x2)} y={beamY - 78} textAnchor="middle" fontSize="11" fontWeight="700" fill="#dc2626" fontFamily="JetBrains Mono">
              F2={f2}kN
            </text>

            {/* Resultant R at Varignon line of action */}
            {xRes >= 0 && xRes <= L && (
              <g>
                <line
                  x1={xToSvg(xRes)}
                  y1={beamY + 12}
                  x2={xToSvg(xRes)}
                  y2={beamY + 72}
                  stroke="#1d4ed8"
                  strokeWidth="3.2"
                  strokeDasharray="5 3"
                  markerEnd="url(#mArrowBlue)"
                />
                <text x={xToSvg(xRes)} y={beamY + 86} textAnchor="middle" fontSize="11" fontWeight="800" fill="#1d4ed8" fontFamily="JetBrains Mono">
                  R={res.resultant.toFixed(1)}kN @ x̄={xRes.toFixed(2)}m
                </text>
              </g>
            )}

            {/* Pivot O */}
            <circle cx={xToSvg(pivotX)} cy={beamY} r="7.5" fill="#fef3c7" stroke="#b45309" strokeWidth="2.5" />
            <text x={xToSvg(pivotX)} y={beamY + 26} textAnchor="middle" fontSize="11" fontWeight="700" fill="#b45309" fontFamily="JetBrains Mono">
              Pusat O ({pivotX}m)
            </text>

            {/* Lever arm line from O to xRes */}
            {xRes >= 0 && xRes <= L && Math.abs(xRes - pivotX) > 0.1 && (
              <g>
                <line x1={xToSvg(pivotX)} y1={beamY + 42} x2={xToSvg(xRes)} y2={beamY + 42} stroke="#0f766e" strokeWidth="1.8" />
                <text x={(xToSvg(pivotX) + xToSvg(xRes)) / 2} y={beamY + 38} textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f766e" fontFamily="JetBrains Mono">
                  d⊥ = {Math.abs(xRes - pivotX).toFixed(2)} m
                </text>
              </g>
            )}
          </svg>
        </div>

        <div className="readout-grid">
          <div className="readout-tile">
            <div className="readout-label">Resultan Vertikal R</div>
            <div className="readout-value">{res.resultant.toFixed(2)} kN</div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">ΣM terhadap O (CW +)</div>
            <div className="readout-value compression">{res.totalMomentPivotCW.toFixed(2)} kNm</div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Titik Tangkap x̄ (Varignon)</div>
            <div className="readout-value tension">{xRes.toFixed(2)} m</div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Cek Teorema Varignon</div>
            <div className="readout-value success">
              Galat {res.varignonCheckDiff.toExponential(1)}
            </div>
          </div>
        </div>

        <div className="callout info">
          <strong>Bukti Teorema Varignon:</strong> Jumlah momen komponen terhadap titik O({pivotX} m) adalah{' '}
          <span className="mono">
            {f1}×({(x1 - pivotX).toFixed(1)}) + {f2}×({(x2 - pivotX).toFixed(1)}) + ({coupleM}) ={' '}
            {res.totalMomentPivotCW.toFixed(2)} kNm
          </span>
          , yang identik dengan momen gaya resultan{' '}
          <span className="mono">
            R × (x̄ − x0) = {res.resultant.toFixed(1)} × ({(xRes - pivotX).toFixed(2)}) ={' '}
            {(res.resultant * (xRes - pivotX)).toFixed(2)} kNm
          </span>
          !
        </div>
      </div>
    </div>
  );
};
