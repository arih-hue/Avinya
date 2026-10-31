"use client";

import type { CSSProperties } from "react";
import { site } from "@/lib/site";
import { Button } from "@/components/ui/Button";
import { SplitChars } from "@/components/ui/SplitChars";

const d = (n: number) => ({ ["--d" as string]: n }) as CSSProperties;

export function SpaceChapterView({ mode }: { mode: "scroll" | "static" }) {
  const scroll = mode === "scroll";
  return (
    <div
      data-chapter="hack2future"
      id="hack2future"
      className={scroll ? "ch-root invisible absolute inset-0" : "relative min-h-[100svh] bg-void"}
    >
      {/* only the static layout needs a scrim; in the pinned scene space is already dark */}
      {!scroll && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-void/80 via-void/25 to-transparent"
        />
      )}
      <div className="relative flex h-full min-h-[inherit] w-full flex-col items-start justify-center px-5 pb-16 pt-28 max-md:justify-end sm:px-14">
        <div className="max-w-[72rem]">
          <p className="ch-fade label legible text-[#8fd0ff]" style={d(0)}>
            The Space Expedition · Flagship Hackathon
          </p>
          <h2 className="font-wide shade mt-5 text-[min(6.3vw,15vh)] font-extrabold leading-[0.92] tracking-tight text-bone md:text-[min(5.9vw,15vh)]">
            <SplitChars text="HACK2FUTURE" charClass="ch-char" />
          </h2>
          <p
            className="ch-fade font-display fr-soft legible mt-6 text-[clamp(1.3rem,3vw,2.6rem)] font-light italic leading-tight text-[#cfe6ff]"
            style={d(1)}
          >
            Build what doesn’t exist yet.
          </p>
          <p className="ch-fade legible mt-5 max-w-md text-[0.98rem] leading-relaxed text-bone/80" style={d(2)}>
            The flagship national-level hackathon of IIIT Dharwad.
          </p>
          <div className="ch-fade mt-9" style={d(3)}>
            <Button href={site.hack2future.url} external accent="#8fd0ff">
              Explore Hack2Future
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
