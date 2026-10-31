import { STOPS, TOTAL } from "@/lib/chapters";
import { addTick } from "@/lib/engine";

let cancel: (() => void) | null = null;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Eased programmatic scroll that stops the moment the visitor touches the page. */
export function scrollToY(y: number, seconds = 2) {
  cancel?.();
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) {
    window.scrollTo(0, y);
    return;
  }
  const from = window.scrollY;
  const dist = y - from;
  const dur = Math.min(seconds, Math.max(0.6, Math.abs(dist) / 4000));
  const start = performance.now();
  const stop = () => {
    off();
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach((e) => window.removeEventListener(e, stop));
    cancel = null;
  };
  // wall-clock time, so a slow frame never stretches the scroll
  const off = addTick((_, now) => {
    const t = Math.min(1, (now - start) / 1000 / dur);
    window.scrollTo(0, from + dist * ease(t));
    if (t >= 1) stop();
  });
  ["wheel", "touchstart", "keydown", "pointerdown"].forEach((e) => window.addEventListener(e, stop, { passive: true }));
  cancel = stop;
}

export type Destination = "home" | "day1" | "day2" | "day3" | "space" | "events" | "register" | "footer";

/** Timeline stops resolve through the live geometry of the pinned track, so they survive resizes. */
export function scrollToDestination(dest: Destination) {
  if (dest === "home") return scrollToY(0, 2.4);
  if (dest === "events" || dest === "register" || dest === "footer") {
    const el = document.getElementById(dest);
    if (el) scrollToY(el.getBoundingClientRect().top + window.scrollY, 2);
    return;
  }
  const track = document.getElementById("journey-track");
  if (!track) return;
  const top = track.getBoundingClientRect().top + window.scrollY;
  const span = track.offsetHeight - window.innerHeight;
  scrollToY(top + (span * STOPS[dest]) / TOTAL, 3);
}
