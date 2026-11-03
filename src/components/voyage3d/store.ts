import * as THREE from "three";

/** The stops of the voyage, in scroll order. Each one is a DOM section carrying `data-stage`. */
export const STAGES = ["hero", "about", "day1", "day2", "day3", "ascent", "space"] as const;
export type Stage = (typeof STAGES)[number];

/**
 * Plain mutable state shared by the scroll reader and the 3D scene.
 * Scrolling never causes a React render; the frame loop reads this.
 */
export const voyage = {
  /** continuous stage index: 0 = hero … 6 = space */
  s: 0,
  /** eased copy of `s`, what the scene actually renders */
  smooth: 0,
  /** canvas has drawn its first frame */
  ready: false,
  reduced: false,
  pointer: new THREE.Vector2(),
};

type ReadyListener = () => void;
const readyListeners = new Set<ReadyListener>();

export function markReady() {
  if (voyage.ready) return;
  voyage.ready = true;
  readyListeners.forEach((l) => l());
}

export function onReady(l: ReadyListener) {
  if (voyage.ready) {
    l();
    return () => {};
  }
  readyListeners.add(l);
  return () => {
    readyListeners.delete(l);
  };
}

let keys: number[] | null = null;

/**
 * Measure where each stage "arrives": when its section is centred in the
 * viewport (the hero at the very top). Call on resize and layout changes only.
 */
export function measureStages() {
  const vh = window.innerHeight;
  const y = window.scrollY;
  const out: number[] = [];
  for (const id of STAGES) {
    const el = document.querySelector<HTMLElement>(`[data-stage="${id}"]`);
    if (!el) {
      keys = null;
      return;
    }
    const r = el.getBoundingClientRect();
    out.push(id === "hero" ? 0 : Math.max(0, r.top + y + r.height / 2 - vh / 2));
  }
  for (let i = 1; i < out.length; i++) out[i] = Math.max(out[i], out[i - 1] + 1);
  keys = out;
}

/** Scroll position → continuous stage index (0 = hero … 6 = space). */
export function stageAt(y: number): number {
  if (!keys) return voyage.s;
  if (y <= keys[0]) return 0;
  for (let i = 0; i < keys.length - 1; i++) {
    if (y < keys[i + 1]) return i + (y - keys[i]) / (keys[i + 1] - keys[i]);
  }
  return keys.length - 1;
}

/** Scroll offset at which a stage is reached, for navigation. */
export function stageY(stage: Stage): number | null {
  measureStages();
  return keys ? keys[STAGES.indexOf(stage)] : null;
}
