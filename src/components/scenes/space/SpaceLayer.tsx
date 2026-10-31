"use client";

import { useEffect, useRef } from "react";
import { addTick, clamp } from "@/lib/engine";
import { world } from "@/lib/world-store";

/** Sketchfab embed params for transparent, auto-playing, UI-less embeds */
const SF_PARAMS = [
  "autostart=1",
  "transparent=1",
  "ui_controls=0",
  "ui_infos=0",
  "ui_stop=0",
  "ui_watermark=0",
  "ui_help=0",
  "ui_settings=0",
  "ui_inspector=0",
  "ui_vr=0",
  "ui_fullscreen=0",
  "ui_annotations=0",
  "scrollwheel=0",
  "dnt=1",
].join("&");

/** Space-only actors, revealed by `world.space`. Uses Sketchfab 3D embeds. */
export function SpaceLayer() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    return addTick(() => {
      const s = world.space;
      el.style.visibility = s > 0.04 ? "visible" : "hidden";
      el.style.setProperty("--astro", String(clamp((s - 0.5) / 0.5)));
      el.style.setProperty("--station", String(clamp((s - 0.4) / 0.6)));
    });
  }, []);

  return (
    <div
      ref={root}
      aria-hidden
      className="pointer-events-none absolute inset-0 invisible overflow-hidden [--astro:0] [--station:0]"
    >
      {/* Hubble Space Telescope — replaces the old SVG station */}
      <div
        className="absolute left-[30%] top-[2%] w-[min(22vw,230px)] max-md:left-[2%] max-md:w-[34vw]"
        style={{ opacity: "var(--station)", transform: "scale(calc(0.7 + var(--station) * 0.3))" }}
      >
        <div className="space-spin" style={{ aspectRatio: "1 / 1.18" }}>
          <iframe
            title="Hubble Space Telescope"
            src={`https://sketchfab.com/models/b34c8792d9814f3f8d956199e7a9ed3e/embed?${SF_PARAMS}&autospin=0.2`}
            className="h-full w-full border-0"
            allow="autoplay; fullscreen; xr-spatial-tracking"
            loading="lazy"
          />
        </div>
      </div>

      {/* Walking astronaut — replaces the old SVG astronaut */}
      <div
        className="absolute right-[7%] top-[9%] w-[min(20vw,260px)] max-md:right-[4%] max-md:top-[14%] max-md:w-[40vw]"
        style={{ opacity: "var(--astro)", transform: "scale(calc(0.3 + var(--astro) * 0.7))" }}
      >
        <div className="astro-float" style={{ aspectRatio: "1 / 1.45" }}>
          <iframe
            title="Walking Astronaut"
            src={`https://sketchfab.com/models/d2e3c51be43e43a7934e7bc44b78a1cc/embed?${SF_PARAMS}&autospin=0`}
            className="h-full w-full border-0"
            allow="autoplay; fullscreen; xr-spatial-tracking"
            loading="lazy"
          />
        </div>
      </div>

      {/* LAC Fighter craft crossing the sky — replaces the old SVG craft */}
      <div
        className="space-craft absolute left-0 top-[5%] w-[min(14vw,170px)] max-md:w-[26vw]"
        style={{ opacity: "var(--station)" }}
      >
        <div style={{ aspectRatio: "200 / 70" }}>
          <iframe
            title="LAC - Light Assault Craft"
            src={`https://sketchfab.com/models/6b2dad49711b459287794b05f916c024/embed?${SF_PARAMS}&autospin=0.4`}
            className="h-full w-full border-0"
            allow="autoplay; fullscreen; xr-spatial-tracking"
            loading="lazy"
          />
        </div>
      </div>
    </div>
  );
}
