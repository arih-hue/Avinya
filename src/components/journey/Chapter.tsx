"use client";

import type { CSSProperties } from "react";
import type { DayChapter } from "@/lib/chapters";
import type { FestEvent } from "@/types/event";
import { useInView } from "@/hooks/use-in-view";
import { useCapabilities } from "@/hooks/use-capabilities";
import { SplitChars } from "@/components/ui/SplitChars";
import { EventTeaser } from "./EventTeaser";

interface Look {
  /** which half the copy takes; the island fills the other */
  side: "left" | "right";
  size: string;
  title: string;
  numeralStyle: CSSProperties;
  numeral: string;
  tagline: string;
  eyebrow: string;
}

const LOOKS: Record<DayChapter["id"], Look> = {
  day1: {
    side: "left",
    size: "text-[clamp(2.6rem,min(7.6vw,15vh),7.6rem)]",
    title: "shade font-display fr-sharp font-bold tracking-[0.01em] text-bone",
    numeral: "font-display fr-sharp font-bold",
    numeralStyle: { WebkitTextStroke: "2px #f0a050", color: "transparent" },
    tagline: "font-mono tracking-[0.42em] text-sand",
    eyebrow: "text-sand",
  },
  day2: {
    side: "right",
    size: "text-[6.7vw] md:text-[min(4.6vw,11vh)]",
    title:
      "font-wide font-extrabold tracking-tight text-bone [filter:drop-shadow(0_0_26px_rgb(255_60_142/0.55))_drop-shadow(0_2px_14px_rgb(0_0_0/0.6))]",
    numeral: "font-wide font-extrabold",
    numeralStyle: { WebkitTextStroke: "2px #ff3c8e", color: "transparent" },
    tagline: "font-mono tracking-[0.42em] text-neon",
    eyebrow: "text-neon",
  },
  day3: {
    side: "left",
    size: "text-[clamp(2.4rem,min(7vw,14vh),7rem)]",
    title: "shade font-display fr-soft font-semibold italic tracking-tight text-[#ffe3a3]",
    numeral: "font-display fr-soft font-semibold italic",
    numeralStyle: { color: "rgb(255 180 59 / 0.15)", WebkitTextStroke: "1.5px #ffb43b" },
    tagline: "font-mono tracking-[0.4em] text-lantern",
    eyebrow: "text-lantern",
  },
};

const rd = (n: number) => ({ ["--rd" as string]: n }) as CSSProperties;

/**
 * One island, one day. The section is tall so the camera has room to sail in;
 * the copy holds still (sticky) on the half of the screen the island leaves free.
 * Without WebGL the day's painted art stands in for the 3D island.
 */
export function Chapter({ day, events }: { day: DayChapter; events: FestEvent[] }) {
  const look = LOOKS[day.id];
  const inner = useInView<HTMLDivElement>(0.35);
  const caps = useCapabilities();
  const flat = caps.known && !caps.webgl;
  const right = look.side === "right";

  return (
    <section
      id={day.id}
      data-stage={day.id}
      aria-labelledby={`${day.id}-title`}
      className="relative min-h-[210svh]"
      style={
        flat
          ? {
              backgroundImage: `linear-gradient(rgb(5 3 10 / 0.35), rgb(5 3 10 / 0.6)), url(${day.art})`,
              backgroundSize: "cover",
              backgroundPosition: `${day.focus[0] * 100}% 50%`,
            }
          : undefined
      }
    >
      <div ref={inner} className="sticky top-0 flex min-h-[100svh] items-center overflow-hidden px-5 py-24 sm:px-14">
        <div
          aria-hidden
          className={`scrim-fade pointer-events-none absolute inset-0 ${
            right
              ? "bg-gradient-to-t from-ink/80 via-ink/20 to-transparent md:bg-gradient-to-l md:from-ink/75 md:via-ink/25"
              : "bg-gradient-to-t from-ink/80 via-ink/20 to-transparent md:bg-gradient-to-r md:from-ink/75 md:via-ink/25"
          }`}
        />
        <div
          className={`relative flex w-full max-md:mt-auto ${right ? "md:justify-end md:text-right" : "md:justify-start"}`}
        >
          <div className={`relative flex max-w-[40rem] flex-col items-start ${right ? "md:items-end" : ""}`}>
            <span
              aria-hidden
              className={`reveal pointer-events-none absolute -top-[0.55em] -z-10 select-none text-[clamp(7rem,22vw,20rem)] leading-none opacity-60 ${look.numeral} ${right ? "right-0" : "left-0"}`}
              style={{ ...look.numeralStyle, ...rd(0) }}
            >
              {day.numeral}
            </span>
            <p className={`reveal label legible flex items-center gap-3 ${look.eyebrow}`} style={rd(0)}>
              <span className="h-px w-8 bg-current" aria-hidden />
              Day {day.numeral} · {day.date}
            </p>
            <h2 id={`${day.id}-title`} className={`mt-4 leading-[0.92] ${look.size} ${look.title}`}>
              <SplitChars text={day.title} charClass="rv-char" />
            </h2>
            <p className={`reveal legible mt-5 text-[0.78rem] sm:text-sm ${look.tagline}`} style={rd(2)}>
              {day.tagline}
            </p>
            <p className="reveal legible mt-5 max-w-md text-[0.98rem] leading-relaxed text-bone/85" style={rd(3)}>
              {day.flavour}
            </p>
            <div className={`reveal ${right ? "md:text-left" : ""}`} style={rd(4)}>
              <EventTeaser day={day} events={events} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
