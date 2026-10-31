"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { pointer } from "@/lib/world-store";
import { useCapabilities } from "@/hooks/use-capabilities";

// The whole WebGL stack is a separate chunk; it never blocks first paint.
const World = dynamic(() => import("./World"), { ssr: false });

/** Fixed full-viewport stage. Content scrolls over it; it sits behind everything. */
export function WorldLoader() {
  const caps = useCapabilities();
  const [mount, setMount] = useState(false);

  const enabled = caps.known && caps.webgl && !caps.reducedMotion;

  useEffect(() => {
    if (!enabled) return;
    const idle = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: object) => number }).requestIdleCallback;
    const id = idle ? idle(() => setMount(true), { timeout: 800 }) : window.setTimeout(() => setMount(true), 120);
    return () => {
      if (!idle) window.clearTimeout(id);
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    const move = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [enabled]);

  return (
    <div
      id="world-root"
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[100lvh] bg-[#05030a]"
    >
      {mount && <World quality={caps.quality} />}
    </div>
  );
}
