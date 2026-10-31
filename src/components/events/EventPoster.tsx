"use client";

import { useState, type CSSProperties } from "react";
import type { DayChapter } from "@/lib/chapters";
import type { FestEvent } from "@/types/event";

const NAME_FONT: Record<DayChapter["id"], string> = {
  day1: "font-display fr-sharp font-semibold",
  day2: "font-wide font-bold tracking-tight",
  day3: "font-display fr-soft font-semibold italic",
};

interface Props {
  event: FestEvent;
  day: DayChapter;
  /** position in the ring; varies the crop so posters on the same island don't look identical */
  index: number;
}

/**
 * One poster face. A poster image from the data is shown as-is (posters carry
 * their own type); otherwise a typographic poster is composed from the event's
 * own fields over its island's art. Hover styling is plain CSS (.poster-*),
 * and the ring writes --pop / --dim each frame.
 */
export function EventPoster({ event, day, index }: Props) {
  const [failed, setFailed] = useState(false);
  const hasPoster = !!event.posterUrl && !failed;
  // stay on the bright left/centre of the art; the far right of each plate is mostly dark sky
  const crop = 14 + ((index * 23) % 40);
  const zoom = 1.08 + ((index * 13) % 5) * 0.05;
  const meta = [event.time, event.venue].filter(Boolean);

  return (
    <div
      className="poster-lift relative h-full w-full [transform-style:preserve-3d]"
      style={{ ["--acc" as string]: day.accent } as CSSProperties}
    >
      <div className="poster-frame absolute inset-0 overflow-hidden bg-[#0b0810]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={hasPoster ? event.posterUrl : day.art}
          alt=""
          draggable={false}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="poster-img absolute inset-0 h-full w-full select-none object-cover"
          style={{
            objectPosition: hasPoster ? "50% 50%" : `${crop}% 50%`,
            ["--zoom" as string]: hasPoster ? 1.02 : zoom,
          }}
        />
        <div
          aria-hidden
          className={`absolute inset-0 ${
            hasPoster
              ? "bg-gradient-to-b from-ink/45 via-transparent to-transparent"
              : "bg-gradient-to-t from-ink/95 via-ink/45 to-ink/20"
          }`}
        />
        <div aria-hidden className="poster-veil absolute inset-0 bg-ink" />
        <div
          aria-hidden
          className="poster-sheen absolute inset-0 bg-[linear-gradient(115deg,transparent_35%,rgb(255_255_255/0.14)_50%,transparent_65%)]"
        />
      </div>

      <div
        className="poster-text pointer-events-none absolute inset-0 flex flex-col justify-between p-4 [transform-style:preserve-3d] sm:p-5"
      >
        <div className="flex items-start justify-between">
          <span className="label legible text-[0.6rem]" style={{ color: day.accent }}>
            Day {day.numeral}
          </span>
          <span className="label legible text-[0.55rem] text-bone/60">Avinya ’27</span>
        </div>

        {!hasPoster && (
          <div>
            {(event.clubs?.length || event.category) && (
              <p className="label legible mb-3 text-[0.58rem] leading-relaxed" style={{ color: day.accent }}>
                {event.clubs?.length ? event.clubs.join(" · ") : event.category}
              </p>
            )}
            <p className={`legible text-[clamp(1.25rem,2.3vw,2.05rem)] leading-[1.04] text-bone ${NAME_FONT[day.id]}`}>
              {event.name}
            </p>
            <p className="label legible mt-3 text-[0.56rem] leading-relaxed text-bone/70">
              {[event.date ?? day.date, ...meta.slice(0, 1)].join("  ·  ")}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
