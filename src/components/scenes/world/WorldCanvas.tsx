"use client";

import { useEffect, useRef } from "react";
import { addTick, clamp } from "@/lib/engine";
import { DAYS } from "@/lib/chapters";
import { world, pointer } from "@/lib/world-store";
import { getWorldRunning } from "@/lib/world-control";
import { worldFragment, worldVertex } from "./world.glsl";
import { createPaletteOut, samplePalette } from "./palette";

/** Natural pixel sizes of the cropped plates (see scripts/prepare-art.mjs). */
const ASPECTS = [1220 / 539, 1240 / 696, 1236 / 528];

const UNIFORMS = [
  "uRes", "uTime", "uIntro", "uPush", "uHorizon", "uIsle", "uSpace", "uTilt", "uLit", "uWheel", "uFlick",
  "uDust", "uNeon", "uSunX", "uSunY", "uSunSize", "uTop", "uHorizonCol", "uSunCol", "uWater", "uPlanet",
  "uT1", "uT2", "uT3", "uHas", "uAsp", "uRev", "uZoom", "uPan1", "uPan2", "uPan3", "uFoc1", "uFoc2", "uFoc3",
] as const;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.error("[world] shader error:", gl.getShaderInfoLog(s));
    return null;
  }
  return s;
}

interface Props {
  quality: "high" | "low";
  onReady: () => void;
  onFail: () => void;
}

/**
 * The cinematic backdrop: one full-screen fragment shader drawn with the raw
 * WebGL API (no 3D library). All motion comes from the shared `world` values.
 */
