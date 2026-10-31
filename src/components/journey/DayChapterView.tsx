"use client";

import type { CSSProperties } from "react";
import type { DayChapter } from "@/lib/chapters";
import type { FestEvent } from "@/types/event";
import { SplitChars } from "@/components/ui/SplitChars";
import { EventTeaser } from "./EventTeaser";

type Mode = "scroll" | "static";

interface Look {
  size: string;
  inner: string;
  /** where the block sits on md+ screens */
  align: string;
  scrim: string;
  title: string;
  numeral: string;
  numeralStyle: CSSProperties;
  tagline: string;
  eyebrow: string;
}

const LOOKS: Record<DayChapter["id"], Look> = {
  day1: {
    size: "text-[clamp(2.5rem,min(8.4vw,17vh),8.6rem)]",
    inner: "md:items-end",
    align: "md:items-end md:justify-start md:text-right",
    scrim: "bg-gradient-to-b from-ink/75 via-ink/25 to-transparent md:bg-gradient-to-l md:from-ink/55 md:via-ink/10",
    title: "shade font-display fr-sharp font-bold tracking-[0.01em] text-bone",
    numeral: "font-display fr-sharp font-bold md:right-0",
    numeralStyle: { WebkitTextStroke: "2px #f0a050", color: "transparent" },
    tagline: "font-mono tracking-[0.42em] text-sand",
    eyebrow: "text-sand",
  },
  day2: {
    size: "text-[min(6.2vw,11vh)] md:text-[min(4.9vw,11vh)]",
    inner: "md:items-start",
    align: "md:items-start md:justify-end md:text-left",
    scrim: "bg-gradient-to-b from-ink/75 via-ink/25 to-transparent md:bg-gradient-to-t md:from-ink/80 md:via-ink/20",
    title:
      "font-wide font-extrabold tracking-tight text-bone [filter:drop-shadow(0_0_26px_rgb(255_60_142/0.55))_drop-shadow(0_2px_14px_rgb(0_0_0/0.6))]",
    numeral: "font-wide font-extrabold md:left-0",
    numeralStyle: { WebkitTextStroke: "2px #ff3c8e", color: "transparent" },
    tagline: "font-mono tracking-[0.42em] text-neon",
    eyebrow: "text-neon",
  },
  day3: {
    size: "text-[clamp(2.3rem,min(7.4vw,15vh),7.8rem)]",
    inner: "md:items-end",
    align: "md:items-end md:justify-start md:text-right",
    scrim: "bg-gradient-to-b from-ink/75 via-ink/25 to-transparent md:bg-gradient-to-l md:from-ink/60 md:via-ink/10",
    title: "shade font-display fr-soft font-semibold italic tracking-tight text-[#ffe3a3]",
    numeral: "font-display fr-soft font-semibold italic md:right-0",
    numeralStyle: { color: "rgb(255 180 59 / 0.2)", WebkitTextStroke: "1.5px #ffb43b" },
    tagline: "font-mono tracking-[0.4em] text-lantern",
    eyebrow: "text-lantern",
  },
};

const d = (n: number) => ({ ["--d" as string]: n }) as CSSProperties;

export function DayChapterView({ day, events, mode }: { day: DayChapter; events: FestEvent[]; mode: Mode }) {
  const look = LOOKS[day.id];
  const scroll = mode === "scroll";

  return (
    <div
      data-chapter={day.id}
      className={scroll ? "ch-root invisible absolute inset-0" : "relative min-h-[100svh]"}
      style={
        scroll
          ? undefined
          : {
              backgroundImage: `linear-gradient(rgb(5 3 10 / 0.35), rgb(5 3 10 / 0.55)), url(${day.art})`,
              backgroundSize: "cover",
              backgroundPosition: `${day.focus[0] * 100}% 50%`,
            }
      }
    >
      <div aria-hidden className={`pointer-events-none absolute inset-0 ${look.scrim}`} />
      <div
        className={`relative flex h-full min-h-[inherit] w-full flex-col items-start justify-start px-5 pb-10 pt-24 text-left sm:px-14 sm:pb-14 ${look.align}`}
      >
        <div className={`relative flex max-w-[58rem] flex-col items-start ${look.inner}`}>
          <span
            aria-hidden
            className={`ch-numeral pointer-events-none absolute -top-[0.4em] left-0 -z-10 select-none text-[clamp(7rem,26vw,24rem)] leading-none ${look.numeral}`}
            style={look.numeralStyle}
          >
            {day.numeral}
          </span>

          <p className={`ch-fade label legible ${look.eyebrow}`} style={d(0)}>
            Day {day.numeral} · {day.date}
          </p>
          <h2 className={`mt-4 leading-[0.92] ${look.size} ${look.title}`}>
            <SplitChars text={day.title} charClass="ch-char" />
          </h2>
          <p className={`ch-fade legible mt-5 text-[0.78rem] sm:text-sm ${look.tagline}`} style={d(1)}>
            {day.tagline}
          </p>
          <p
            className="ch-fade legible mt-5 hidden max-w-md text-[0.95rem] leading-relaxed text-bone/85 sm:block [@media(max-height:720px)]:hidden"
            style={d(2)}
          >
            {day.flavour}
          </p>
          <EventTeaser day={day} events={events} />
        </div>
      </div>
    </div>
  );
}
