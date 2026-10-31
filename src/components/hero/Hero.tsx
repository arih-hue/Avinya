"use client";

import { useEffect, useRef } from "react";
import { addTick, clamp } from "@/lib/engine";
import { world } from "@/lib/world-store";
import { dateLine, site } from "@/lib/site";
import { useCapabilities } from "@/hooks/use-capabilities";
import { SplitChars } from "@/components/ui/SplitChars";

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const caps = useCapabilities();

  // entrance: the curtain lifts once the WebGL world is up (or after 3.5s / without WebGL)
  useEffect(() => {
    if (!caps.known) return;
    const el = root.current!;
    if (caps.reducedMotion || !caps.webgl) {
      world.intro = 1;
      world.push = 0;
      el.classList.add("hero-ready");
      return;
    }
    const t0 = performance.now();
    let started = false;
    let t = 0;
    return addTick((dt) => {
      if (!started) {
        if (!world.ready && performance.now() - t0 < 3500) return;
        started = true;
        el.classList.add("hero-ready");
      }
      t += dt;
      world.intro = easeOut(clamp(t / 2.6));
      world.push = 0.12 * (1 - easeOut(clamp(t / 6)));
    });
  }, [caps.known, caps.reducedMotion, caps.webgl]);

  // the title block drifts up and fades as you scroll away from it
  useEffect(() => {
    const blocks = Array.from(root.current!.querySelectorAll<HTMLElement>("[data-hero-content]"));
    let last = -1;
    return addTick(() => {
      const p = clamp(window.scrollY / (window.innerHeight * 0.75));
      if (p === last) return;
      last = p;
      blocks.forEach((b) => b.style.setProperty("--hp", p.toFixed(4)));
    });
  }, []);

  const delay = (s: number) => ({ ["--delay" as string]: `${s}s` }) as React.CSSProperties;

  return (
    <section ref={root} id="home" className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden">
      <div className="flex h-[100svh] flex-col justify-between px-5 pb-8 pt-24 sm:px-9 sm:pb-10">
        <div data-hero-content className="hero-scroll mt-[2vh]">
          <p className="hero-fade label text-bone/75 legible" style={delay(2.5)}>
            {site.institute} · Techno-Cultural Festival
          </p>

          <h1 className="shade mt-4 sm:mt-5">
            <span className="block font-display fr-sharp text-[clamp(3.4rem,min(16vw,25vh),13.5rem)] font-semibold leading-[0.86] tracking-[0.02em] text-bone">
              <SplitChars text="AVINYA" charClass="hc" />
            </span>
            <span
              aria-hidden
              className="hero-fade font-display fr-soft -mt-[0.02em] ml-[0.04em] block text-[clamp(2.4rem,min(8vw,13vh),7rem)] font-light italic leading-none text-transparent"
              style={{ ...delay(1.7), WebkitTextStroke: "1.5px #f3ead9" }}
            >
              2027
            </span>
            <span className="sr-only"> 2027. The voyage begins.</span>
          </h1>

          <p className="hero-tag font-mono mt-6 text-[0.7rem] uppercase tracking-[0.5em] text-bone/90 legible sm:mt-8 sm:text-sm">
            {site.tagline}
          </p>
        </div>

        <div className="flex items-end justify-between gap-6">
          <div data-hero-content className="hero-scroll space-y-1.5">
            <p className="hero-fade label text-bone legible" style={delay(2.5)}>
              {dateLine}
            </p>
            <p className="hero-fade label text-bone/70 legible" style={delay(2.65)}>
              {site.institute}
            </p>
          </div>

          <a
            href="#about"
            className="hero-fade group flex flex-col items-center gap-3 pb-1 text-bone/80"
            style={delay(3.1)}
            aria-label="Scroll to begin the journey"
          >
            <span className="label hidden sm:block [writing-mode:vertical-rl]">Scroll to set sail</span>
            <span className="relative block h-14 w-px overflow-hidden bg-bone/25">
              <span className="absolute inset-x-0 top-0 block h-5 animate-[scroll-cue_1.8s_cubic-bezier(0.65,0,0.35,1)_infinite] bg-ember" />
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