export function WorldCanvas({ quality, onReady, onFail }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const cb = useRef({ onReady, onFail });
  useEffect(() => {
    cb.current = { onReady, onFail };
  });

  useEffect(() => {
    const canvas = ref.current!;
    const opts = { antialias: false, alpha: false, powerPreference: "high-performance" as const, stencil: false };
    const gl2 = canvas.getContext("webgl2", opts) as WebGL2RenderingContext | null;
    const gl = (gl2 ?? canvas.getContext("webgl", opts)) as WebGLRenderingContext | null;
    if (!gl) {
      cb.current.onFail();
      return;
    }

    const vs = compile(gl, gl.VERTEX_SHADER, worldVertex);
    const fs = compile(gl, gl.FRAGMENT_SHADER, `#define OCT ${quality === "high" ? 5 : 3}\n${worldFragment}`);
    const prog = gl.createProgram()!;
    if (!vs || !fs) {
      cb.current.onFail();
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error("[world] link error:", gl.getProgramInfoLog(prog));
      cb.current.onFail();
      return;
    }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const U = Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(prog, n)])) as Record<
      (typeof UNIFORMS)[number],
      WebGLUniformLocation | null
    >;

    // --- art plates: 1×1 black until each image arrives
    const textures = [0, 1, 2].map((i) => {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    });
    gl.uniform1i(U.uT1, 0);
    gl.uniform1i(U.uT2, 1);
    gl.uniform1i(U.uT3, 2);
    const has = [0, 0, 0];
    let disposed = false;
    const aniso = gl.getExtension("EXT_texture_filter_anisotropic");

    const load = (i: number) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (disposed) return;
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, textures[i]);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        if (gl2) {
          gl2.generateMipmap(gl2.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl2.LINEAR_MIPMAP_LINEAR);
        }
        if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        has[i] = 1;
      };
      img.src = DAYS[i].art;
    };
    load(0); // the first island is needed soonest; the rest wait for idle time
    const idle = (window as unknown as { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback;
    const later = (fn: () => void) => (idle ? idle(fn) : window.setTimeout(fn, 600));
    later(() => {
      load(1);
      load(2);
    });

    // --- static uniforms
    gl.uniform3f(U.uAsp, ASPECTS[0], ASPECTS[1], ASPECTS[2]);
    gl.uniform2f(U.uFoc1, DAYS[0].focus[0], DAYS[0].focus[1]);
    gl.uniform2f(U.uFoc2, DAYS[1].focus[0], DAYS[1].focus[1]);
    gl.uniform2f(U.uFoc3, DAYS[2].focus[0], DAYS[2].focus[1]);

    // --- sizing (adaptive resolution)
    let dpr = Math.min(window.devicePixelRatio || 1, quality === "high" ? 1.5 : 1.15);
    const resize = () => {
      const w = Math.max(1, Math.round(window.innerWidth * dpr));
      const h = Math.max(1, Math.round(window.innerHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    };
    resize();
    window.addEventListener("resize", resize);
    const lost = (e: Event) => {
      e.preventDefault();
      cb.current.onFail();
    };
    canvas.addEventListener("webglcontextlost", lost);

    const pal = createPaletteOut();
    let time = 0;
    let slow = 0;
    let first = true;

    const off = addTick((dt) => {
      if (!getWorldRunning()) return;
      time += dt;

      // drop resolution if the GPU can't keep up
      slow = dt > 0.03 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 90 && dpr > 0.9) {
        dpr = Math.max(0.9, dpr - 0.2);
        slow = 0;
        resize();
      }

      const k = Math.min(1, dt * 3);
      world.pointerX += (pointer.x - world.pointerX) * k;
      world.pointerY += (pointer.y - world.pointerY) * k;

      samplePalette(world.mood, pal);
      const w = world;
      const asp = canvas.width / canvas.height;
      gl.uniform2f(U.uRes, canvas.width, canvas.height);
      gl.uniform1f(U.uTime, time);
      gl.uniform1f(U.uIntro, w.intro);
      gl.uniform1f(U.uPush, w.push);
      gl.uniform1f(U.uHorizon, 0.47);
      gl.uniform1f(U.uIsle, Math.max(0, 1 - w.p1Rev * 1.4));
      gl.uniform1f(U.uSpace, w.space);
      gl.uniform1f(U.uTilt, w.tilt);
      gl.uniform1f(U.uLit, w.lit);
      gl.uniform1f(U.uWheel, w.wheel);
      gl.uniform1f(U.uFlick, w.neon);
      gl.uniform1f(U.uDust, w.dust);
      gl.uniform1f(U.uNeon, w.neon);
      gl.uniform1f(U.uSunX, pal.sunX);
      gl.uniform1f(U.uSunY, pal.sunY);
      gl.uniform1f(U.uSunSize, pal.sunSize);
      gl.uniform3fv(U.uTop, pal.top);
      gl.uniform3fv(U.uHorizonCol, pal.hz);
      gl.uniform3fv(U.uSunCol, pal.sun);
      gl.uniform3fv(U.uWater, pal.water);
      gl.uniform3f(U.uHas, has[0], has[1], has[2]);
      gl.uniform3f(U.uRev, w.p1Rev, w.p2Rev, w.p3Rev);
      gl.uniform3f(U.uZoom, w.p1Zoom, w.p2Zoom, w.p3Zoom);
      const px = w.pointerX * 0.006;
      const py = w.pointerY * 0.004;
      gl.uniform2f(U.uPan1, w.p1PanX + px * 0.8, w.p1PanY + py * 0.8);
      gl.uniform2f(U.uPan2, w.p2PanX + px, w.p2PanY + py);
      gl.uniform2f(U.uPan3, w.p3PanX + px * 0.9, w.p3PanY + py * 0.9);

      // planet: rises into the lower right as space takes over
      if (w.space > 0.02) {
        const portrait = asp < 1;
        const R = Math.min(0.55, 0.8 * asp);
        const rise = clamp((w.space - 0.25) / 0.75);
        const eased = rise * rise * (3 - 2 * rise);
        const cx = portrait ? 0.66 : 0.8;
        const cy = (portrait ? 0.1 : 0.14) - (1 - eased) * 0.8;
        gl.uniform3f(U.uPlanet, cx, cy, R);
      } else gl.uniform3f(U.uPlanet, 0, 0, 0);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      if (first) {
        first = false;
        world.ready = true;
        cb.current.onReady();
      }
    });

    return () => {
      disposed = true;
      off();
      window.removeEventListener("resize", resize);
      canvas.removeEventListener("webglcontextlost", lost);
      textures.forEach((t) => gl.deleteTexture(t));
      gl.deleteProgram(prog);
      gl.deleteBuffer(buf);
    };
  }, [quality]);

  return <canvas ref={ref} className="absolute inset-0 h-full w-full" />;
}
