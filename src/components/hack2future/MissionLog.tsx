"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { addTick, clamp } from "@/lib/engine";
import { site } from "@/lib/site";
import { useInView } from "@/hooks/use-in-view";
import { Button } from "@/components/ui/Button";

/**
 * Only facts confirmed on hack2future.iiitdwd.ac.in. Those figures belong to the
 * 2026 edition and are labelled that way; nothing is claimed for 2027.
 */
const LAST_MISSION = [
  { value: 36, suffix: "hrs", label: "National-level innovation sprint" },
  { value: 500, suffix: "+", label: "Teams applied" },
  { value: 60, suffix: "", label: "Finalist teams invited" },
  { value: 5, suffix: "", label: "Industry problem statements" },
];

const PRIZES = [
  { place: "1st", amount: "₹50,000" },
  { place: "2nd", amount: "₹30,000" },
  { place: "3rd", amount: "₹20,000" },
];

/** Counts up once, the first time it scrolls into view. Shows the real value without JS. */
function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.textContent = "0";
    let stop: (() => void) | null = null;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        let t = 0;
        stop = addTick((dt) => {
          t += dt / 1.8;
          const v = 1 - Math.pow(1 - clamp(t), 4);
          el.textContent = String(Math.round(value * v));
          if (t >= 1) stop?.();
        });
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      stop?.();
    };
  }, [value]);
  return <span ref={ref}>{value}</span>;
}

const rd = (n: number) => ({ ["--rd" as string]: n }) as CSSProperties;

export function MissionLog() {
  const root = useInView<HTMLElement>(0.15);

  return (
    <section
      ref={root}
      id="mission-log"
      aria-labelledby="mission-title"
      className="relative px-5 pb-24 pt-28 sm:px-14 sm:pb-32 sm:pt-40"
    >
      <div aria-hidden className="scrim-fade-top pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-void/70 to-void/90" />
      <div className="relative mx-auto grid max-w-7xl gap-16 lg:grid-cols-[1fr_1.15fr] lg:gap-24">
        <div>
          <p className="reveal label text-[#8fd0ff]" style={rd(0)}>
            Mission Log
          </p>
          <h2
            id="mission-title"
            className="reveal font-wide mt-5 text-[clamp(2rem,5.4vw,4.6rem)] font-extrabold leading-[0.98] tracking-tight"
            style={rd(1)}
          >
            Last mission,
            <br />
            <span className="font-display fr-soft font-light italic text-[#cfe6ff]">on the record.</span>
          </h2>
          <p className="reveal mt-7 max-w-md leading-relaxed text-bone/75" style={rd(2)}>
            Hack2Future is IIIT Dharwad’s flagship hackathon, a 36-hour national-level sprint bridging academia and
            industry. Dates, tracks and prizes for the 2027 mission have not been announced yet. Here is how the last
            one went.
          </p>
          <div className="reveal mt-9" style={rd(3)}>
            <Button href={site.hack2future.url} external accent="#8fd0ff">
              Explore Hack2Future
            </Button>
          </div>
        </div>

        <div className="reveal" style={rd(2)}>
          <p className="label mb-6 text-bone/50">Hack2Future 2026 · previous edition</p>
          <dl className="grid grid-cols-2 gap-px bg-bone/15">
            {LAST_MISSION.map((s) => (
              <div key={s.label} className="bg-void/80 p-6 sm:p-8">
                <dt className="sr-only">{s.label}</dt>
                <dd>
                  <span className="font-wide text-[clamp(2.4rem,5vw,4.2rem)] font-extrabold leading-none text-bone">
                    <CountUp value={s.value} />
                    {s.suffix && <span className="ml-1 text-[0.42em] font-bold tracking-wide text-bone/70">{s.suffix}</span>}
                  </span>
                  <span className="label mt-3 block text-[0.65rem] text-bone/55">{s.label}</span>
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-px bg-void/80 p-6 sm:p-8">
            <p className="label text-[0.65rem] text-bone/55">Top three prizes, 2026</p>
            <ul className="mt-5 grid grid-cols-3 gap-4">
              {PRIZES.map((p) => (
                <li key={p.place}>
                  <span className="font-mono text-xs text-[#8fd0ff]">{p.place}</span>
                  <span className="font-wide mt-1 block text-lg font-bold sm:text-2xl">{p.amount}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="mt-4 text-xs text-bone/45">
            Source: hack2future.iiitdwd.ac.in (2026 edition). 2027 details will be announced by the organisers.
          </p>
        </div>
      </div>
    </section>
  );
}
