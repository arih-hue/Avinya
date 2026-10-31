"use client";

import { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  Color,
  DataTexture,
  RGBAFormat,
  ShaderMaterial,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
  type Texture,
} from "three";
import { DAYS } from "@/lib/chapters";
import { world, pointer } from "@/lib/world-store";
import { worldFragment, worldVertex } from "./world.glsl";
import { createPaletteOut, samplePalette } from "./palette";

const blank = () => {
  const t = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, RGBAFormat);
  t.needsUpdate = true;
  return t;
};

/** Natural pixel sizes of the cropped plates (see scripts/prepare-art.mjs). */
const ASPECTS = [1220 / 539, 1240 / 696, 1236 / 528];

export function WorldQuad({ quality }: { quality: "high" | "low" }) {
  const gl = useThree((s) => s.gl);

  const material = useMemo(() => {
    const [t1, t2, t3] = [blank(), blank(), blank()];
    return new ShaderMaterial({
      vertexShader: worldVertex,
      fragmentShader: worldFragment,
      defines: { OCT: quality === "high" ? 5 : 3 },
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      uniforms: {
        uRes: { value: new Vector2(1, 1) },
        uTime: { value: 0 },
        uIntro: { value: 0 },
        uPush: { value: 0 },
        uHorizon: { value: 0.47 },
        uIsle: { value: 1 },
        uSpace: { value: 0 },
        uTilt: { value: 0 },
        uLit: { value: 0 },
        uWheel: { value: 0 },
        uFlick: { value: 0 },
        uDust: { value: 0 },
        uNeon: { value: 0 },
        uSunX: { value: 0.58 },
        uSunY: { value: 0.035 },
        uSunSize: { value: 0.045 },
        uTop: { value: new Color() },
        uHorizonCol: { value: new Color() },
        uSunCol: { value: new Color() },
        uWater: { value: new Color() },
        uT1: { value: t1 },
        uT2: { value: t2 },
        uT3: { value: t3 },
        uHas: { value: new Vector3(0, 0, 0) },
        uAsp: { value: new Vector3(...ASPECTS) },
        uRev: { value: new Vector3() },
        uZoom: { value: new Vector3(1, 1, 1) },
        uPan1: { value: new Vector2() },
        uPan2: { value: new Vector2() },
        uPan3: { value: new Vector2() },
        uFoc1: { value: new Vector2(...DAYS[0].focus) },
        uFoc2: { value: new Vector2(...DAYS[1].focus) },
        uFoc3: { value: new Vector2(...DAYS[2].focus) },
      },
    });
  }, [quality]);

  const palette = useMemo(() => createPaletteOut(), []);

  // Load the art after the first frame so the hero never waits on images.
  useEffect(() => {
    const loader = new TextureLoader();
    const aniso = gl.capabilities.getMaxAnisotropy();
    let cancelled = false;
    const load = (i: number) =>
      loader.load(DAYS[i].art, (tex: Texture) => {
        if (cancelled) return tex.dispose();
        tex.colorSpace = SRGBColorSpace;
        tex.anisotropy = Math.min(8, aniso);
        const key = (["uT1", "uT2", "uT3"] as const)[i];
        material.uniforms[key].value = tex;
        (material.uniforms.uHas.value as Vector3).setComponent(i, 1);
      });
    load(0);
    const idle = (window as unknown as { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback;
    const later = (cb: () => void) => (idle ? idle(cb) : window.setTimeout(cb, 600));
    later(() => {
      load(1);
      load(2);
    });
    return () => {
      cancelled = true;
    };
  }, [gl, material]);

  useFrame((state, dt) => {
    const u = material.uniforms;
    const w = world;
    const k = Math.min(1, dt * 3);
    w.pointerX += (pointer.x - w.pointerX) * k;
    w.pointerY += (pointer.y - w.pointerY) * k;

    samplePalette(w.mood, palette);
    u.uTop.value = palette.top;
    u.uHorizonCol.value = palette.hz;
    u.uSunCol.value = palette.sun;
    u.uWater.value = palette.water;
    u.uSunX.value = palette.sunX;
    u.uSunY.value = palette.sunY;
    u.uSunSize.value = palette.sunSize;

    u.uRes.value.set(state.size.width, state.size.height);
    u.uTime.value = state.clock.elapsedTime;
    u.uIntro.value = w.intro;
    u.uPush.value = w.push;
    u.uIsle.value = Math.max(0, 1 - w.p1Rev * 1.4);
    u.uSpace.value = w.space;
    u.uTilt.value = w.tilt;
    u.uLit.value = w.lit;
    u.uWheel.value = w.wheel;
    u.uFlick.value = w.neon;
    u.uDust.value = w.dust;
    u.uNeon.value = w.neon;

    (u.uRev.value as Vector3).set(w.p1Rev, w.p2Rev, w.p3Rev);
    (u.uZoom.value as Vector3).set(w.p1Zoom, w.p2Zoom, w.p3Zoom);
    const px = w.pointerX * 0.006;
    const py = w.pointerY * 0.004;
    (u.uPan1.value as Vector2).set(w.p1PanX + px * 0.8, w.p1PanY + py * 0.8);
    (u.uPan2.value as Vector2).set(w.p2PanX + px, w.p2PanY + py);
    (u.uPan3.value as Vector2).set(w.p3PanX + px * 0.9, w.p3PanY + py * 0.9);
  });

  return (
    <mesh frustumCulled={false} renderOrder={-10}>
      <planeGeometry args={[2, 2]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}
