"use client";

import { useEffect, useRef } from "react";
import { addTick } from "@/lib/engine";
import { useCapabilities } from "@/hooks/use-capabilities";

/** Desktop-only cursor: a precise dot plus a lagging ring that swells over interactive elements. */
export function Cursor() {
  const caps = useCapabilities();
  const enabled = caps.known && !caps.coarse && !caps.reducedMotion;
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled) return;
    document.documentElement.classList.add("has-cursor");
    const target = { x: -100, y: -100 };
    const d = { x: -100, y: -100 };
    const r = { x: -100, y: -100 };

    const move = (e: PointerEvent) => {
      target.x = e.clientX;
      target.y = e.clientY;
    };
    const over = (e: PointerEvent) => {
      const t = e.target as Element | null;
      const active = !!t?.closest("a, button, [data-cursor], input, select, textarea, [role='button']");
      dot.current?.setAttribute("data-active", String(active));
      ring.current?.setAttribute("data-active", String(active));
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerover", over, { passive: true });

    const off = addTick((dt) => {
      const kd = 1 - Math.exp(-dt * 40);
      const kr = 1 - Math.exp(-dt * 11);
      d.x += (target.x - d.x) * kd;
      d.y += (target.y - d.y) * kd;
      r.x += (target.x - r.x) * kr;
      r.y += (target.y - r.y) * kr;
      if (dot.current) dot.current.style.transform = `translate3d(${d.x}px, ${d.y}px, 0)`;
      if (ring.current) ring.current.style.transform = `translate3d(${r.x}px, ${r.y}px, 0)`;
    });

    return () => {
      off();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
      document.documentElement.classList.remove("has-cursor");
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[100] mix-blend-difference">
      <div ref={dot} className="absolute left-0 top-0 will-change-transform">
        <div className="-ml-[3px] -mt-[3px] h-[6px] w-[6px] rounded-full bg-white transition-transform duration-150 [[data-active=true]>&]:scale-0" />
      </div>
      <div ref={ring} className="absolute left-0 top-0 will-change-transform">
        <div className="-ml-[22px] -mt-[22px] h-11 w-11 rounded-full border border-white opacity-70 transition-[transform,opacity] duration-300 [[data-active=true]>&]:scale-[1.55] [[data-active=true]>&]:opacity-100" />
      </div>
    </div>
  );
}
