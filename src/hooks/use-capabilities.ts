"use client";

import { useEffect, useState } from "react";

export interface Capabilities {
  /** false until the first client effect, so SSR and first paint agree */
  known: boolean;
  reducedMotion: boolean;
  webgl: boolean;
  coarse: boolean;
  /** viewport narrower than a tablet */
  small: boolean;
  quality: "high" | "low";
}

const initial: Capabilities = {
  known: false,
  reducedMotion: false,
  webgl: true,
  coarse: false,
  small: false,
  quality: "high",
};

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function useCapabilities(): Capabilities {
  const [caps, setCaps] = useState(initial);

  useEffect(() => {
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarse = window.matchMedia("(pointer: coarse)");
    const small = window.matchMedia("(max-width: 820px)");
    const nav = navigator as Navigator & { deviceMemory?: number };
    const lowEnd = (nav.deviceMemory ?? 8) <= 4 || (navigator.hardwareConcurrency ?? 8) <= 4;
    const gl = hasWebGL();

    const read = () =>
      setCaps({
        known: true,
        reducedMotion: rm.matches,
        webgl: gl,
        coarse: coarse.matches,
        small: small.matches,
        quality: small.matches || coarse.matches || lowEnd ? "low" : "high",
      });
    read();
    rm.addEventListener("change", read);
    small.addEventListener("change", read);
    return () => {
      rm.removeEventListener("change", read);
      small.removeEventListener("change", read);
    };
  }, []);

  return caps;
}
