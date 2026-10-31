"use client";

import type { CSSProperties } from "react";
import type { DayChapter } from "@/lib/chapters";
import type { FestEvent } from "@/types/event";
import { requestEventFilter } from "@/lib/events-bus";
import { Button } from "@/components/ui/Button";

/** The per-island "event discovery" strip: real counts only, never invented. */
export function EventTeaser({ day, events }: { day: DayChapter; events: FestEvent[] }) {
  const real = events.filter((e) => e.day === day.day && !e.placeholder);
  const preview = real.slice(0, 3);

  return (
    <div
      className="ch-fade mt-7 max-w-md border-l-2 pl-5"
      style={{ borderColor: day.accent, ["--d" as string]: 3 } as CSSProperties}
    >
      <p className="label legible" style={{ color: day.accent }}>
        On this island
      </p>
      {real.length > 0 ? (
        <>
          <p className="legible mt-2 text-lg text-bone">
            {real.length} {real.length === 1 ? "event" : "events"} charted
          </p>
          <ul className="legible mt-2 space-y-1 text-sm text-bone/80">
            {preview.map((e) => (
              <li key={e.id}>{e.name}</li>
            ))}
            {real.length > preview.length && <li className="text-bone/55">+ {real.length - preview.length} more</li>}
          </ul>
        </>
      ) : (
        <p className="legible mt-2 text-sm leading-relaxed text-bone/80">
          The lineup for this day is still being charted. It will appear here the moment it is confirmed.
        </p>
      )}
      <Button accent={day.accent} onClick={() => requestEventFilter(day.day)} className="mt-5 !px-5 !py-3">
        Explore Day {day.numeral} events
      </Button>
    </div>
  );
}
