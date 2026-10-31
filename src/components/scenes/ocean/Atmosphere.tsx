"use client";

import { useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { AdditiveBlending, BufferAttribute, BufferGeometry, ShaderMaterial, Vector2 } from "three";
import { world } from "@/lib/world-store";

const vertex = /* glsl */ `
attribute vec4 aSeed;
uniform float uTime, uPx;
uniform float uDust, uNeon, uEmber, uStar;
uniform vec2 uBox;
varying vec3 vCol;
varying float vA;

float wrap(float v, float hb) { return mod(v + hb, 2.0 * hb) - hb; }

void main() {
  float kind = floor(aSeed.w * 3.0);
  float r2 = fract(aSeed.w * 3.0);
  float w = kind < 0.5 ? uDust : (kind < 1.5 ? uNeon : uEmber);
  float on = step(r2, w);

  vec3 base = vec3((aSeed.x * 2.0 - 1.0) * uBox.x, (aSeed.y * 2.0 - 1.0) * uBox.y, (aSeed.z * 2.0 - 1.0) * 2.0);
  vec3 p = base;
  float size = 2.0;
  vec3 col = vec3(1.0);
  float a = 0.5;
  float t = uTime;

  if (kind < 0.5) {            // wind-blown dust
    p.x = wrap(base.x + t * (1.1 + aSeed.z * 2.6), uBox.x);
    p.y = base.y * 0.8 + sin(t * 0.7 + aSeed.x * 20.0) * 0.12;
    size = 1.6 + aSeed.y * 2.6;
    col = vec3(0.95, 0.55, 0.22);
    a = 0.32;
  } else if (kind < 1.5) {     // neon motes
    p.y = wrap(base.y + t * (0.1 + aSeed.x * 0.18), uBox.y);
    p.x = base.x + sin(t * 0.5 + aSeed.y * 30.0) * 0.25;
    size = 1.8 + aSeed.z * 3.0;
    col = mix(vec3(1.0, 0.12, 0.5), vec3(0.1, 0.8, 1.0), step(0.6, aSeed.z));
    a = 0.45 * (0.5 + 0.5 * sin(t * 2.0 + aSeed.x * 40.0));
  } else {                     // lantern embers → stars
    float speed = (0.22 + aSeed.x * 0.4) * (1.0 + uStar * 1.4);
    p.y = wrap(base.y + t * speed, uBox.y);
    p.x = base.x + sin(t * 0.6 + aSeed.y * 30.0) * 0.3;
    size = (2.0 + aSeed.z * 4.0) * (1.0 - uStar * 0.45);
    col = mix(vec3(1.0, 0.62, 0.15), vec3(0.8, 0.88, 1.0), uStar);
    a = 0.6 * (0.55 + 0.45 * sin(t * 3.0 + aSeed.y * 50.0));
  }

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = on * size * uPx * (8.0 / -mv.z);
  vCol = col;
  vA = a * on;
}
`;

const fragment = /* glsl */ `
varying vec3 vCol;
varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(vCol * a * vA, a * vA);
}
`;

export function Atmosphere({ count }: { count: number }) {
  const viewport = useThree((s) => s.viewport);
  const dpr = useThree((s) => s.viewport.dpr);

  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    const seeds = new Float32Array(count * 4);
    for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
    g.setAttribute("aSeed", new BufferAttribute(seeds, 4));
    g.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
    return g;
  }, [count]);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        toneMapped: false,
        uniforms: {
          uTime: { value: 0 },
          uPx: { value: 1 },
          uDust: { value: 0 },
          uNeon: { value: 0 },
          uEmber: { value: 0 },
          uStar: { value: 0 },
          uBox: { value: new Vector2(6, 3) },
        },
      }),
    [],
  );

  useFrame((state) => {
    const u = material.uniforms;
    u.uTime.value = state.clock.elapsedTime;
    u.uPx.value = dpr * 1.6;
    u.uDust.value = world.dust;
    u.uNeon.value = world.neon;
    u.uEmber.value = world.ember;
    u.uStar.value = world.emberToStar;
    (u.uBox.value as Vector2).set(viewport.width * 0.62, viewport.height * 0.62);
  });

  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={5} />;
}
