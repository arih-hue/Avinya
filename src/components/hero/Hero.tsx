"use client";

import { useEffect, useRef, useState } from "react";
import { addTick, clamp } from "@/lib/engine";
import { dateLine, site } from "@/lib/site";
import { onReady } from "@/components/voyage3d/store";
import { useCapabilities } from "@/hooks/use-capabilities";
import { SplitChars } from "@/components/ui/SplitChars";

/** 12 March 2027, 09:00 IST */
const FEST_START = Date.UTC(2027, 2, 12, 3, 30);

function Countdown() {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, FEST_START - Date.now()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  const t = left ?? 0;
  const parts: [number, string][] = [
    [Math.floor(t / 864e5), "Days"],
    [Math.floor(t / 36e5) % 24, "Hrs"],
    [Math.floor(t / 6e4) % 60, "Min"],
    [Math.floor(t / 1e3) % 60, "Sec"],
  ];
  return (
    <div className="flex items-end gap-4 sm:gap-6" role="timer" aria-label="Time until AVINYA 2027 begins">
      {parts.map(([v, unit], i) => (
        <div key={unit} className="flex items-end gap-4 sm:gap-6">
          <div className="text-center">
            <span className="font-display fr-sharp block text-[clamp(1.7rem,3.4vw,2.8rem)] font-semibold leading-none tabular-nums text-bone">
              {left === null ? "--" : String(v).padStart(2, "0")}
            </span>
            <span className="label mt-2 block text-[0.58rem] text-bone/55">{unit}</span>
          </div>
          {i < parts.length - 1 && <span className="mb-6 h-6 w-px bg-bone/25" aria-hidden />}
        </div>
      ))}
    </div>
  );
}

export function Hero() {
  const root = useRef<HTMLElement>(null);
  const caps = useCapabilities();

  // the curtain lifts once the 3D world has drawn (or after 4s / without WebGL)
  useEffect(() => {
    if (!caps.known) return;
    const el = root.current!;
    if (caps.reducedMotion || !caps.webgl) {
      el.classList.add("hero-ready");
      return;
    }
    const lift = () => el.classList.add("hero-ready");
    const id = window.setTimeout(lift, 4000);
    const off = onReady(lift);
    return () => {
      window.clearTimeout(id);
      off();
    };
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
    <section ref={root} id="home" data-stage="hero" className="relative min-h-[100svh] overflow-hidden">
      {/* a low scrim so the type holds against the brightest part of the sunset */}
      <div aria-hidden data-hero-content className="hero-scrim pointer-events-none absolute inset-x-0 top-0 h-[60%] bg-gradient-to-b from-ink/55 via-ink/15 to-transparent" />
      <div aria-hidden data-hero-content className="hero-scrim scrim-fade-bottom pointer-events-none absolute inset-x-0 bottom-0 h-[42%] bg-gradient-to-t from-ink/70 to-transparent" />

      <div className="relative flex h-[100svh] flex-col justify-between px-5 pb-8 pt-24 sm:px-9 sm:pb-10">
        <div data-hero-content className="hero-scroll mt-[3vh] text-center">
          <p className="hero-fade label text-bone/80 legible" style={delay(0.9)}>
            {site.institute} · Techno-Cultural Festival
          </p>
          <h1 className="shade mt-4 sm:mt-5">
            <span className="block font-display fr-sharp text-[clamp(3.6rem,min(18vw,27vh),15rem)] font-semibold leading-[0.84] tracking-[0.04em] text-bone">
              <SplitChars text="AVINYA" charClass="hc" />
            </span>
            <span
              aria-hidden
              className="hero-fade font-display fr-soft -mt-[0.06em] block text-[clamp(2.2rem,min(7.5vw,12vh),6.6rem)] font-light italic leading-none text-transparent"
              style={{ ...delay(1.1), WebkitTextStroke: "1.5px #f3ead9" }}
            >
              2027
            </span>
            <span className="sr-only"> 2027. The voyage begins.</span>
          </h1>
          <p className="hero-tag font-mono mt-6 text-[0.7rem] uppercase tracking-[0.5em] text-bone/90 legible sm:mt-7 sm:text-sm">
            {site.tagline}
          </p>
        </div>

        <div data-hero-content className="hero-scroll flex flex-col items-center gap-8 sm:flex-row sm:items-end sm:justify-between">
          <div className="hero-fade space-y-1.5 text-center sm:text-left" style={delay(1.6)}>
            <p className="label text-bone legible">{dateLine}</p>
            <p className="label text-bone/65 legible">{site.institute}, Karnataka</p>
          </div>
          <div className="hero-fade legible" style={delay(1.8)}>
            <p className="label mb-3 text-center text-[0.6rem] text-ember sm:text-right">Setting sail in</p>
            <Countdown />
          </div>
          <a
            href="#about"
            className="hero-fade group hidden flex-col items-center gap-3 pb-1 text-bone/80 sm:flex"
            style={delay(2.1)}
            aria-label="Scroll to begin the journey"
          >
            <span className="label [writing-mode:vertical-rl]">Scroll to set sail</span>
            <span className="relative block h-14 w-px overflow-hidden bg-bone/25">
              <span className="absolute inset-x-0 top-0 block h-5 animate-[scroll-cue_1.8s_cubic-bezier(0.65,0,0.35,1)_infinite] bg-ember" />
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
