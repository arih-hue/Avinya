"use client";

import { useEffect, useRef } from "react";
import { addTick, clamp } from "@/lib/engine";
import { DAYS, TOTAL } from "@/lib/chapters";
import { chapterProgress, evaluateVoyage } from "@/lib/voyage";
import { useCapabilities } from "@/hooks/use-capabilities";
import type { FestEvent } from "@/types/event";
import { DayChapterView } from "./DayChapterView";
import { SpaceChapterView } from "./SpaceChapterView";
import { ForegroundLayers } from "./ForegroundLayers";

/**
 * The voyage. A tall track holds one viewport-sized sticky stage; scrolling
 * through the track advances a timeline that is evaluated every frame
 * (see lib/voyage.ts). With reduced motion, or without WebGL, it degrades to
 * plain stacked sections on the art.
 */
export function Odyssey({ events }: { events: FestEvent[] }) {
  const track = useRef<HTMLElement>(null);
  const caps = useCapabilities();
  const mode = caps.known && (caps.reducedMotion || !caps.webgl) ? "static" : "scroll";

  useEffect(() => {
    if (!caps.known || mode !== "scroll") return;
    const el = track.current!;
    const chapters = Array.from(el.querySelectorAll<HTMLElement>("[data-chapter]"));
    let smooth = 0;
    let primed = false;

    return addTick((dt) => {
      const rect = el.getBoundingClientRect();
      const span = rect.height - window.innerHeight;
      const target = clamp(-rect.top / span) * TOTAL;
      // scrub smoothing: ease toward the scroll position instead of snapping to it
      if (!primed) {
        smooth = target;
        primed = true;
      } else {
        smooth += (target - smooth) * (1 - Math.exp(-dt * 6.5));
        if (Math.abs(target - smooth) < 0.0004) smooth = target;
      }
      evaluateVoyage(smooth);

      for (const c of chapters) {
        const { inP, outP } = chapterProgress(smooth, c.dataset.chapter!);
        c.style.setProperty("--in", inP.toFixed(4));
        c.style.setProperty("--out", outP.toFixed(4));
        c.style.visibility = inP > 0.001 && outP < 0.999 ? "visible" : "hidden";
      }
    });
  }, [caps.known, mode]);

  const k = caps.small ? 0.72 : 0.8;

  return (
    <section
      ref={track}
      id="journey-track"
      aria-label="The voyage: three days, three islands"
      style={mode === "scroll" ? { height: `calc(100svh * ${(1 + TOTAL * k).toFixed(3)})` } : undefined}
    >
      <div
        id="journey"
        data-mode={mode}
        className={mode === "scroll" ? "sticky top-0 h-[100svh] w-full overflow-hidden" : "relative"}
      >
        {mode === "scroll" && <ForegroundLayers />}
        <div className={mode === "scroll" ? "absolute inset-0 z-10" : "relative"}>
          {DAYS.map((d) => (
            <DayChapterView key={d.id} day={d} events={events} mode={mode} />
          ))}
          <SpaceChapterView mode={mode} />
        </div>
      </div>
    </section>
  );
}
