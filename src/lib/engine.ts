/** One shared requestAnimationFrame loop. Everything animated per-frame subscribes here. */
export type Tick = (dt: number, now: number) => void;

const ticks = new Set<Tick>();
let raf = 0;
let last = 0;

function frame(now: number) {
  raf = requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  ticks.forEach((t) => t(dt, now));
}

export function addTick(fn: Tick): () => void {
  ticks.add(fn);
  if (!raf) {
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  return () => {
    ticks.delete(fn);
    if (!ticks.size && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
