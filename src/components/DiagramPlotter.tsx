import React, { useState } from 'react';
import type { SignConvention } from '../engine/types';

export interface PlotPoint {
  x: number;
  y: number;
}

interface DiagramPlotterProps {
  title: string;
  unit: string;
  length: number;
  points: PlotPoint[];
  color?: string;
  fillColor?: string;
  /** If true (e.g. BMD under Indonesia convention), positive values are plotted DOWNWARD */
  positiveDown?: boolean;
  /** Optional vertical cursor line (e.g. Section Slicer x or Moving Load x) */
  markerX?: number;
  height?: number;
  conventionHint?: string;
}

export const DiagramPlotter: React.FC<DiagramPlotterProps> = ({
  title,
  unit,
  length,
  points,
  color = '#1d4ed8',
  fillColor = 'rgba(29, 78, 216, 0.14)',
  positiveDown = false,
  markerX,
  height = 175,
  conventionHint,
}) => {
  const [hoverX, setHoverX] = useState<number | null>(null);

  const W = 760;
  const H = height;
  const padL = 56;
  const padR = 28;
  const padT = 26;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxAbs = Math.max(
    1e-3,
    ...points.map((p) => Math.abs(p.y))
  );

  const xToSvg = (x: number) => padL + (x / Math.max(1e-6, length)) * plotW;
  const yZero = padT + plotH / 2;
  const yScale = (plotH / 2 - 10) / maxAbs;
  const yToSvg = (val: number) =>
    positiveDown ? yZero + val * yScale : yZero - val * yScale;

  const linePath =
    points.length > 0
      ? points
          .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xToSvg(p.x).toFixed(2)} ${yToSvg(p.y).toFixed(2)}`)
          .join(' ')
      : '';

  const areaPath =
    points.length > 0
      ? `M ${xToSvg(points[0].x).toFixed(2)} ${yZero.toFixed(2)} ` +
        points
          .map((p) => `L ${xToSvg(p.x).toFixed(2)} ${yToSvg(p.y).toFixed(2)}`)
          .join(' ') +
        ` L ${xToSvg(points[points.length - 1].x).toFixed(2)} ${yZero.toFixed(2)} Z`
      : '';

  // Find extrema for crisp annotation
  let maxPt = points[0] ?? { x: 0, y: 0 };
  let minPt = points[0] ?? { x: 0, y: 0 };
  for (const pt of points) {
    if (pt.y > maxPt.y) maxPt = pt;
    if (pt.y < minPt.y) minPt = pt;
  }

  const activeX = hoverX ?? markerX ?? null;
  let activeVal: number | null = null;
  if (activeX !== null && points.length > 0) {
    let best = points[0];
    let bestD = Math.abs(best.x - activeX);
    for (const pt of points) {
      const d = Math.abs(pt.x - activeX);
      if (d <= bestD + 1e-6) {
        best = pt;
        bestD = d;
      }
    }
    activeVal = best.y;
  }

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    const clamped = Math.max(padL, Math.min(W - padR, relX));
    const domainX = ((clamped - padL) / plotW) * length;
    setHoverX(domainX);
  };

  return (
    <div className="eng-viewport" style={{ marginBottom: 12 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 4,
          gap: 8,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <strong style={{ fontSize: '0.84rem', color: 'var(--ink-primary)' }}>{title}</strong>
          {conventionHint && (
            <span style={{ fontSize: '0.71rem', color: 'var(--ink-muted)' }}>{conventionHint}</span>
          )}
        </div>
        <div className="mono" style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)' }}>
          {activeX !== null && activeVal !== null ? (
            <span>
              x = {activeX.toFixed(2)} m → <strong style={{ color }}>{activeVal.toFixed(2)} {unit}</strong>
            </span>
          ) : (
            <span>
              Maks: {maxPt.y.toFixed(2)} | Min: {minPt.y.toFixed(2)} {unit}
            </span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="eng-svg"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverX(null)}
      >
        {/* Subtle vertical engineering grid */}
        {Array.from({ length: 5 }, (_, i) => {
          const xVal = (length * i) / 4;
          const sx = xToSvg(xVal);
          return (
            <g key={i}>
              <line
                x1={sx}
                y1={padT}
                x2={sx}
                y2={H - padB}
                stroke="#e8edf5"
                strokeWidth="1"
              />
              <text
                x={sx}
                y={H - 8}
                textAnchor="middle"
                fontSize="10"
                fill="#64748b"
                fontFamily="JetBrains Mono, monospace"
              >
                {xVal.toFixed(1)}m
              </text>
            </g>
          );
        })}

        {/* Zero baseline */}
        <line
          x1={padL}
          y1={yZero}
          x2={W - padR}
          y2={yZero}
          stroke="#475569"
          strokeWidth="1.5"
        />

        {/* + / - Axis indicators */}
        <text x={padL - 8} y={padT + 10} textAnchor="end" fontSize="10" fill="#64748b" fontFamily="JetBrains Mono">
          {positiveDown ? '−' : '+'}
        </text>
        <text x={padL - 8} y={H - padB - 4} textAnchor="end" fontSize="10" fill="#64748b" fontFamily="JetBrains Mono">
          {positiveDown ? '+' : '−'}
        </text>
        <text x={padL - 8} y={yZero + 4} textAnchor="end" fontSize="10" fill="#475569" fontFamily="JetBrains Mono">
          0
        </text>

        {/* Shaded area & curve */}
        {areaPath && <path d={areaPath} fill={fillColor} />}
        {linePath && <path d={linePath} fill="none" stroke={color} strokeWidth="2.3" />}

        {/* Extrema markers */}
        {Math.abs(maxPt.y) > 1e-3 && (
          <g>
            <circle cx={xToSvg(maxPt.x)} cy={yToSvg(maxPt.y)} r="3.8" fill={color} />
            <text
              x={Math.min(W - padR - 36, Math.max(padL + 36, xToSvg(maxPt.x)))}
              y={positiveDown ? Math.min(H - padB - 2, yToSvg(maxPt.y) + 14) : Math.max(padT + 10, yToSvg(maxPt.y) - 8)}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="700"
              fill={color}
              fontFamily="JetBrains Mono, monospace"
            >
              +{maxPt.y.toFixed(2)} {unit}
            </text>
          </g>
        )}

        {minPt.y < -1e-3 && (
          <g>
            <circle cx={xToSvg(minPt.x)} cy={yToSvg(minPt.y)} r="3.8" fill="#dc2626" />
            <text
              x={Math.min(W - padR - 36, Math.max(padL + 36, xToSvg(minPt.x)))}
              y={positiveDown ? Math.max(padT + 10, yToSvg(minPt.y) - 8) : Math.min(H - padB - 2, yToSvg(minPt.y) + 14)}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="700"
              fill="#dc2626"
              fontFamily="JetBrains Mono, monospace"
            >
              {minPt.y.toFixed(2)} {unit}
            </text>
          </g>
        )}

        {/* Active crosshair / section marker */}
        {activeX !== null && activeVal !== null && (
          <g>
            <line
              x1={xToSvg(activeX)}
              y1={padT}
              x2={xToSvg(activeX)}
              y2={H - padB}
              stroke="#0f766e"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            <circle
              cx={xToSvg(activeX)}
              cy={yToSvg(activeVal)}
              r="4.5"
              fill="#0f766e"
              stroke="#ffffff"
              strokeWidth="1.5"
            />
          </g>
        )}
      </svg>
    </div>
  );
};

export function isBmdPositiveDown(convention: SignConvention): boolean {
  return convention === 'indonesia';
}
