"use client";

import { useEffect, useState } from "react";
import { scrollToDestination, type Destination } from "@/lib/scroll";

const LINKS: { label: string; href: string; dest: Destination }[] = [
  { label: "Home", href: "#home", dest: "home" },
  { label: "The Journey", href: "#journey", dest: "day1" },
  { label: "Events", href: "#events", dest: "events" },
  { label: "Hack2Future", href: "#hack2future", dest: "space" },
  { label: "Register", href: "#register", dest: "register" },
];

export function Nav() {
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);

  // transparent over the voyage; a blurred backing once opaque content scrolls beneath it
  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      // static (no pin) layouts scroll content under the nav straight away
      const staticMode = document.getElementById("journey")?.dataset.mode === "static";
      const el = document.getElementById("mission-log");
      setSolid(staticMode ? window.scrollY > 40 : !!el && el.getBoundingClientRect().top < 64);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    check();
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  const go = (dest: Destination) => (e: React.MouseEvent) => {
    e.preventDefault();
    const wasOpen = open;
    setOpen(false);
    // let the menu close and the page unlock before measuring
    window.setTimeout(() => scrollToDestination(dest), wasOpen ? 350 : 0);
  };

  return (
    <>
      <header
        className={`nav-in fixed inset-x-0 top-0 z-50 flex items-center justify-between px-5 py-5 transition-[background-color,backdrop-filter,padding] duration-500 sm:px-9 sm:py-7 ${
          solid ? "bg-ink/70 backdrop-blur-md sm:py-4" : ""
        }`}
      >
        <a
          href="#home"
          onClick={go("home")}
          className="font-display fr-sharp text-xl font-semibold tracking-[0.18em] text-bone legible"
          aria-label="AVINYA 2027, back to top"
        >
          AVINYA<span className="ml-2 text-ember">’27</span>
        </a>

        <nav aria-label="Primary" className="hidden items-center gap-9 md:flex">
          {LINKS.map((l) =>
            l.dest === "register" ? (
              <a
                key={l.href}
                href={l.href}
                onClick={go(l.dest)}
                className="label border border-bone/70 px-5 py-2.5 text-bone transition-colors duration-200 hover:bg-bone hover:text-ink"
              >
                {l.label}
              </a>
            ) : (
              <a
                key={l.href}
                href={l.href}
                onClick={go(l.dest)}
                className="label group relative py-1 text-bone/80 transition-colors duration-200 legible hover:text-bone"
              >
                {l.label}
                <span className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-ember transition-transform duration-300 group-hover:scale-x-100" />
              </a>
            ),
          )}
        </nav>

        <button
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="relative z-[60] flex h-11 w-11 items-center justify-center md:hidden"
        >
          <span className="relative block h-3 w-7">
            <span
              className={`absolute left-0 top-0 h-px w-full bg-bone transition-transform duration-300 ${
                open ? "translate-y-[6px] rotate-45" : ""
              }`}
            />
            <span
              className={`absolute bottom-0 left-0 h-px w-full bg-bone transition-transform duration-300 ${
                open ? "-translate-y-[5px] -rotate-45" : ""
              }`}
            />
          </span>
        </button>
      </header>

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        aria-hidden={!open}
        className={`fixed inset-0 z-[55] flex flex-col justify-center bg-ink/95 px-8 backdrop-blur-md transition-[clip-path,visibility] duration-[600ms] ease-[cubic-bezier(0.76,0,0.24,1)] md:hidden ${
          open ? "visible [clip-path:circle(150%_at_92%_4%)]" : "invisible [clip-path:circle(0%_at_92%_4%)]"
        }`}
      >
        <ul className="space-y-5">
          {LINKS.map((l, i) => (
            <li
              key={l.href}
              className={`transition-[opacity,transform] duration-500 ${open ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"}`}
              style={{ transitionDelay: open ? `${250 + i * 70}ms` : "0ms" }}
            >
              <a
                href={l.href}
                onClick={go(l.dest)}
                tabIndex={open ? 0 : -1}
                className="font-display fr-sharp text-5xl font-semibold tracking-tight text-bone"
              >
                <span className="label mr-4 align-middle text-ember">0{i + 1}</span>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <p className="label mt-14 text-bone/50">12 — 14 March 2027 · IIIT Dharwad</p>
      </div>
    </>
  );
}
