"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { addTick, clamp } from "@/lib/engine";

const TEXT =
  "AVINYA is the techno-cultural festival of IIIT Dharwad. Three days. Three islands. One voyage, and the boat is already moving.";

const FACTS = [
  { value: "03", label: "Days at sea" },
  { value: "03", label: "Islands to land on" },
  { value: "01", label: "Hackathon in orbit" },
];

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
      const p = clamp((window.innerHeight * 0.7 - r.top) / (r.height * 0.5));
      if (Math.abs(p - last) < 0.002) return;
      last = p;
      el.style.setProperty("--ab", p.toFixed(4));
    });
  }, []);

  return (
    <section ref={root} id="about" data-stage="about" className="relative flex min-h-[150svh] items-center px-5 py-32 sm:px-14">
      <div aria-hidden className="scrim-fade pointer-events-none absolute inset-y-0 left-0 w-full bg-gradient-to-r from-ink/70 via-ink/30 to-transparent md:w-2/3" />
      <div className="relative max-w-4xl">
        <p className="label mb-8 flex items-center gap-4 text-ember">
          <span className="h-px w-10 bg-ember" aria-hidden />
          The Festival
        </p>
        <p className="font-display fr-soft legible text-[clamp(2rem,4.8vw,4.6rem)] font-light leading-[1.08] text-bone">
          <span className="sr-only">{TEXT}</span>
          <span aria-hidden>
            {words.map((w, i) => (
              <span key={i} className="ab-word" style={{ ["--i" as string]: i, ["--n" as string]: words.length } as CSSProperties}>
                {w}{" "}
              </span>
            ))}
          </span>
        </p>
        <dl className="mt-16 grid max-w-2xl grid-cols-3 gap-px border-t border-bone/20 pt-8">
          {FACTS.map((f) => (
            <div key={f.label}>
              <dt className="sr-only">{f.label}</dt>
              <dd>
                <span className="font-display fr-sharp block text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-none text-bone legible">
                  {f.value}
                </span>
                <span className="label mt-3 block text-[0.6rem] leading-relaxed text-bone/65 legible">{f.label}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
