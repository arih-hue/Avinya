"use client";

import { useEffect, useRef } from "react";
import { addTick } from "@/lib/engine";
import { world } from "@/lib/world-store";

type RGB = [number, number, number];

// burst centre (NDC-ish, right/upper sky), period, time offset, colour
const BURSTS: { cx: number; cy: number; period: number; offset: number; color: RGB }[] = [
  { cx: 0.5, cy: 0.52, period: 7.2, offset: 0.0, color: [255, 203, 71] },
  { cx: 0.78, cy: 0.68, period: 6.4, offset: 1.9, color: [255, 74, 58] },
  { cx: 0.9, cy: 0.34, period: 8.1, offset: 3.4, color: [255, 241, 208] },
  { cx: 0.62, cy: 0.82, period: 7.7, offset: 5.0, color: [255, 154, 46] },
  { cx: 0.36, cy: 0.7, period: 9.0, offset: 6.3, color: [255, 224, 138] },
  { cx: 0.84, cy: 0.55, period: 6.9, offset: 4.2, color: [255, 90, 74] },
];
const PER_BURST = 70;
const LIFE = 2.6;

const spriteCache = new Map<string, HTMLCanvasElement>();
function sprite([r, g, b]: RGB) {
  const key = `${r},${g},${b}`;
  let c = spriteCache.get(key);
  if (!c) {
    c = document.createElement("canvas");
    c.width = c.height = 48;
    const x = c.getContext("2d")!;
    const grad = x.createRadialGradient(24, 24, 0, 24, 24, 24);
    grad.addColorStop(0, `rgba(${r},${g},${b},1)`);
    grad.addColorStop(0.35, `rgba(${r},${g},${b},0.45)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = grad;
    x.fillRect(0, 0, 48, 48);
    spriteCache.set(key, c);
  }
  return c;
}

const frac = (v: number) => v - Math.floor(v);

/**
 * Soft particles drawn with Canvas 2D: wind-blown dust (Day 1), neon motes
 * (Day 2), lantern embers that become stars (Day 3 → space) and fireworks.
 */
export function AtmosphereCanvas({ count }: { count: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let W = 1;
    let H = 1;
    const resize = () => {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    // particle seeds: x, y, z, kind-and-threshold
    const seeds = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      z: Math.random(),
      w: Math.random(),
    }));
    const fw = BURSTS.flatMap((b, bi) =>
      Array.from({ length: PER_BURST }, (_, i) => {
        const ang = Math.random() * Math.PI * 2;
        const ring = i % 3 === 0 ? 1 : 0.45 + Math.random() * 0.55;
        return {
          bi,
          dx: Math.cos(ang) * ring,
          dy: Math.sin(ang) * ring,
          speed: 0.22 + Math.random() * 0.12,
          seed: Math.random(),
          size: 5 + Math.random() * 6,
        };
      }),
    );

    const dust = sprite([242, 140, 56]);
    const pink = sprite([255, 30, 128]);
    const cyan = sprite([26, 204, 255]);
    let t = 0;
    let wasEmpty = false;

    const off = addTick((dt) => {
      t += dt;
      const { dust: wd, neon: wn, ember: we, emberToStar: star, fireworks: wf } = world;
      if (wd + wn + we + wf < 0.01) {
        if (!wasEmpty) ctx.clearRect(0, 0, W, H);
        wasEmpty = true;
        return;
      }
      wasEmpty = false;
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";

      for (const p of seeds) {
        const kind = Math.floor(p.w * 3);
        const r2 = p.w * 3 - kind;
        const weight = kind === 0 ? wd : kind === 1 ? wn : we;
        if (r2 >= weight) continue;

        let x: number, y: number, s: number, a: number, img: HTMLCanvasElement;
        if (kind === 0) {
          x = frac(p.x + t * (0.04 + p.z * 0.11));
          y = p.y + Math.sin(t * 0.7 + p.x * 20) * 0.006;
          s = 1.6 + p.y * 2.6;
          a = 0.32;
          img = dust;
        } else if (kind === 1) {
          x = p.x + Math.sin(t * 0.5 + p.y * 30) * 0.01;
          y = frac(p.y - t * (0.012 + p.x * 0.02));
          s = 1.8 + p.z * 3;
          a = 0.45 * (0.5 + 0.5 * Math.sin(t * 2 + p.x * 40));
          img = p.z > 0.6 ? cyan : pink;
        } else {
          x = p.x + Math.sin(t * 0.6 + p.y * 30) * 0.015;
          y = frac(p.y - t * (0.025 + p.x * 0.04) * (1 + star * 1.4));
          s = (2 + p.z * 4) * (1 - star * 0.45);
          a = 0.6 * (0.55 + 0.45 * Math.sin(t * 3 + p.y * 50));
          img = sprite([
            Math.round(255 + (204 - 255) * star),
            Math.round(158 + (224 - 158) * star),
            Math.round(38 + (255 - 38) * star),
          ]);
        }
        ctx.globalAlpha = a;
        const d = s * 3.2;
        ctx.drawImage(img, x * W - d / 2, y * H - d / 2, d, d);
      }

      if (wf > 0.01) {
        const unit = H * 0.625;
        for (const f of fw) {
          const b = BURSTS[f.bi];
          const age = (((t - b.offset) % b.period) + b.period) % b.period / LIFE;
          if (age >= 1) continue;
          const e = 1 - Math.pow(1 - age, 2.6);
          const cx = W * (0.5 + b.cx * 0.625);
          const cy = H * (0.5 - b.cy * 0.625);
          const x = cx + f.dx * f.speed * e * unit;
          const y = cy - f.dy * f.speed * e * unit + 0.16 * age * age * unit;
          const tw = 0.55 + 0.45 * Math.sin(t * (18 + f.seed * 20) + f.seed * 60);
          ctx.globalAlpha = (1 - age) * (1 - age) * tw * wf;
          const d = f.size * (1 - age * 0.5) * 2.2;
          ctx.drawImage(sprite(b.color), x - d / 2, y - d / 2, d, d);
        }
      }
      ctx.globalAlpha = 1;
    });

    return () => {
      off();
      window.removeEventListener("resize", resize);
    };
  }, [count]);

  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />;
}
