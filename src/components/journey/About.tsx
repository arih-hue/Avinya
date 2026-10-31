"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { addTick, clamp } from "@/lib/engine";

const TEXT =
  "AVINYA is the techno-cultural festival of IIIT Dharwad. Three days. Three islands. One voyage, and the boat is already moving.";

export function About() {
  const root = useRef<HTMLElement>(null);
  const words = TEXT.split(" ");

  // words light up one by one as the section scrolls through the viewport
  useEffect(() => {
    const el = root.current!;
    let last = -1;
    return addTick(() => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      const p = clamp((window.innerHeight * 0.65 - r.top) / (r.height * 0.55));
      if (Math.abs(p - last) < 0.002) return;
      last = p;
      el.style.setProperty("--ab", p.toFixed(4));
    });
  }, []);

  return (
    <section ref={root} id="about" className="relative flex min-h-[100svh] items-center px-5 py-32 sm:px-14">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-ink/45 to-ink/20" />
      <div className="relative max-w-5xl">
        <p className="label mb-8 text-ember">The Festival</p>
        <p className="font-display fr-soft legible text-[clamp(2rem,5.4vw,5.2rem)] font-light leading-[1.06] text-bone">
          <span className="sr-only">{TEXT}</span>
          <span aria-hidden>
            {words.map((w, i) => (
              <span key={i} className="ab-word" style={{ ["--i" as string]: i, ["--n" as string]: words.length } as CSSProperties}>
                {w}{" "}
              </span>
            ))}
          </span>
        </p>
        <p className="label mt-12 text-bone/60">Keep scrolling to follow it</p>
      </div>
    </section>
  );
}
