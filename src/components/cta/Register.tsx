"use client";

import { useEffect, type CSSProperties } from "react";
import { addTick, clamp } from "@/lib/engine";
import { useInView } from "@/hooks/use-in-view";
import { dateLine, site } from "@/lib/site";
import { Button } from "@/components/ui/Button";
import { SplitChars } from "@/components/ui/SplitChars";

const MARQUEE = Array.from({ length: 6 }, () => `AVINYA 2027 — ${site.dates.start}·${site.dates.end} ${site.dates.month} —`);
const rd = (n: number) => ({ ["--rd" as string]: n }) as CSSProperties;

export function Register() {
  const root = useInView<HTMLElement>(0.3);

  // the giant background lettering slides sideways as the section passes
  useEffect(() => {
    const el = root.current!;
    let last = -1;
    return addTick(() => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      const p = clamp((window.innerHeight - r.top) / (window.innerHeight + r.height));
      if (Math.abs(p - last) < 0.001) return;
      last = p;
      el.style.setProperty("--mq", p.toFixed(4));
    });
  }, [root]);

  return (
    <section
      ref={root}
      id="register"
      aria-labelledby="register-title"
      className="relative isolate overflow-hidden bg-ink px-5 py-32 sm:px-14 sm:py-48"
    >
      {/* the voyage's dusk, reduced to a gradient horizon */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(120%_80%_at_50%_115%,#ff7d45_0%,#c43b6a_28%,#3a1b5c_55%,#05030a_80%)]"
      />
      <div aria-hidden className="absolute inset-x-0 top-1/2 -z-10 overflow-hidden opacity-[0.07]">
        <div className="marquee font-display fr-sharp flex w-max whitespace-nowrap text-[clamp(5rem,16vw,15rem)] font-semibold leading-none">
          {[...MARQUEE, ...MARQUEE].map((t, i) => (
            <span key={i} className="pr-12">
              {t}
            </span>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-6xl text-center">
        <p className="reveal label text-bone/80" style={rd(0)}>
          {dateLine} · {site.institute}
        </p>
        <h2
          id="register-title"
          className="font-display fr-sharp mt-8 text-[clamp(2.6rem,9.5vw,8.6rem)] font-semibold leading-[0.92] tracking-tight"
        >
          <SplitChars text="THE BOAT IS WAITING" charClass="rv-char" />
        </h2>
        <p
          className="reveal font-display fr-soft mx-auto mt-8 max-w-xl text-[clamp(1.1rem,2vw,1.5rem)] font-light italic leading-snug text-bone/85"
          style={rd(3)}
        >
          Three islands, three days, one voyage. Take your place aboard.
        </p>
        <div className="reveal mt-12 flex flex-col items-center gap-5" style={rd(4)}>
          {site.registrationUrl ? (
            <Button href={site.registrationUrl} external accent="#f3ead9" className="!px-10 !py-5 text-[0.8rem]">
              Register for AVINYA 2027
            </Button>
          ) : (
            <>
              <Button disabled className="!px-10 !py-5 text-[0.8rem]">
                Registration opening soon
              </Button>
              <p className="label text-[0.64rem] text-bone/60">The registration link will be announced here.</p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
