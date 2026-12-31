import React, { useMemo, useState } from 'react';
import { buildTrussPreset, solveTruss } from '../../engine/trussSolver';

export const Lab09TrussJoints: React.FC = () => {
  const [preset, setPreset] = useState<'pratt-4' | 'howe-4' | 'warren-4'>('pratt-4');
  const [panelW, setPanelW] = useState(4);
  const [height, setHeight] = useState(3);
  const [centerLoad, setCenterLoad] = useState(40);
  const [sideLoad, setSideLoad] = useState(20);
  const [stepIndex, setStepIndex] = useState<number>(99); // 99 = show all

  const cfg = useMemo(
    () => buildTrussPreset(preset, panelW, height, centerLoad, sideLoad),
    [preset, panelW, height, centerLoad, sideLoad]
  );
  const res = useMemo(() => solveTruss(cfg), [cfg]);

  const maxForce = Math.max(1, ...res.members.map((m) => Math.abs(m.force)));
  const revealedIds = useMemo(() => {
    if (stepIndex >= res.jointOrder.length) return new Set(res.members.map((m) => m.id));
    const s = new Set<string>();
    for (let i = 0; i <= stepIndex; i++) {
      res.jointOrder[i]?.solvedMembers.forEach((id) => s.add(id));
    }
    return s;
  }, [stepIndex, res]);

  const activeJointId = stepIndex < res.jointOrder.length ? res.jointOrder[stepIndex]?.nodeId : null;

  const W = 760;
  const H = 290;
  const padX = 64;
  const span = 4 * panelW;
  const scaleX = (W - 2 * padX) / span;
  const scaleY = Math.min(scaleX, 150 / height);
  const baseY = 220;
  const toSvg = (x: number, y: number) => ({
    sx: padX + x * scaleX,
    sy: baseY - y * scaleY,
  });

  const nodeMap = new Map(cfg.nodes.map((n) => [n.id, n]));

  return (
    <div className="lab-grid">
      <div className="controls-box">
        <strong style={{ fontSize: '0.88rem', display: 'block', marginBottom: 10 }}>
          Tipe Jembatan Rangka &amp; Pembebanan
        </strong>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 12 }}>
          {(['pratt-4', 'howe-4', 'warren-4'] as const).map((p) => (
            <button
              key={p}
              className={`btn btn-sm ${preset === p ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => { setPreset(p); setStepIndex(99); }}
            >
              {p === 'pratt-4' ? 'Pratt' : p === 'howe-4' ? 'Howe' : 'Warren'}
            </button>
          ))}
        </div>

        <div className="control-group">
          <div className="control-label"><span>Lebar Panel (a)</span><span className="control-val">{panelW} m</span></div>
          <input type="range" min={3} max={6} step={0.5} value={panelW} onChange={(e) => setPanelW(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Tinggi Rangka (h)</span><span className="control-val">{height} m</span></div>
          <input type="range" min={2} max={5} step={0.5} value={height} onChange={(e) => setHeight(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Beban Tengah (Buhul C)</span><span className="control-val">{centerLoad} kN</span></div>
          <input type="range" min={0} max={100} step={5} value={centerLoad} onChange={(e) => setCenterLoad(Number(e.target.value))} />
        </div>
        <div className="control-group">
          <div className="control-label"><span>Beban Samping (Buhul B &amp; D)</span><span className="control-val">{sideLoad} kN</span></div>
          <input type="range" min={0} max={60} step={5} value={sideLoad} onChange={(e) => setSideLoad(Number(e.target.value))} />
        </div>

        <div style={{ marginTop: 14, padding: 10, background: '#fff', border: '1px solid var(--border-subtle)', borderRadius: 8 }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: 6 }}>
            Mode Langkah-per-Langkah (Titik Buhul)
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setStepIndex((i) => Math.max(0, Math.min(i, res.jointOrder.length) - 1))}
            >
              ← Mundur
            </button>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => setStepIndex((i) => (i >= res.jointOrder.length ? 0 : i + 1))}
            >
              {stepIndex >= res.jointOrder.length ? 'Mulai dari Buhul 1' : 'Buhul Berikutnya →'}
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => setStepIndex(99)}>
              Semua
            </button>
          </div>
          {activeJointId && (
            <div style={{ fontSize: '0.76rem', color: '#1d4ed8', marginTop: 8 }}>
              Langkah {stepIndex + 1}/{res.jointOrder.length}: Menyelesaikan <strong>Buhul {res.jointOrder[stepIndex].label}</strong> (≤ 2 batang anu).
            </div>
          )}
        </div>
      </div>

      <div>
        <div className="eng-viewport">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, flexWrap: 'wrap', gap: 8 }}>
            <strong style={{ fontSize: '0.84rem' }}>{cfg.name} — Determinasi: m({res.determinacy.m}) + r({res.determinacy.r}) = 2j({2 * res.determinacy.j})</strong>
            <div style={{ display: 'flex', gap: 8, fontSize: '0.74rem' }}>
              <span className="tag tag-tension">Biru: Tarik (+)</span>
              <span className="tag tag-compression">Merah: Tekan (−)</span>
              <span className="tag tag-zero">Putus-putus: Batang Nol (0)</span>
            </div>
          </div>

          <svg viewBox={`0 0 ${W} ${H}`} className="eng-svg">
            <defs>
              <marker id="trRed" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
              </marker>
              <marker id="trTeal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#0f766e" />
              </marker>
            </defs>

            {/* Members */}
            {res.members.map((m) => {
              const n1 = nodeMap.get(m.start)!;
              const n2 = nodeMap.get(m.end)!;
              const p1 = toSvg(n1.x, n1.y);
              const p2 = toSvg(n2.x, n2.y);
              const revealed = revealedIds.has(m.id);
              const stroke = !revealed
                ? '#cbd5e1'
                : m.state === 'tarik'
                ? '#0284c7'
                : m.state === 'tekan'
                ? '#dc2626'
                : '#94a3b8';
              const strokeW = !revealed ? 2.5 : m.state === 'nol' ? 2 : 2.5 + (Math.abs(m.force) / maxForce) * 5.5;
              const mx = (p1.sx + p2.sx) / 2;
              const my = (p1.sy + p2.sy) / 2;

              return (
                <g key={m.id}>
                  <line
                    x1={p1.sx}
                    y1={p1.sy}
                    x2={p2.sx}
                    y2={p2.sy}
                    stroke={stroke}
                    strokeWidth={strokeW}
                    strokeDasharray={revealed && m.state === 'nol' ? '5 4' : undefined}
                    strokeLinecap="round"
                  />
                  {revealed && (
                    <g>
                      <rect x={mx - 26} y={my - 9} width={52} height={17} rx="4" fill="rgba(255,255,255,0.92)" stroke={stroke} strokeWidth="1" />
                      <text x={mx} y={my + 3} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={stroke} fontFamily="JetBrains Mono">
                        {m.force > 0 ? `+${m.force.toFixed(1)}` : m.force.toFixed(1)}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Loads */}
            {cfg.loads.map((ld) => {
              if (Math.abs(ld.fy) < 0.1) return null;
              const nd = nodeMap.get(ld.nodeId)!;
              const pt = toSvg(nd.x, nd.y);
              return (
                <g key={ld.nodeId}>
                  <line x1={pt.sx} y1={pt.sy + 10} x2={pt.sx} y2={pt.sy + 48} stroke="#dc2626" strokeWidth="2.4" markerEnd="url(#trRed)" />
                  <text x={pt.sx} y={pt.sy + 62} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#dc2626" fontFamily="JetBrains Mono">
                    {Math.abs(ld.fy)}kN
                  </text>
                </g>
              );
            })}

            {/* Supports & Reactions */}
            {cfg.nodes.map((n) => {
              const pt = toSvg(n.x, n.y);
              const react = res.reactions[n.id];
              const isAct = activeJointId === n.id;
              return (
                <g key={n.id}>
                  {n.support === 'pin' && (
                    <polygon points={`${pt.sx},${pt.sy + 5} ${pt.sx - 11},${pt.sy + 22} ${pt.sx + 11},${pt.sy + 22}`} fill="#e2e8f0" stroke="#1e293b" strokeWidth="1.8" />
                  )}
                  {n.support === 'roller-y' && (
                    <>
                      <polygon points={`${pt.sx},${pt.sy + 5} ${pt.sx - 10},${pt.sy + 19} ${pt.sx + 10},${pt.sy + 19}`} fill="#e2e8f0" stroke="#1e293b" strokeWidth="1.8" />
                      <circle cx={pt.sx - 5} cy={pt.sy + 23} r="3" fill="#fff" stroke="#1e293b" strokeWidth="1.5" />
                      <circle cx={pt.sx + 5} cy={pt.sy + 23} r="3" fill="#fff" stroke="#1e293b" strokeWidth="1.5" />
                    </>
                  )}
                  {react && (
                    <text x={pt.sx} y={pt.sy + 42} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f766e" fontFamily="JetBrains Mono">
                      R={react.ry.toFixed(1)}kN
                    </text>
                  )}
                  <circle
                    cx={pt.sx}
                    cy={pt.sy}
                    r={isAct ? 9 : 6}
                    fill={isAct ? '#fef3c7' : '#ffffff'}
                    stroke={isAct ? '#d97706' : '#10203a'}
                    strokeWidth={isAct ? 3 : 2}
                  />
                  <text x={pt.sx} y={pt.sy - 11} textAnchor="middle" fontSize="10.5" fontWeight="800" fill="#10203a">
                    {n.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="readout-grid">
          <div className="readout-tile">
            <div className="readout-label">Batang Tarik Kritis (+)</div>
            <div className="readout-value tension">
              {res.maxTension ? `${res.maxTension.label}: +${res.maxTension.force.toFixed(1)} kN` : '-'}
            </div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Batang Tekan Kritis (−)</div>
            <div className="readout-value compression">
              {res.maxCompression ? `${res.maxCompression.label}: ${res.maxCompression.force.toFixed(1)} kN` : '-'}
            </div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Jumlah Batang Nol</div>
            <div className="readout-value">
              {res.members.filter((m) => m.state === 'nol').length} batang
            </div>
          </div>
        </div>

        <div style={{ marginTop: 12, maxHeight: 220, overflowY: 'auto', border: '1px solid var(--border-subtle)', borderRadius: 8 }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Batang</th>
                <th>Buhul</th>
                <th>Panjang (m)</th>
                <th>Gaya Aksial (kN)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {res.members.map((m) => (
                <tr key={m.id}>
                  <td className="mono" style={{ fontWeight: 700 }}>{m.label}</td>
                  <td className="mono">{nodeMap.get(m.start)?.label}–{nodeMap.get(m.end)?.label}</td>
                  <td className="mono">{m.length.toFixed(2)}</td>
                  <td className="mono">{m.force > 0 ? `+${m.force.toFixed(2)}` : m.force.toFixed(2)}</td>
                  <td>
                    <span className={`tag ${m.state === 'tarik' ? 'tag-tension' : m.state === 'tekan' ? 'tag-compression' : 'tag-zero'}`}>
                      {m.state === 'tarik' ? 'TARIK (+)' : m.state === 'tekan' ? 'TEKAN (−)' : 'NOL (0)'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
