"use client";

import { useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, ShaderMaterial, Vector2, Vector4 } from "three";
import { world } from "@/lib/world-store";

// burst centre (NDC-ish, right/upper sky), period, time offset
const BURSTS: [number, number, number, number][] = [
  [0.5, 0.52, 7.2, 0.0],
  [0.78, 0.68, 6.4, 1.9],
  [0.9, 0.34, 8.1, 3.4],
  [0.62, 0.82, 7.7, 5.0],
  [0.36, 0.7, 9.0, 6.3],
  [0.84, 0.55, 6.9, 4.2],
];
const COLORS = ["#ffcb47", "#ff4a3a", "#fff1d0", "#ff9a2e", "#ffe08a", "#ff5a4a"];
const PER = 90;

const vertex = /* glsl */ `
attribute vec3 aDir;
attribute vec4 aInfo;
uniform float uTime, uAmt, uPx;
uniform vec4 uBurst[6];
uniform vec3 uCol[6];
uniform vec2 uScale;
varying vec3 vCol;
varying float vA;

void main() {
  int bi = int(aInfo.x + 0.5);
  vec4 B = uBurst[bi];
  float age = mod(uTime - B.w, B.z) / 2.6;
  float alive = step(age, 1.0);
  float e = 1.0 - pow(1.0 - clamp(age, 0.0, 1.0), 2.6);
  vec2 p = B.xy + aDir.xy * aInfo.y * e - vec2(0.0, 0.16 * age * age);
  float tw = 0.55 + 0.45 * sin(uTime * (18.0 + aInfo.z * 20.0) + aInfo.z * 60.0);
  vA = (1.0 - age) * (1.0 - age) * alive * tw * uAmt;
  vCol = uCol[bi];
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p * uScale, 0.0, 1.0);
  gl_PointSize = aInfo.w * uPx * (1.0 - age * 0.5) * alive;
}
`;

const fragment = /* glsl */ `
varying vec3 vCol;
varying float vA;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(vCol * a * vA * 1.4, a * vA);
}
`;

export function Fireworks() {
  const viewport = useThree((s) => s.viewport);

  const geometry = useMemo(() => {
    const n = BURSTS.length * PER;
    const dir = new Float32Array(n * 3);
    const info = new Float32Array(n * 4);
    for (let b = 0; b < BURSTS.length; b++) {
      for (let i = 0; i < PER; i++) {
        const k = b * PER + i;
        const ang = Math.random() * Math.PI * 2;
        const ring = i % 3 === 0 ? 1 : 0.45 + Math.random() * 0.55;
        dir[k * 3] = Math.cos(ang) * ring;
        dir[k * 3 + 1] = Math.sin(ang) * ring;
        info[k * 4] = b;
        info[k * 4 + 1] = 0.22 + Math.random() * 0.12;
        info[k * 4 + 2] = Math.random();
        info[k * 4 + 3] = 5 + Math.random() * 6;
      }
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("aDir", new BufferAttribute(dir, 3));
    g.setAttribute("aInfo", new BufferAttribute(info, 4));
    return g;
  }, []);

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
          uAmt: { value: 0 },
          uPx: { value: 1 },
          uBurst: { value: BURSTS.map((b) => new Vector4(...b)) },
          uCol: { value: COLORS.map((c) => new Color(c)) },
          uScale: { value: new Vector2(1, 1) },
        },
      }),
    [],
  );

  useFrame((state) => {
    const u = material.uniforms;
    u.uTime.value = state.clock.elapsedTime;
    u.uAmt.value = world.fireworks;
    u.uPx.value = viewport.dpr;
    (u.uScale.value as Vector2).set(viewport.width * 0.5 * 1.25, viewport.height * 0.5 * 1.25);
  });

  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={4} />;
}
