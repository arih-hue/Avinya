"use client";

import { useEffect, useRef } from "react";
import { addTick, clamp } from "@/lib/engine";
import { voyage } from "@/components/voyage3d/store";
import { useInView } from "@/hooks/use-in-view";
import { SplitChars } from "@/components/ui/SplitChars";

/** The climb from the last island to orbit, with a live altitude readout. */
export function Ascent() {
  const root = useInView<HTMLElement>(0.3);
  const alt = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let last = -1;
    return addTick(() => {
      // stage 4 (carnival) → 6 (orbit) maps to sea level → 408 km
      const km = Math.round(clamp((voyage.smooth - 4) / 2) ** 2 * 408);
      if (km === last || !alt.current) return;
      last = km;
      alt.current.textContent = String(km).padStart(3, "0");
    });
  }, []);

  return (
    <section ref={root} data-stage="ascent" aria-label="The ascent" className="relative flex min-h-[140svh] items-center justify-center px-5 text-center">
      <div className="sticky top-1/3">
        <p className="reveal label text-[#8fd0ff] legible">Leaving the water behind</p>
        <p className="font-display fr-soft legible mt-6 text-[clamp(2.4rem,7vw,6.4rem)] font-light italic leading-[1] text-bone">
          <SplitChars text="Next stop, orbit." charClass="rv-char" />
        </p>
        <p className="reveal label mt-10 text-bone/70 legible" style={{ ["--rd" as string]: 3 } as React.CSSProperties}>
          Altitude <span ref={alt} className="font-mono tabular-nums text-bone">000</span> km
        </p>
      </div>
    </section>
  );
}
