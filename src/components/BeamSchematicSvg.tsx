import React from 'react';
import type { BeamConfig, BeamResult } from '../engine/types';

interface BeamSchematicSvgProps {
  config: BeamConfig;
  result?: BeamResult;
  cutX?: number;
  showEquivalentQ?: boolean;
  highlightHinge?: boolean;
}

export const BeamSchematicSvg: React.FC<BeamSchematicSvgProps> = ({
  config,
  result,
  cutX,
  showEquivalentQ = false,
  highlightHinge = false,
}) => {
  const W = 760;
  const H = 235;
  const padL = 58;
  const padR = 44;
  const beamY = 128;
  const plotW = W - padL - padR;
  const L = Math.max(1e-6, config.length);
  const xToSvg = (x: number) => padL + (x / L) * plotW;

  const maxQ = Math.max(
    1,
    ...config.distributedLoads.flatMap((d) => [Math.abs(d.q1), Math.abs(d.q2)])
  );

  const renderPin = (x: number, label: string) => {
    const sx = xToSvg(x);
    return (
      <g key={`pin-${label}`}>
        <polygon points={`${sx},${beamY + 5} ${sx - 12},${beamY + 25} ${sx + 12},${beamY + 25}`} fill="#e2e8f0" stroke="#1e293b" strokeWidth="2" />
        <line x1={sx - 16} y1={beamY + 25} x2={sx + 16} y2={beamY + 25} stroke="#1e293b" strokeWidth="2" />
        <circle cx={sx} cy={beamY + 5} r="3.5" fill="#ffffff" stroke="#1e293b" strokeWidth="1.8" />
        <text x={sx} y={beamY + 41} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#10203a">
          {label}
        </text>
      </g>
    );
  };

  const renderRoller = (x: number, label: string) => {
    const sx = xToSvg(x);
    return (
      <g key={`rol-${label}`}>
        <polygon points={`${sx},${beamY + 5} ${sx - 11},${beamY + 20} ${sx + 11},${beamY + 20}`} fill="#e2e8f0" stroke="#1e293b" strokeWidth="2" />
        <circle cx={sx - 6} cy={beamY + 24} r="3.5" fill="#ffffff" stroke="#1e293b" strokeWidth="1.6" />
        <circle cx={sx + 6} cy={beamY + 24} r="3.5" fill="#ffffff" stroke="#1e293b" strokeWidth="1.6" />
        <line x1={sx - 15} y1={beamY + 29} x2={sx + 15} y2={beamY + 29} stroke="#1e293b" strokeWidth="2" />
        <text x={sx} y={beamY + 44} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#10203a">
          {label}
        </text>
      </g>
    );
  };

  const renderFixed = (x: number, label: string) => {
    const sx = xToSvg(x);
    return (
      <g key={`fix-${label}`}>
        <rect x={sx - 12} y={beamY - 34} width={12} height={68} fill="#cbd5e1" stroke="#1e293b" strokeWidth="2" />
        {Array.from({ length: 7 }, (_, i) => (
          <line key={i} x1={sx - 12} y1={beamY - 30 + i * 10} x2={sx - 20} y2={beamY - 22 + i * 10} stroke="#475569" strokeWidth="1.5" />
        ))}
        <text x={sx - 8} y={beamY + 48} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#10203a">
          {label}
        </text>
      </g>
    );
  };

  return (
    <div className="eng-viewport" style={{ marginBottom: 12 }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="eng-svg">
        <defs>
          <marker id="arrowRed" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
          </marker>
          <marker id="arrowTeal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#0f766e" />
          </marker>
          <marker id="arrowOrange" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#d97706" />
          </marker>
        </defs>

        {/* Subtle reference ticks */}
        {Array.from({ length: 5 }, (_, i) => {
          const xv = (L * i) / 4;
          const sx = xToSvg(xv);
          return (
            <g key={i}>
              <line x1={sx} y1={20} x2={sx} y2={H - 22} stroke="#f1f5f9" strokeWidth="1" />
              <text x={sx} y={H - 6} textAnchor="middle" fontSize="10" fill="#64748b" fontFamily="JetBrains Mono">
                {xv.toFixed(1)} m
              </text>
            </g>
          );
        })}

        {/* Distributed Loads */}
        {config.distributedLoads.map((dl) => {
          const sx1 = xToSvg(dl.x1);
          const sx2 = xToSvg(dl.x2);
          const h1 = (dl.q1 / maxQ) * 52;
          const h2 = (dl.q2 / maxQ) * 52;
          const len = dl.x2 - dl.x1;
          const Q = 0.5 * (dl.q1 + dl.q2) * len;
          const xBar =
            Math.abs(dl.q1 + dl.q2) > 1e-6
              ? dl.x1 + (len / 3) * ((dl.q1 + 2 * dl.q2) / (dl.q1 + dl.q2))
              : dl.x1 + len / 2;

          return (
            <g key={dl.id}>
              <polygon
                points={`${sx1},${beamY - 6} ${sx1},${beamY - 6 - h1} ${sx2},${beamY - 6 - h2} ${sx2},${beamY - 6}`}
                fill="rgba(220, 38, 38, 0.12)"
                stroke="#dc2626"
                strokeWidth="1.6"
              />
              {Array.from({ length: 7 }, (_, i) => {
                const t = i / 6;
                const ax = sx1 + t * (sx2 - sx1);
                const ah = h1 + t * (h2 - h1);
                if (ah < 6) return null;
                return (
                  <line
                    key={i}
                    x1={ax}
                    y1={beamY - 6 - ah}
                    x2={ax}
                    y2={beamY - 8}
                    stroke="#dc2626"
                    strokeWidth="1.2"
                    markerEnd="url(#arrowRed)"
                  />
                );
              })}
              <text x={(sx1 + sx2) / 2} y={beamY - 14 - Math.max(h1, h2)} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#dc2626" fontFamily="JetBrains Mono">
                {dl.q1 === dl.q2 ? `q = ${dl.q1} kN/m` : `q = ${dl.q1}→${dl.q2} kN/m`}
              </text>

              {showEquivalentQ && Q > 0 && (
                <g>
                  <line
                    x1={xToSvg(xBar)}
                    y1={beamY - 82}
                    x2={xToSvg(xBar)}
                    y2={beamY - 10}
                    stroke="#d97706"
                    strokeWidth="2.5"
                    strokeDasharray="4 2"
                    markerEnd="url(#arrowOrange)"
                  />
                  <rect x={xToSvg(xBar) - 56} y={beamY - 104} width={112} height={20} rx="4" fill="#fef3c7" stroke="#f59e0b" />
                  <text x={xToSvg(xBar)} y={beamY - 90} textAnchor="middle" fontSize="10" fontWeight="700" fill="#92400e" fontFamily="JetBrains Mono">
                    Q={Q.toFixed(1)}kN @{xBar.toFixed(2)}m
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Point Loads */}
        {config.pointLoads.map((pl) => {
          const sx = xToSvg(pl.x);
          const rad = (pl.angleDeg * Math.PI) / 180;
          const vecLen = 58;
          // Tail position so arrow points into (sx, beamY - 6)
          const tailX = sx - Math.cos(rad) * vecLen;
          const tailY = beamY - 6 - Math.sin(rad) * vecLen;
          return (
            <g key={pl.id}>
              <line
                x1={tailX}
                y1={tailY}
                x2={sx}
                y2={beamY - 8}
                stroke="#dc2626"
                strokeWidth="2.6"
                markerEnd="url(#arrowRed)"
              />
              <text
                x={tailX}
                y={tailY - 6}
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill="#dc2626"
                fontFamily="JetBrains Mono"
              >
                P={pl.magnitude}kN{pl.angleDeg !== 90 ? ` (${pl.angleDeg}°)` : ''}
              </text>
            </g>
          );
        })}

        {/* External Moments */}
        {config.moments.map((m) => {
          if (Math.abs(m.magnitudeCW) < 1e-4) return null;
          const sx = xToSvg(m.x);
          const cw = m.magnitudeCW > 0;
          return (
            <g key={m.id}>
              <path
                d={
                  cw
                    ? `M ${sx - 18} ${beamY - 18} A 22 22 0 1 1 ${sx + 18} ${beamY - 18}`
                    : `M ${sx + 18} ${beamY - 18} A 22 22 0 1 0 ${sx - 18} ${beamY - 18}`
                }
                fill="none"
                stroke="#b45309"
                strokeWidth="2.3"
                markerEnd="url(#arrowOrange)"
              />
              <text x={sx} y={beamY - 46} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#b45309" fontFamily="JetBrains Mono">
                M={m.magnitudeCW > 0 ? `+${m.magnitudeCW}` : m.magnitudeCW} kNm
              </text>
            </g>
          );
        })}

        {/* Beam Body */}
        <rect x={xToSvg(0)} y={beamY - 5} width={plotW} height={10} rx="2" fill="#1e3a5f" />

        {/* Internal Hinge (Gerber) */}
        {config.type === 'gerber' && config.hingeX !== undefined && (
          <g>
            <circle
              cx={xToSvg(config.hingeX)}
              cy={beamY}
              r={highlightHinge ? 8 : 6.5}
              fill="#fef3c7"
              stroke="#d97706"
              strokeWidth="2.5"
            />
            <text
              x={xToSvg(config.hingeX)}
              y={beamY + 24}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#b45309"
              fontFamily="JetBrains Mono"
            >
              Sendi S ({config.hingeX}m)
            </text>
          </g>
        )}

        {/* Supports */}
        {config.type === 'cantilever' ? (
          renderFixed(config.supportA, 'A (Jepit)')
        ) : (
          <>
            {renderPin(config.supportA, 'A')}
            {renderRoller(config.supportB, 'B')}
            {config.type === 'gerber' && config.supportC !== undefined && renderRoller(config.supportC, 'C')}
          </>
        )}

        {/* Reaction Readout Vectors */}
        {result && result.valid && (
          <g>
            {/* RAv */}
            <line
              x1={xToSvg(config.supportA)}
              y1={beamY + 78}
              x2={xToSvg(config.supportA)}
              y2={beamY + 46}
              stroke="#0f766e"
              strokeWidth="2.2"
              markerEnd="url(#arrowTeal)"
            />
            <text x={xToSvg(config.supportA) + 8} y={beamY + 74} fontSize="10.5" fontWeight="700" fill="#0f766e" fontFamily="JetBrains Mono">
              RAv={result.reactions.RAv.toFixed(1)}
            </text>

            {/* RAh if non-zero */}
            {Math.abs(result.reactions.RAh) > 0.05 && (
              <text x={xToSvg(config.supportA) + 8} y={beamY + 88} fontSize="10" fontWeight="700" fill="#0f766e" fontFamily="JetBrains Mono">
                RAh={result.reactions.RAh.toFixed(1)}
              </text>
            )}

            {/* MA for cantilever */}
            {config.type === 'cantilever' && result.reactions.MA_cw !== undefined && (
              <text x={xToSvg(config.supportA) + 8} y={beamY + 90} fontSize="10.5" fontWeight="700" fill="#0f766e" fontFamily="JetBrains Mono">
                MA={result.reactions.MA_cw.toFixed(1)} kNm
              </text>
            )}

            {/* RBv */}
            {config.type !== 'cantilever' && (
              <>
                <line
                  x1={xToSvg(config.supportB)}
                  y1={beamY + 78}
                  x2={xToSvg(config.supportB)}
                  y2={beamY + 46}
                  stroke="#0f766e"
                  strokeWidth="2.2"
                  markerEnd="url(#arrowTeal)"
                />
                <text x={xToSvg(config.supportB) - 8} y={beamY + 74} textAnchor="end" fontSize="10.5" fontWeight="700" fill="#0f766e" fontFamily="JetBrains Mono">
                  RBv={result.reactions.RBv.toFixed(1)}
                </text>
              </>
            )}

            {/* RCv for Gerber */}
            {config.type === 'gerber' && config.supportC !== undefined && result.reactions.RCv !== undefined && (
              <>
                <line
                  x1={xToSvg(config.supportC)}
                  y1={beamY + 78}
                  x2={xToSvg(config.supportC)}
                  y2={beamY + 46}
                  stroke="#0f766e"
                  strokeWidth="2.2"
                  markerEnd="url(#arrowTeal)"
                />
                <text x={xToSvg(config.supportC) - 8} y={beamY + 74} textAnchor="end" fontSize="10.5" fontWeight="700" fill="#0f766e" fontFamily="JetBrains Mono">
                  RCv={result.reactions.RCv.toFixed(1)}
                </text>
              </>
            )}
          </g>
        )}

        {/* Section Slicer vertical line */}
        {cutX !== undefined && (
          <g>
            <line
              x1={xToSvg(cutX)}
              y1={16}
              x2={xToSvg(cutX)}
              y2={H - 18}
              stroke="#1d4ed8"
              strokeWidth="2"
              strokeDasharray="6 4"
            />
            <rect x={xToSvg(cutX) - 34} y={14} width={68} height={20} rx="4" fill="#1d4ed8" />
            <text x={xToSvg(cutX)} y={28} textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#ffffff" fontFamily="JetBrains Mono">
              x={cutX.toFixed(2)}m
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};
