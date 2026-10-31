import { clamp, lerp } from "@/lib/engine";
import { T } from "@/lib/chapters";
import { world, type World } from "@/lib/world-store";

/**
 * The whole voyage as data: each entry animates some world values between two
 * numbers over a span of timeline units. Evaluating at a time `t` is pure, so
 * jumping anywhere (nav clicks, reloads mid-page) lands on the right state.
 */
type NumKey = { [K in keyof World]: World[K] extends number ? K : never }[keyof World];
type Ease = "none" | "p1io" | "p2io" | "p2i" | "p2o" | "p3o";

const EASE: Record<Ease, (t: number) => number> = {
  none: (t) => t,
  p1io: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  p2io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  p2i: (t) => t * t * t,
  p2o: (t) => 1 - Math.pow(1 - t, 3),
  p3o: (t) => 1 - Math.pow(1 - t, 4),
};

interface Segment {
  t0: number;
  t1: number;
  from: number;
  to: number;
  ease: Ease;
}

const tracks = new Map<NumKey, Segment[]>();
const INITIAL: Record<string, number> = {};
for (const [k, v] of Object.entries(world)) if (typeof v === "number") INITIAL[k] = v;

function seg(keys: Partial<Record<NumKey, [number, number]>>, t0: number, t1: number, ease: Ease = "none") {
  for (const [k, [from, to]] of Object.entries(keys) as [NumKey, [number, number]][]) {
    const list = tracks.get(k) ?? [];
    list.push({ t0, t1: Math.max(t1, t0 + 0.001), from, to, ease });
    tracks.set(k, list);
  }
}

// ---- hero → Day 1
seg({ mood: [0, 1] }, 0.3, 1.5, "p1io");
seg({ dust: [0, 1] }, 0.5, 1.5);
seg({ p1Rev: [0, 1] }, 0.35, 1.45, "p2io");
seg({ p1Zoom: [1, 1.07] }, 0.35, T.day1[1]);
seg({ boatX: [0, 0.6], boatYaw: [0, -0.3], boatScale: [0.62, 0.52], boatY: [-1.5, -1.7] }, 0.15, 1.5, "p2io");
seg({ fg1Op: [0, 1] }, 1.1, 1.5);

// ---- Day 1 → Day 2
seg({ fg1X: [0, -34], fg1Op: [1, 0] }, T.cross2[0], T.cross2[0] + 0.7, "p2i");
seg({ dust: [1, 0] }, T.cross2[0], 3.9);
seg({ mood: [1, 2] }, T.cross2[0], T.cross2[1], "p1io");
seg({ p2Rev: [0, 1] }, 3.15, 4.3, "p2io");
seg({ p1Rev: [1, 0] }, 4.31, 4.32);
seg({ p2Zoom: [1, 1.06] }, 3.15, T.day2[1]);
seg({ neon: [0, 1] }, 3.6, 4.4);
seg({ fg2X: [38, 0], fg2Op: [0, 1] }, 3.35, 4.2, "p3o");
seg({ boatX: [0.6, -2.4], boatYaw: [-0.3, 0.4], boatScale: [0.52, 0.6], boatY: [-1.7, -1.5] }, 3.0, 3.7, "p2io");
seg({ boatX: [-2.4, 2.75], boatYaw: [0.4, -0.3] }, 3.7, 4.4, "p2io");

// ---- Day 2 → Day 3
seg({ fg2X: [0, -30], fg2Op: [1, 0] }, T.cross3[0], T.cross3[0] + 0.7, "p2i");
seg({ neon: [1, 0] }, T.cross3[0], 6.6);
seg({ mood: [2, 3] }, T.cross3[0], T.cross3[1], "p1io");
seg({ p3Rev: [0, 1] }, 6.05, 7.2, "p2io");
seg({ p2Rev: [1, 0] }, 7.21, 7.22);
seg({ p3Zoom: [1, 1.06] }, 6.05, T.day3[1]);
seg({ lit: [0, 1] }, 6.3, 8.4, "p1io");
seg({ wheel: [0, 0.5] }, 6.0, T.day3[1]);
seg({ ember: [0, 1] }, 6.6, 7.5);
seg({ fireworks: [0, 1] }, 7.5, 8.0);
seg({ fg3X: [34, 0], fg3Op: [0, 1] }, 6.7, 7.4, "p3o");
seg({ boatX: [2.75, -2.2], boatYaw: [-0.3, 0.35] }, T.cross3[0], 6.6, "p2io");
seg({ boatX: [-2.2, -0.9], boatYaw: [0.35, 0.18] }, 6.6, T.cross3[1], "p2io");

// ---- Day 3 → space
seg({ fireworks: [1, 0] }, T.ascent[0], 9.4);
seg({ tilt: [0, 1.15] }, T.ascent[0], 10.2, "p2i");
seg({ space: [0, 1] }, 9.0, T.ascent[1], "p1io");
seg({ emberToStar: [0, 1] }, 8.9, 10.2);
seg({ fg3Op: [1, 0], fg3X: [0, -20] }, T.ascent[0], 9.4, "p2i");
seg({ boatRise: [0, 5.2], boatScale: [0.6, 0.4], boatYaw: [0.18, 0] }, T.ascent[0], 10.0, "p2i");
seg({ boatVisible: [1, 0] }, 10.01, 10.02);
seg({ p3Rev: [1, 0] }, 10.26, 10.27);

for (const list of tracks.values()) list.sort((a, b) => a.t0 - b.t0);

/** Writes every animated world value for timeline time `t`. */
export function evaluateVoyage(t: number, out: World = world) {
  for (const [key, list] of tracks) {
    let v = INITIAL[key];
    for (const s of list) {
      if (t >= s.t1) v = s.to;
      else if (t > s.t0) {
        v = lerp(s.from, s.to, EASE[s.ease]((t - s.t0) / (s.t1 - s.t0)));
        break;
      } else break;
    }
    out[key] = v;
  }
}

/** When each pinned text chapter enters and leaves (timeline units). */
export const CHAPTER_TIMES: Record<string, [number, number | null]> = {
  day1: [T.day1[0] + 0.1, T.day1[1] - 0.35],
  day2: [T.day2[0] + 0.1, T.day2[1] - 0.35],
  day3: [T.day3[0] + 0.1, T.day3[1] - 0.4],
  hack2future: [T.space[0] + 0.05, null],
};

/** Eased entrance (0→1) and exit (0→1) progress for a chapter at time `t`. */
export function chapterProgress(t: number, id: string) {
  const [tIn, tOut] = CHAPTER_TIMES[id];
  const inP = 1 - Math.pow(1 - clamp((t - tIn) / 1.1), 3);
  const outP = tOut === null ? 0 : clamp((t - tOut) / 0.4);
  return { inP, outP };
}
