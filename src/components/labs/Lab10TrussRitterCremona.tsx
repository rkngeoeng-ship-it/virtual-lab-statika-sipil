import React, { useMemo, useState } from 'react';
import { buildTrussPreset, solveTruss } from '../../engine/trussSolver';

export const Lab10TrussRitterCremona: React.FC = () => {
  const [panelCut, setPanelCut] = useState<'panel-2' | 'panel-3'>('panel-2');
  const [centerLoad, setCenterLoad] = useState(50);
  const [sideLoad, setSideLoad] = useState(20);

  const a = 4;
  const h = 3;
  const cfg = useMemo(() => buildTrussPreset('pratt-4', a, h, centerLoad, sideLoad), [centerLoad, sideLoad]);
  const res = useMemo(() => solveTruss(cfg), [cfg]);

  const cutMembers = panelCut === 'panel-2' ? ['A1', 'D2', 'B2'] : ['A2', 'D3', 'B3'];
  const cutX = panelCut === 'panel-2' ? 6 : 10;
  const ritterResults = cutMembers.map((lbl) => res.members.find((m) => m.label === lbl)!);
  const nodeMap = new Map(cfg.nodes.map((n) => [n.id, n]));

  const RAv = res.reactions.B0?.ry ?? 0;
  const sinT = h / Math.hypot(a, h);

  // Cremona force polygon at Joint A (RAv up -> D1 down-left -> B1 right closes back to origin!)
  const d1 = res.members.find((m) => m.label === 'D1')!;
  const b1 = res.members.find((m) => m.label === 'B1')!;
  const cremScale = 1.6;

  const W = 740;
  const H = 250;
  const padX = 56;
  const scaleX = (W - 2 * padX) / 16;
  const scaleY = 44;
  const baseY = 190;
  const toSvg = (x: number, y: number) => ({ sx: padX + x * scaleX, sy: baseY - y * scaleY });

  return (
    <div className="lab-grid">
      <div className="controls-box">
        <strong style={{ fontSize: '0.88rem', display: 'block', marginBottom: 10 }}>
          Potongan Ritter &amp; Beban Pratt
        </strong>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 12 }}>
          <button
            className={`btn btn-sm ${panelCut === 'panel-2' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setPanelCut('panel-2')}
          >
            Potongan I–I (A1, D2, B2)
          </button>
          <button
            className={`btn btn-sm ${panelCut === 'panel-3' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setPanelCut('panel-3')}
          >
            Potongan II–II (A2, D3, B3)
          </button>
        </div>

        <div className="control-group">
          <div className="control-label"><span>Beban Buhul Tengah (C)</span><span className="control-val">{centerLoad} kN</span></div>
          <input type="range" min={10} max={100} step={5} value={centerLoad} onChange={(e) => setCenterLoad(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Beban Buhul Samping (B &amp; D)</span><span className="control-val">{sideLoad} kN</span></div>
          <input type="range" min={0} max={60} step={5} value={sideLoad} onChange={(e) => setSideLoad(Number(e.target.value))} />
        </div>

        <div style={{ marginTop: 12, padding: 10, background: '#fff', border: '1px solid var(--border-subtle)', borderRadius: 8, fontSize: '0.78rem' }}>
          <strong>Persamaan Momen Ritter ({panelCut === 'panel-2' ? 'Potongan I–I' : 'Potongan II–II'}):</strong>
          <div className="mono" style={{ marginTop: 6, display: 'grid', gap: 5 }}>
            {panelCut === 'panel-2' ? (
              <>
                <div>• ΣMC = 0 ⇒ RAv(8) − PB(4) + A1(3) = 0 ⇒ <strong>A1 = {ritterResults[0].force.toFixed(2)} kN</strong></div>
                <div>• ΣMF = 0 ⇒ RAv(4) − B2(3) = 0 ⇒ <strong>B2 = +{ritterResults[2].force.toFixed(2)} kN</strong></div>
                <div>• ΣFy = 0 ⇒ RAv − PB − D2·({sinT.toFixed(2)}) = 0 ⇒ <strong>D2 = +{ritterResults[1].force.toFixed(2)} kN</strong></div>
              </>
            ) : (
              <>
                <div>• ΣMC = 0 (kanan) ⇒ <strong>A2 = {ritterResults[0].force.toFixed(2)} kN</strong></div>
                <div>• ΣMH = 0 (kanan) ⇒ <strong>B3 = +{ritterResults[2].force.toFixed(2)} kN</strong></div>
                <div>• ΣFy = 0 (kanan) ⇒ <strong>D3 = +{ritterResults[1].force.toFixed(2)} kN</strong></div>
              </>
            )}
          </div>
        </div>
      </div>

      <div>
        {/* Ritter Section SVG */}
        <div className="eng-viewport" style={{ marginBottom: 12 }}>
          <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 4 }}>
            1. Visualisasi Potongan Ritter (Memotong 3 Batang Tidak Konkuren)
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} className="eng-svg">
            {res.members.map((m) => {
              const n1 = nodeMap.get(m.start)!;
              const n2 = nodeMap.get(m.end)!;
              const p1 = toSvg(n1.x, n1.y);
              const p2 = toSvg(n2.x, n2.y);
              const isCut = cutMembers.includes(m.label);
              const col = isCut ? (m.force >= 0 ? '#0284c7' : '#dc2626') : '#94a3b8';
              return (
                <g key={m.id}>
                  <line x1={p1.sx} y1={p1.sy} x2={p2.sx} y2={p2.sy} stroke={col} strokeWidth={isCut ? 4.5 : 2} />
                  {isCut && (
                    <text
                      x={(p1.sx + p2.sx) / 2}
                      y={(p1.sy + p2.sy) / 2 - 8}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="800"
                      fill={col}
                      fontFamily="JetBrains Mono"
                    >
                      {m.label} ({m.force > 0 ? `+${m.force.toFixed(1)}` : m.force.toFixed(1)})
                    </text>
                  )}
                </g>
              );
            })}

            {/* Ritter Section Cut Line */}
            <line
              x1={toSvg(cutX, -0.6).sx}
              y1={20}
              x2={toSvg(cutX, -0.6).sx}
              y2={H - 25}
              stroke="#d97706"
              strokeWidth="2.8"
              strokeDasharray="8 5"
            />
            <rect x={toSvg(cutX, 0).sx - 44} y={14} width={88} height={20} rx="4" fill="#d97706" />
            <text x={toSvg(cutX, 0).sx} y={28} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#fff">
              Potongan Ritter
            </text>

            {/* Nodes */}
            {cfg.nodes.map((n) => {
              const p = toSvg(n.x, n.y);
              const isRitterCenter = (panelCut === 'panel-2' && (n.label === 'C' || n.label === 'F')) || (panelCut === 'panel-3' && (n.label === 'C' || n.label === 'H'));
              return (
                <g key={n.id}>
                  <circle cx={p.sx} cy={p.sy} r={isRitterCenter ? 7.5 : 4.5} fill={isRitterCenter ? '#fef3c7' : '#fff'} stroke={isRitterCenter ? '#d97706' : '#1e293b'} strokeWidth="2" />
                  <text x={p.sx} y={p.sy - 10} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#10203a">
                    {n.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Cremona Polygon for Joint A */}
        <div className="eng-viewport">
          <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 4 }}>
            2. Verifikasi Grafis — Poligon Gaya Cremona (Buhul Tumpuan A)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, alignItems: 'center' }}>
            <svg viewBox="0 0 320 180" className="eng-svg">
              <defs>
                <marker id="crArr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="context-stroke" />
                </marker>
              </defs>
              {/* Start O(60, 150) -> go up RAv -> go down-right along D1 -> go left along B1 back to O */}
              {(() => {
                const ox = 80;
                const oy = 152;
                const hPx = Math.min(115, RAv * cremScale);
                const wPx = hPx * (a / h);
                return (
                  <g>
                    <line x1={ox} y1={oy} x2={ox} y2={oy - hPx} stroke="#0f766e" strokeWidth="2.8" markerEnd="url(#crArr)" />
                    <text x={ox - 10} y={oy - hPx / 2} textAnchor="end" fontSize="10.5" fontWeight="700" fill="#0f766e" fontFamily="JetBrains Mono">
                      RAv={RAv.toFixed(1)}
                    </text>

                    <line x1={ox} y1={oy - hPx} x2={ox + wPx} y2={oy} stroke="#dc2626" strokeWidth="2.8" markerEnd="url(#crArr)" />
                    <text x={ox + wPx / 2 + 12} y={oy - hPx / 2 - 4} fontSize="10.5" fontWeight="700" fill="#dc2626" fontFamily="JetBrains Mono">
                      D1={d1.force.toFixed(1)}
                    </text>

                    <line x1={ox + wPx} y1={oy} x2={ox} y2={oy} stroke="#0284c7" strokeWidth="2.8" markerEnd="url(#crArr)" />
                    <text x={ox + wPx / 2} y={oy + 16} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0284c7" fontFamily="JetBrains Mono">
                      B1=+{b1.force.toFixed(1)}
                    </text>
                  </g>
                );
              })()}
            </svg>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
              Poligon gaya Cremona di Buhul A membentuk segitiga tertutup sempurna antara reaksi vertikal{' '}
              <strong style={{ color: '#0f766e' }}>RAv</strong>, gaya tekan diagonal{' '}
              <strong style={{ color: '#dc2626' }}>D1</strong>, dan gaya tarik batang bawah{' '}
              <strong style={{ color: '#0284c7' }}>B1</strong>. Panjang tiap sisi berbanding lurus dengan gaya aksial hasil Ritter &amp; Titik Buhul!
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
