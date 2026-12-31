import React, { useMemo, useState } from 'react';
import { solveBeam } from '../../engine/beamSolver';
import type { BeamConfig, ShearNotation, SignConvention } from '../../engine/types';
import { BeamSchematicSvg } from '../BeamSchematicSvg';
import { DiagramPlotter, isBmdPositiveDown } from '../DiagramPlotter';

interface Lab07Props {
  convention: SignConvention;
  shearNotation: ShearNotation;
}

export const Lab07CantileverGerber: React.FC<Lab07Props> = ({ convention, shearNotation }) => {
  const [mode, setMode] = useState<'gerber' | 'cantilever'>('gerber');
  const [q, setQ] = useState(12);
  const [P, setP] = useState(20);
  const [hingeX, setHingeX] = useState(8); // between B=6 and C=14

  const config: BeamConfig = useMemo(() => {
    if (mode === 'cantilever') {
      return {
        type: 'cantilever',
        length: 6,
        supportA: 0,
        supportB: 0,
        pointLoads: [{ id: 'p1', x: 6, magnitude: P, angleDeg: 90 }],
        moments: [],
        distributedLoads: [{ id: 'd1', x1: 0, x2: 6, q1: q, q2: q }],
      };
    }
    return {
      type: 'gerber',
      length: 14,
      supportA: 0,
      supportB: 6,
      supportC: 14,
      hingeX,
      pointLoads: P > 0 ? [{ id: 'p1', x: 11, magnitude: P, angleDeg: 90 }] : [],
      moments: [],
      distributedLoads: [{ id: 'd1', x1: 0, x2: 14, q1: q, q2: q }],
    };
  }, [mode, q, P, hingeX]);

  const res = useMemo(() => solveBeam(config), [config]);
  const bmdDown = isBmdPositiveDown(convention);

  return (
    <div className="lab-grid">
      <div className="controls-box">
        <strong style={{ fontSize: '0.88rem', display: 'block', marginBottom: 10 }}>
          Tipe Struktur & Optimasi Sendi
        </strong>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 14 }}>
          <button
            className={`btn btn-sm ${mode === 'gerber' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setMode('gerber')}
          >
            Balok Gerber
          </button>
          <button
            className={`btn btn-sm ${mode === 'cantilever' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setMode('cantilever')}
          >
            Kantilever
          </button>
        </div>

        <div className="control-group">
          <div className="control-label"><span>Beban Merata q</span><span className="control-val">{q} kN/m</span></div>
          <input type="range" min={0} max={24} step={2} value={q} onChange={(e) => setQ(Number(e.target.value))} />
        </div>

        <div className="control-group">
          <div className="control-label">
            <span>{mode === 'gerber' ? 'Beban Titik di Balok Anak (x=11m)' : 'Beban Ujung Bebas P'}</span>
            <span className="control-val">{P} kN</span>
          </div>
          <input type="range" min={0} max={50} step={5} value={P} onChange={(e) => setP(Number(e.target.value))} />
        </div>

        {mode === 'gerber' && (
          <div className="control-group" style={{ background: '#fef3c7', padding: 10, borderRadius: 8 }}>
            <div className="control-label">
              <span style={{ color: '#92400e' }}>Posisi Sendi Dalam S (antara B=6m &amp; C=14m)</span>
              <span className="control-val" style={{ color: '#92400e' }}>{hingeX.toFixed(1)} m</span>
            </div>
            <input
              type="range"
              min={6.5}
              max={10.5}
              step={0.5}
              value={hingeX}
              onChange={(e) => setHingeX(Number(e.target.value))}
            />
            <div style={{ fontSize: '0.73rem', color: '#92400e', marginTop: 4 }}>
              Geser S untuk menyamakan nilai |M_positif| dan |M_negatif di atas B|!
            </div>
          </div>
        )}

        {mode === 'gerber' && res.valid && (
          <div style={{ marginTop: 12, padding: 10, background: '#fff', border: '1px solid var(--border-subtle)', borderRadius: 8, fontSize: '0.8rem' }}>
            <strong>Pemisahan Struktur Gerber:</strong>
            <div style={{ marginTop: 4 }}>
              1. <strong>Balok Anak (S–C)</strong>: bentang {(14 - hingeX).toFixed(1)} m → transfer reaksi sendi{' '}
              <span className="mono">RS = {(res.reactions.hingeV ?? 0).toFixed(2)} kN</span> ke bawah pada ujung balok induk.
            </div>
            <div style={{ marginTop: 4 }}>
              2. <strong>Balok Induk (A–B–S)</strong>: memikul beban sendiri + RS di ujung kantilever S.
            </div>
          </div>
        )}
      </div>

      <div>
        <BeamSchematicSvg config={config} result={res} highlightHinge={mode === 'gerber'} />

        <DiagramPlotter
          title={`Diagram Gaya Lintang (SFD — ${shearNotation})`}
          unit="kN"
          length={config.length}
          points={res.points.map((p) => ({ x: p.x, y: p.D }))}
          color="#0284c7"
          fillColor="rgba(2, 132, 199, 0.14)"
          height={150}
        />

        <DiagramPlotter
          title="Diagram Momen Lentur (BMD)"
          unit="kNm"
          length={config.length}
          points={res.points.map((p) => ({ x: p.x, y: p.M }))}
          color="#1d4ed8"
          fillColor="rgba(29, 78, 216, 0.15)"
          positiveDown={bmdDown}
          height={175}
          conventionHint={bmdDown ? '(Standar Indonesia: M+ ke bawah, M− ke atas)' : '(Standar AS: M+ ke atas)'}
        />

        <div className="readout-grid">
          <div className="readout-tile">
            <div className="readout-label">Momen Positif Maks (+)</div>
            <div className="readout-value tension">+{res.extrema.maxM.value.toFixed(2)} kNm</div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Momen Negatif Maks (−)</div>
            <div className="readout-value compression">{res.extrema.minM.value.toFixed(2)} kNm</div>
          </div>
          <div className="readout-tile">
            <div className="readout-label">Reaksi A / B {mode === 'gerber' ? '/ C' : ''}</div>
            <div className="readout-value">
              {res.reactions.RAv.toFixed(1)} / {mode === 'gerber' ? `${res.reactions.RBv.toFixed(1)} / ${(res.reactions.RCv ?? 0).toFixed(1)}` : `MA=${(res.reactions.MA_cw ?? 0).toFixed(1)}`}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
