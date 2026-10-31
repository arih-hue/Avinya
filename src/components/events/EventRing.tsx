"use client";

import { useCallback, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type Ref } from "react";
import { addTick, clamp } from "@/lib/engine";
import { DAYS } from "@/lib/chapters";
import type { EventDay, FestEvent } from "@/types/event";
import { Button } from "@/components/ui/Button";
import { ChevronLeft, ChevronRight } from "@/components/ui/Icons";
import { EventPoster } from "./EventPoster";

export interface RingHandle {
  goToDay: (day: EventDay) => void;
}

interface Props {
  events: FestEvent[];
  /** true while a dialog is open, so arrow keys do not spin the disk behind it */
  locked: boolean;
  onOpen: (e: FestEvent) => void;
  onActive?: (e: FestEvent) => void;
  ref?: Ref<RingHandle>;
}

const DEG_PER_PX = 0.3;
const POP_Z = 95;
const pad = (n: number) => String(n).padStart(2, "0");
const norm = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;

/**
 * A rotating disk of posters. Cards sit around a CSS-3D cylinder; the ring is
 * spun by dragging (with inertia and snap), the arrows, the dots, a click on any
 * card, or ←/→. The card at the front pops out of the drum toward the viewer.
 */
export function EventRing({ events, locked, onOpen, onActive, ref }: Props) {
  const N = events.length;
  const full = N >= 6; // a full drum wraps; fewer cards form an arc with hard ends
  const slots = Math.max(N, 6);
  const theta = 360 / slots;

  const [active, setActive] = useState(0);
  const [cw, setCw] = useState(240);
  const stage = useRef<HTMLDivElement>(null);
  const ringEl = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const pops = useRef<(HTMLDivElement | null)[]>([]);
  const phys = useRef({ rot: 0, target: 0, vel: 0, dragging: false });
  const visible = useRef(false);
  const moved = useRef(false);
  const lastIdx = useRef(0);

  const R = (cw / 2 / Math.tan(Math.PI / slots)) * 1.12;
  // geometry for the frame loop, which must not close over stale values
  const geo = useRef({ N, full, theta, R });
  useEffect(() => {
    geo.current = { N, full, theta, R };
  });

  const clampRot = useCallback(
    (r: number, slack = 0) => (full ? r : clamp(r, -(N - 1) * theta - slack, slack)),
    [full, N, theta],
  );

  const goToIndex = useCallback(
    (i: number) => {
      const p = phys.current;
      const base = -i * theta;
      p.target = full ? base + 360 * Math.round((p.rot - base) / 360) : base;
    },
    [full, theta],
  );

  const step = useCallback(
    (dir: 1 | -1) => {
      const p = phys.current;
      p.target = clampRot(Math.round(p.target / theta) * theta - dir * theta);
    },
    [clampRot, theta],
  );

  useImperativeHandle(
    ref,
    () => ({
      goToDay: (day) => {
        const i = events.findIndex((e) => e.day === day);
        if (i >= 0) goToIndex(i);
      },
    }),
    [events, goToIndex],
  );

  // measure the stage to size the cards
  useEffect(() => {
    const el = stage.current!;
    const ro = new ResizeObserver(() => setCw(clamp(el.clientWidth * 0.56, 168, 290)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // physics + per-frame pose of every card
  useEffect(() => {
    return addTick((dt) => {
      const p = phys.current;
      const g = geo.current;
      if (!p.dragging) {
        // fixed small substeps: one big step on a slow frame would overshoot and blow the spring up
        const k = 90;
        const c = 2 * Math.sqrt(k) * 0.92;
        const h = 1 / 120;
        for (let left = dt; left > 1e-6; left -= h) {
          const s = Math.min(h, left);
          p.vel += (k * (p.target - p.rot) - c * p.vel) * s;
          p.rot += p.vel * s;
        }
        if (Math.abs(p.target - p.rot) < 0.01 && Math.abs(p.vel) < 0.05) {
          p.rot = p.target;
          p.vel = 0;
        }
      }
      if (ringEl.current) ringEl.current.style.transform = `translateZ(${-g.R}px) rotateY(${p.rot}deg)`;

      for (let i = 0; i < g.N; i++) {
        const card = cards.current[i];
        const pop = pops.current[i];
        if (!card || !pop) continue;
        const a = Math.abs(norm(i * g.theta + p.rot));
        const near = clamp(1 - a / g.theta);
        const e = near * near * (3 - 2 * near);
        pop.style.transform = `translateZ(${(e * POP_Z).toFixed(2)}px) scale(${(1 + 0.16 * e).toFixed(4)})`;
        card.style.setProperty("--pop", e.toFixed(3));
        card.style.setProperty("--dim", (clamp((a - g.theta * 0.3) / 120) * 0.82 * (1 - e)).toFixed(3));
        card.style.zIndex = String(Math.round((1 - a / 180) * 100));
      }

      const raw = Math.round(-p.rot / g.theta);
      const idx = g.full ? ((raw % g.N) + g.N) % g.N : clamp(raw, 0, g.N - 1);
      if (idx !== lastIdx.current) {
        lastIdx.current = idx;
        setActive(idx);
      }
    });
  }, []);

  useEffect(() => {
    if (events[active]) onActive?.(events[active]);
    // report only when the front card changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, events]);

  // arrow keys, while the disk is on screen and nothing modal is open
  useEffect(() => {
    const el = stage.current!;
    const io = new IntersectionObserver(([e]) => (visible.current = e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    const onKey = (e: KeyboardEvent) => {
      if (!visible.current || locked || e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      io.disconnect();
      window.removeEventListener("keydown", onKey);
    };
  }, [locked, step]);

  // drag to spin
  useEffect(() => {
    const el = stage.current!;
    let drag: { x: number; rot: number; captured: boolean; lastX: number; lastT: number } | null = null;

    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const p = phys.current;
      p.dragging = true;
      p.vel = 0;
      moved.current = false;
      drag = { x: e.clientX, rot: p.rot, captured: false, lastX: e.clientX, lastT: performance.now() };
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const p = phys.current;
      const dx = e.clientX - drag.x;
      if (!drag.captured && Math.abs(dx) > 6) {
        // capture only once it is a real drag, so plain taps still reach the card under the finger
        drag.captured = true;
        moved.current = true;
        el.setPointerCapture(e.pointerId);
      }
      if (!drag.captured) return;
      const next = clampRot(drag.rot + dx * DEG_PER_PX, theta * 0.35);
      const now = performance.now();
      const dt = Math.max(1, now - drag.lastT) / 1000;
      p.vel = p.vel * 0.6 + ((next - p.rot) / dt) * 0.4;
      p.rot = next;
      drag.lastT = now;
    };
    const up = () => {
      if (!drag) return;
      const p = phys.current;
      p.dragging = false;
      if (drag.captured) {
        const projected = p.rot + clamp(p.vel, -600, 600) * 0.22;
        p.target = clampRot(Math.round(projected / theta) * theta);
      }
      drag = null;
      window.setTimeout(() => (moved.current = false), 60);
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [clampRot, theta]);

  const select = (i: number) => {
    if (moved.current) return;
    if (i === lastIdx.current) onOpen(events[i]);
    else goToIndex(i);
  };

  const current = events[active];
  const day = DAYS[(current?.day ?? 1) - 1];
  const ch = cw * (4 / 3);

  return (
    <div role="group" aria-roledescription="carousel" aria-label="Festival events" className="mt-6">
      <div
        ref={stage}
        className="relative mx-auto cursor-grab touch-pan-y select-none [overflow-x:clip] active:cursor-grabbing"
        style={{ height: ch + 96, perspective: 1800, perspectiveOrigin: "50% 42%" }}
      >
        <div
          ref={ringEl}
          className="absolute left-1/2 top-1/2 h-0 w-0 [transform-style:preserve-3d]"
          style={{ transform: `translateZ(${-R}px)` }}
        >
          {events.map((e, i) => {
            const d = DAYS[e.day - 1];
            return (
              <div
                key={e.id}
                ref={(el) => {
                  cards.current[i] = el;
                }}
                className="absolute [transform-style:preserve-3d]"
                style={{
                  width: cw,
                  height: ch,
                  marginLeft: -cw / 2,
                  marginTop: -ch / 2,
                  transform: `rotateY(${i * theta}deg) translateZ(${R}px)`,
                }}
              >
                <div
                  ref={(el) => {
                    pops.current[i] = el;
                  }}
                  className="h-full w-full [transform-style:preserve-3d]"
                >
                  <div
                    role="button"
                    tabIndex={i === active ? 0 : -1}
                    data-cursor
                    data-active-card={i === active ? "" : undefined}
                    aria-label={i === active ? `Open details for ${e.name}` : `Bring ${e.name} to the front`}
                    onClick={() => select(i)}
                    onKeyDown={(ev) => {
                      if (ev.key === "Enter" || ev.key === " ") {
                        ev.preventDefault();
                        select(i);
                      }
                    }}
                    className="poster-card relative block h-full w-full outline-offset-8 [backface-visibility:hidden] [transform-style:preserve-3d]"
                  >
                    <EventPoster event={e} day={d} index={i} />
                  </div>
                  {/* the drum's inside: what you see of a card from behind */}
                  <div
                    aria-hidden
                    className="absolute inset-0 border border-bone/10 bg-[linear-gradient(160deg,#120d1a,#07050c)] [backface-visibility:hidden] [transform:rotateY(180deg)]"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <p className="label mt-2 text-center text-[0.58rem] text-bone/40">Drag the disk to rotate</p>

      {/* controls */}
      <div className="mt-5 flex items-center justify-center gap-5">
        <button
          type="button"
          aria-label="Previous event"
          disabled={!full && active === 0}
          onClick={() => step(-1)}
          className="flex h-12 w-12 items-center justify-center border border-bone/35 text-bone transition-[transform,border-color,opacity] duration-200 enabled:hover:scale-105 enabled:hover:border-bone enabled:active:scale-90 disabled:opacity-30"
        >
          <ChevronLeft width={20} height={20} />
        </button>
        <p className="label min-w-24 text-center tabular-nums text-bone/80" aria-live="polite">
          {pad(active + 1)} <span className="text-bone/35">/ {pad(N)}</span>
        </p>
        <button
          type="button"
          aria-label="Next event"
          disabled={!full && active === N - 1}
          onClick={() => step(1)}
          className="flex h-12 w-12 items-center justify-center border border-bone/35 text-bone transition-[transform,border-color,opacity] duration-200 enabled:hover:scale-105 enabled:hover:border-bone enabled:active:scale-90 disabled:opacity-30"
        >
          <ChevronRight width={20} height={20} />
        </button>
      </div>

      {N > 1 && N <= 16 && (
        <div className="mt-4 flex justify-center gap-2" role="group" aria-label="Choose event">
          {events.map((e, i) => (
            <button
              key={e.id}
              type="button"
              aria-label={`Go to ${e.name}`}
              aria-current={i === active}
              onClick={() => goToIndex(i)}
              className="group flex h-6 w-4 items-center justify-center"
            >
              <span
                className="block h-[3px] w-full transition-all duration-300 group-hover:bg-bone"
                style={
                  {
                    backgroundColor: i === active ? DAYS[e.day - 1].accent : "rgb(243 234 217 / 0.28)",
                    transform: `scaleY(${i === active ? 1.6 : 1})`,
                  } as CSSProperties
                }
              />
            </button>
          ))}
        </div>
      )}

      {/* details for the front card */}
      <div className="mx-auto mt-8 min-h-[13rem] max-w-2xl px-2 text-center" aria-live="polite">
        {current && (
          <div key={current.id} className="swap-in">
            {current.clubs && current.clubs.length > 0 && (
              <p className="label text-[0.64rem]" style={{ color: day.accent }}>
                {current.clubs.join("  ·  ")}
              </p>
            )}
            <p className="label mt-3 text-[0.66rem] text-bone/55">
              {[`Day ${day.numeral}`, current.date ?? day.date, current.time, current.venue].filter(Boolean).join("  ·  ")}
            </p>
            {current.description && (
              <p className="mx-auto mt-4 line-clamp-4 max-w-xl whitespace-pre-line leading-relaxed text-bone/80">
                {current.description}
              </p>
            )}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button onClick={() => onOpen(current)} accent={day.accent} className="!px-5 !py-3">
                Event details
              </Button>
              {current.registrationUrl && (
                <Button href={current.registrationUrl} external accent={day.accent} className="!px-5 !py-3">
                  Register
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export type { EventDay };
