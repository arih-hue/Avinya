"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { addTick } from "@/lib/engine";
import { DAYS } from "@/lib/chapters";
import { FILTER_EVENT } from "@/lib/events-bus";
import { setWorldRunning } from "@/lib/world-control";
import type { EventDay, EventsPayload, FestEvent } from "@/types/event";
import { EventRing, type RingHandle } from "./EventRing";
import { EventModal } from "./EventModal";

const ALL = "All";

/** first "10 AM" / "2 PM" in a time string, as minutes after midnight */
function startMinutes(time?: string) {
  const m = time?.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i);
  if (!m) return 0;
  const h = (Number(m[1]) % 12) + (m[3].toUpperCase() === "PM" ? 12 : 0);
  return h * 60 + Number(m[2] ?? 0);
}

export function Events({ payload }: { payload: EventsPayload }) {
  const { source } = payload;
  const events = useMemo(
    () => [...payload.events].sort((a, b) => a.day - b.day || startMinutes(a.time) - startMinutes(b.time)),
    [payload.events],
  );
  const [day, setDay] = useState<EventDay>(1);
  const [club, setClub] = useState(ALL);
  const [open, setOpen] = useState<FestEvent | null>(null);
  const root = useRef<HTMLElement>(null);
  const ring = useRef<RingHandle>(null);

  // This section is opaque, so the WebGL stage behind it can sleep once it covers the screen.
  useEffect(() => {
    const el = root.current!;
    return addTick(() => setWorldRunning(el.getBoundingClientRect().top > 4));
  }, []);

  // island teasers ask for a given day
  useEffect(() => {
    const onFilter = (e: Event) => {
      const d = (e as CustomEvent<{ day: EventDay }>).detail?.day;
      if (d) ring.current?.goToDay(d);
    };
    window.addEventListener(FILTER_EVENT, onFilter);
    return () => window.removeEventListener(FILTER_EVENT, onFilter);
  }, []);

  const clubs = useMemo(
    () => [ALL, ...[...new Set(events.flatMap((e) => e.clubs ?? []))].sort((a, b) => a.localeCompare(b))],
    [events],
  );
  const visible = useMemo(
    () => (club === ALL ? events : events.filter((e) => e.clubs?.includes(club))),
    [events, club],
  );
  const daysPresent = useMemo(() => new Set(visible.map((e) => e.day)), [visible]);

  const accent = DAYS[day - 1].accent;
  const close = useCallback(() => setOpen(null), []);
  const onActive = useCallback((e: FestEvent) => setDay(e.day), []);

  return (
    <section ref={root} id="events" aria-labelledby="events-title" className="relative bg-ink">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-[30vh] h-[30vh] bg-gradient-to-b from-transparent to-ink" />

      <div className="mx-auto max-w-7xl px-5 pb-28 pt-16 sm:px-14 sm:pt-24">
        <p className="label text-ember">Chart the festival</p>
        <h2
          id="events-title"
          className="font-display fr-sharp mt-4 text-[clamp(3.4rem,13vw,11rem)] font-semibold leading-[0.85] tracking-[0.01em]"
        >
          EVENTS
        </h2>

        {/* island selector: spins the disk to that day's first event */}
        <div role="tablist" aria-label="Festival day" className="mt-14 flex flex-col gap-2 sm:h-44 sm:flex-row">
          {DAYS.map((d) => {
            const active = d.day === day;
            const has = daysPresent.has(d.day);
            return (
              <button
                key={d.id}
                role="tab"
                aria-selected={active}
                type="button"
                disabled={!has}
                onClick={() => ring.current?.goToDay(d.day)}
                className="group relative min-h-20 basis-0 overflow-hidden text-left transition-[flex-grow] duration-[600ms] ease-[cubic-bezier(0.16,1,0.3,1)] disabled:opacity-40 sm:min-h-0"
                style={{ flexGrow: active ? 2.6 : 1 }}
              >
                <span
                  aria-hidden
                  className="absolute inset-0 bg-cover transition-[filter,transform] duration-700 group-hover:scale-105"
                  style={{
                    backgroundImage: `url(${d.art})`,
                    backgroundPosition: `${d.focus[0] * 100}% 50%`,
                    filter: active ? "brightness(0.8) saturate(1.1)" : "brightness(0.38) saturate(0.7)",
                  }}
                />
                <span
                  aria-hidden
                  className="absolute inset-x-0 bottom-0 h-1 origin-left transition-transform duration-500"
                  style={{ backgroundColor: d.accent, transform: `scaleX(${active ? 1 : 0})` }}
                />
                <span className="relative flex h-full flex-col justify-between p-4 sm:p-5">
                  <span className="label legible text-bone/90">Day {d.numeral}</span>
                  <span className="legible">
                    <span className="font-display fr-sharp block text-lg font-semibold leading-tight sm:text-2xl">
                      {d.title}
                    </span>
                    <span className="label mt-1 hidden text-[0.62rem] text-bone/70 sm:block">{d.date}</span>
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* filter by organising club */}
        {clubs.length > 2 && (
          <div className="mt-8" role="group" aria-label="Filter by club">
            <p className="label mb-3 text-[0.6rem] text-bone/45">Organised by</p>
            <div className="flex flex-wrap gap-2">
              {clubs.map((c) => {
                const on = club === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setClub(c)}
                    aria-pressed={on}
                    className="label border px-4 py-2.5 text-[0.64rem] transition-[background-color,color,border-color,transform] duration-200 active:scale-95"
                    style={{
                      borderColor: on ? accent : "rgb(243 234 217 / 0.25)",
                      backgroundColor: on ? accent : "transparent",
                      color: on ? "#05030a" : "#f3ead9",
                    }}
                  >
                    {c}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {source === "placeholder" && (
          <p className="label mt-8 max-w-xl text-[0.64rem] leading-relaxed text-bone/45">
            Placeholder slots shown. The schedule appears here once event data is connected.
          </p>
        )}

        {visible.length > 0 ? (
          // remounting on filter change restarts the disk from the first poster
          <EventRing key={club} ref={ring} events={visible} locked={!!open} onOpen={setOpen} onActive={onActive} />
        ) : (
          <p className="mt-10 text-bone/60">No events match this filter.</p>
        )}
      </div>

      <EventModal event={open} onClose={close} />
    </section>
  );
}
