"use client";

import { useEffect, useRef } from "react";
import { addTick } from "@/lib/engine";
import { DAYS } from "@/lib/chapters";
import { world, pointer } from "@/lib/world-store";

/**
 * Luma-keyed silhouettes (palms, rocks, pier) layered above the WebGL canvas
 * so they pass in front of the boat. Transforms are read from the shared
 * world values each frame, so the scroll timeline drives them directly.
 */
export function ForegroundLayers() {
  const refs = useRef<(HTMLImageElement | null)[]>([]);

  useEffect(
    () =>
      addTick(() => {
        const px = -pointer.x * 14;
        const py = -pointer.y * 8;
        const layers = [
          { op: world.fg1Op, x: world.fg1X, z: world.p1Zoom },
          { op: world.fg2Op, x: world.fg2X, z: world.p2Zoom },
          { op: world.fg3Op, x: world.fg3X, z: world.p3Zoom },
        ];
        layers.forEach((l, i) => {
          const el = refs.current[i];
          if (!el) return;
          el.style.opacity = String(l.op);
          el.style.visibility = l.op > 0.001 ? "visible" : "hidden";
          el.style.transform = `translate3d(calc(${l.x}% + ${px}px), ${py}px, 0) scale(${l.z})`;
        });
      }),
    [],
  );

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-[5]">
      {DAYS.map((d, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={d.id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          src={d.art.replace(".webp", "-fg.webp")}
          alt=""
          decoding="async"
          loading="lazy"
          className="invisible absolute inset-0 h-full w-full will-change-transform"
          style={{ objectFit: "cover", objectPosition: `${d.focus[0] * 100}% ${d.focus[1] * 100}%` }}
        />
      ))}
    </div>
  );
}
