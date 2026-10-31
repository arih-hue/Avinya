import { Color } from "three";

interface Mood {
  top: string;
  hz: string;
  sun: string;
  water: string;
  sunX: number;
  sunY: number;
  sunSize: number;
}

/** hero sunset → day1 dust gold → day2 neon → day3 midnight */
const MOODS: Mood[] = [
  { top: "#241846", hz: "#ff7d45", sun: "#ffd9a3", water: "#0a0a1e", sunX: 0.58, sunY: 0.035, sunSize: 0.045 },
  { top: "#35241f", hz: "#e8913f", sun: "#ffd08a", water: "#2b1810", sunX: 0.7, sunY: 0.06, sunSize: 0.05 },
  { top: "#2a0a3d", hz: "#ff3a8c", sun: "#ff6aa8", water: "#12031c", sunX: 0.56, sunY: 0.2, sunSize: 0.13 },
  { top: "#04101c", hz: "#b8561c", sun: "#ffe19a", water: "#04141a", sunX: 0.8, sunY: 0.28, sunSize: 0.02 },
];

const colors = MOODS.map((m) => ({
  top: new Color(m.top),
  hz: new Color(m.hz),
  sun: new Color(m.sun),
  water: new Color(m.water),
}));

export interface PaletteOut {
  top: Color;
  hz: Color;
  sun: Color;
  water: Color;
  sunX: number;
  sunY: number;
  sunSize: number;
}

export function createPaletteOut(): PaletteOut {
  return { top: new Color(), hz: new Color(), sun: new Color(), water: new Color(), sunX: 0, sunY: 0, sunSize: 0 };
}

export function samplePalette(mood: number, out: PaletteOut) {
  const m = Math.min(MOODS.length - 1, Math.max(0, mood));
  const i = Math.min(MOODS.length - 2, Math.floor(m));
  const f = m - i;
  const a = colors[i];
  const b = colors[i + 1];
  out.top.lerpColors(a.top, b.top, f);
  out.hz.lerpColors(a.hz, b.hz, f);
  out.sun.lerpColors(a.sun, b.sun, f);
  out.water.lerpColors(a.water, b.water, f);
  const ma = MOODS[i];
  const mb = MOODS[i + 1];
  out.sunX = ma.sunX + (mb.sunX - ma.sunX) * f;
  out.sunY = ma.sunY + (mb.sunY - ma.sunY) * f;
  out.sunSize = ma.sunSize + (mb.sunSize - ma.sunSize) * f;
}
