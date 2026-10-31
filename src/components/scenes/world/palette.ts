type RGB = [number, number, number];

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

/** sRGB hex → linear-light RGB (what the shader and the light maths work in). */
export function hexToLinear(hex: string): RGB {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.pow(c / 255, 2.2);
  return [f((n >> 16) & 255), f((n >> 8) & 255), f(n & 255)];
}

const lin = MOODS.map((m) => ({
  top: hexToLinear(m.top),
  hz: hexToLinear(m.hz),
  sun: hexToLinear(m.sun),
  water: hexToLinear(m.water),
}));

export interface PaletteOut {
  top: RGB;
  hz: RGB;
  sun: RGB;
  water: RGB;
  sunX: number;
  sunY: number;
  sunSize: number;
}

export const createPaletteOut = (): PaletteOut => ({
  top: [0, 0, 0],
  hz: [0, 0, 0],
  sun: [0, 0, 0],
  water: [0, 0, 0],
  sunX: 0,
  sunY: 0,
  sunSize: 0,
});

const mix = (a: RGB, b: RGB, f: number, out: RGB) => {
  out[0] = a[0] + (b[0] - a[0]) * f;
  out[1] = a[1] + (b[1] - a[1]) * f;
  out[2] = a[2] + (b[2] - a[2]) * f;
};

export function samplePalette(mood: number, out: PaletteOut) {
  const m = Math.min(MOODS.length - 1, Math.max(0, mood));
  const i = Math.min(MOODS.length - 2, Math.floor(m));
  const f = m - i;
  mix(lin[i].top, lin[i + 1].top, f, out.top);
  mix(lin[i].hz, lin[i + 1].hz, f, out.hz);
  mix(lin[i].sun, lin[i + 1].sun, f, out.sun);
  mix(lin[i].water, lin[i + 1].water, f, out.water);
  const a = MOODS[i];
  const b = MOODS[i + 1];
  out.sunX = a.sunX + (b.sunX - a.sunX) * f;
  out.sunY = a.sunY + (b.sunY - a.sunY) * f;
  out.sunSize = a.sunSize + (b.sunSize - a.sunSize) * f;
}
