import type { SectionRect, SectionResult } from './types';

export function solveCompositeSection(rects: SectionRect[]): SectionResult {
  let totalArea = 0;
  let sumAx = 0;
  let sumAy = 0;
  let minY = Infinity;
  let maxY = -Infinity;

  const baseParts = rects.map((r) => {
    const area = Math.max(0, r.width * r.height);
    const cx = r.x + r.width / 2;
    const cy = r.y + r.height / 2;
    totalArea += area;
    sumAx += area * cx;
    sumAy += area * cy;
    minY = Math.min(minY, r.y);
    maxY = Math.max(maxY, r.y + r.height);
    return { r, area, cx, cy };
  });

  if (totalArea <= 0) {
    return {
      totalArea: 0,
      xBar: 0,
      yBar: 0,
      Ix: 0,
      Iy: 0,
      rx: 0,
      ry: 0,
      yTop: 0,
      yBot: 0,
      WxTop: 0,
      WxBot: 0,
      parts: [],
    };
  }

  const xBar = sumAx / totalArea;
  const yBar = sumAy / totalArea;

  let Ix = 0;
  let Iy = 0;

  const parts = baseParts.map(({ r, area, cx, cy }) => {
    const dx = cx - xBar;
    const dy = cy - yBar;
    const Ix0 = (r.width * Math.pow(r.height, 3)) / 12;
    const Iy0 = (r.height * Math.pow(r.width, 3)) / 12;
    const IxContrib = Ix0 + area * dy * dy;
    const IyContrib = Iy0 + area * dx * dx;
    Ix += IxContrib;
    Iy += IyContrib;
    return {
      id: r.id,
      label: r.label,
      area,
      cx,
      cy,
      dx,
      dy,
      Ix0,
      Iy0,
      IxContrib,
      IyContrib,
    };
  });

  const yTop = Math.max(1e-6, maxY - yBar);
  const yBot = Math.max(1e-6, yBar - minY);

  return {
    totalArea,
    xBar,
    yBar,
    Ix,
    Iy,
    rx: Math.sqrt(Ix / totalArea),
    ry: Math.sqrt(Iy / totalArea),
    yTop,
    yBot,
    WxTop: Ix / yTop,
    WxBot: Ix / yBot,
    parts,
  };
}

export function buildSectionPreset(
  preset: 't-beam' | 'i-beam' | 'l-angle' | 'box' | 'rect',
  scale = 1
): SectionRect[] {
  const s = (v: number) => Math.round(v * scale);
  switch (preset) {
    case 't-beam':
      return [
        { id: 'web', label: 'Badan (Web)', x: s(100), y: 0, width: s(100), height: s(250) },
        { id: 'flange', label: 'Sayap Atas (Flange)', x: 0, y: s(250), width: s(300), height: s(60) },
      ];
    case 'i-beam':
      return [
        { id: 'bot', label: 'Sayap Bawah', x: 0, y: 0, width: s(200), height: s(25) },
        { id: 'web', label: 'Badan (Web)', x: s(90), y: s(25), width: s(20), height: s(250) },
        { id: 'top', label: 'Sayap Atas', x: 0, y: s(275), width: s(200), height: s(25) },
      ];
    case 'l-angle':
      return [
        { id: 'horiz', label: 'Kaki Horizontal', x: 0, y: 0, width: s(180), height: s(30) },
        { id: 'vert', label: 'Kaki Vertikal', x: 0, y: s(30), width: s(30), height: s(170) },
      ];
    case 'box':
      return [
        { id: 'bot', label: 'Pelat Bawah', x: 0, y: 0, width: s(240), height: s(30) },
        { id: 'left', label: 'Dinding Kiri', x: 0, y: s(30), width: s(30), height: s(240) },
        { id: 'right', label: 'Dinding Kanan', x: s(210), y: s(30), width: s(30), height: s(240) },
        { id: 'top', label: 'Pelat Atas', x: 0, y: s(270), width: s(240), height: s(30) },
      ];
    default:
      return [{ id: 'rect', label: 'Penampang Persegi', x: 0, y: 0, width: s(200), height: s(350) }];
  }
}
