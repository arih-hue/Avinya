"use client";

import type { CSSProperties } from "react";
import { site } from "@/lib/site";
import { useInView } from "@/hooks/use-in-view";
import { Button } from "@/components/ui/Button";
import { SplitChars } from "@/components/ui/SplitChars";

const rd = (n: number) => ({ ["--rd" as string]: n }) as CSSProperties;

/** Hack2Future: the copy on the left, the astronaut and planet in the 3D scene on the right. */
export function SpaceChapterView() {
  const inner = useInView<HTMLDivElement>(0.35);
  return (
    <section id="hack2future" data-stage="space" aria-labelledby="h2f-title" className="relative min-h-[170svh]">
      <div ref={inner} className="sticky top-0 flex min-h-[100svh] items-center px-5 py-24 sm:px-14">
        <div aria-hidden className="scrim-fade pointer-events-none absolute inset-0 bg-gradient-to-t from-void/80 via-transparent to-transparent md:bg-gradient-to-r md:from-void/80 md:via-void/20" />
        <div className="relative max-w-[44rem] max-md:mt-auto">
          <p className="reveal label legible flex items-center gap-3 text-[#8fd0ff]" style={rd(0)}>
            <span className="h-px w-8 bg-current" aria-hidden />
            The Space Expedition · Flagship Hackathon
          </p>
          <h2 id="h2f-title" className="font-wide shade mt-5 text-[6.9vw] md:text-[min(5.4vw,13vh)] font-extrabold leading-[0.92] tracking-tight text-bone">
            <SplitChars text="HACK2FUTURE" charClass="rv-char" />
          </h2>
          <p className="reveal font-display fr-soft legible mt-6 text-[clamp(1.3rem,3vw,2.6rem)] font-light italic leading-tight text-[#cfe6ff]" style={rd(2)}>
            Build what doesn’t exist yet.
          </p>
          <p className="reveal legible mt-5 max-w-md text-[0.98rem] leading-relaxed text-bone/80" style={rd(3)}>
            The flagship national-level hackathon of IIIT Dharwad. Teams, mentors and industry problem statements, at the
            edge of the atmosphere.
          </p>
          <div className="reveal mt-9" style={rd(4)}>
            <Button href={site.hack2future.url} external accent="#8fd0ff">
              Explore Hack2Future
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
