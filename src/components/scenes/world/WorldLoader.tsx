"use client";

import { useEffect, useState } from "react";
import { pointer } from "@/lib/world-store";
import { useCapabilities } from "@/hooks/use-capabilities";
import { WorldCanvas } from "./WorldCanvas";
import { AtmosphereCanvas } from "../ocean/AtmosphereCanvas";
import { Boat } from "../ocean/Boat";
import { SpaceLayer } from "../space/SpaceLayer";

/** Fixed full-viewport stage. Content scrolls over it; it sits behind everything. */
export function WorldLoader() {
  const caps = useCapabilities();
  const [mount, setMount] = useState(false);
  const [failed, setFailed] = useState(false);

  const enabled = caps.known && caps.webgl && !caps.reducedMotion && !failed;

  useEffect(() => {
    if (!enabled) return;
    // let the page paint first, then bring up the GPU work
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
    <div id="world-root" aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-0 h-[100lvh] bg-[#05030a]">
      {/* no WebGL, or reduced motion: a still sunset instead of the live ocean */}
      {caps.known && !enabled && (
        <div className="absolute inset-0 bg-[radial-gradient(120%_70%_at_58%_58%,#ffd9a3_0%,#ff7d45_20%,#7a2f4a_46%,#241846_74%,#0a0a1e_100%)]" />
      )}
      {mount && enabled && (
        <>
          <WorldCanvas quality={caps.quality} onReady={() => {}} onFail={() => setFailed(true)} />
          <SpaceLayer />
          <Boat />
          <AtmosphereCanvas count={caps.quality === "high" ? 520 : 240} />
        </>
      )}
    </div>
  );
}
