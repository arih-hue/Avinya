"use client";

import { useEffect, useRef } from "react";
import { addTick } from "@/lib/engine";
import { world } from "@/lib/world-store";

/** Sketchfab embed params for transparent, auto-playing, UI-less embeds */
const SF_PARAMS = [
  "autostart=1",
  "transparent=1",
  "autospin=0.15",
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

/**
 * The boat, seen from behind, drawn as a Sketchfab 3D embed. Position, scale,
 * heading and lift come from the shared `world` values.
 */
export function Boat() {
  const root = useRef<HTMLDivElement>(null);
  const turn = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current!;
    const inner = turn.current!;

    return addTick(() => {
      const W = window.innerWidth;
      const H = window.innerHeight;
      const u = W / 8.7; // pixels per scene unit
      const h = Math.min(0.42 * H, 0.245 * W) * (world.boatScale / 0.62);
      const w = h * (300 / 380);
      const x = W / 2 + world.boatX * u;
      const yWater = H * 0.89 + (-1.5 - world.boatY) * u - world.boatRise * u;

      el.style.width = `${w}px`;
      el.style.height = `${h}px`;
      el.style.transform = `translate3d(${x - w / 2}px, ${yWater - h * (352 / 380)}px, 0)`;
      el.style.visibility = world.boatVisible > 0.01 ? "visible" : "hidden";
      inner.style.transform = `perspective(900px) rotateY(${-world.boatYaw * 68}deg)`;
    });
  }, []);

  return (
    <div
      ref={root}
      aria-hidden
      className="pointer-events-none absolute left-0 top-0 will-change-transform"
    >
      {/* wake: foam plus two expanding ripples */}
      <div className="absolute left-1/2 top-[88%] h-[18%] w-[190%] -translate-x-1/2">
        <div className="absolute inset-0 rounded-[50%] bg-[radial-gradient(closest-side,rgb(255_255_255/0.28),transparent)]" />
        <div className="boat-ripple absolute inset-x-[20%] inset-y-[10%] rounded-[50%] border border-white/25" />
        <div className="boat-ripple absolute inset-x-[20%] inset-y-[10%] rounded-[50%] border border-white/20 [animation-delay:-2.2s]" />
      </div>

      <div ref={turn} className="h-full w-full">
        <div className="boat-bob h-full w-full">
          <iframe
            title="Sailing Ship"
            src={`https://sketchfab.com/models/415b3f931dc545dd9594367be37e5f50/embed?${SF_PARAMS}`}
            className="h-full w-full border-0"
            allow="autoplay; fullscreen; xr-spatial-tracking"
            loading="lazy"
          />
        </div>
      </div>
    </div>
  );
}
