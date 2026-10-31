"use client";

import { useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { AdditiveBlending, BufferAttribute, BufferGeometry, ShaderMaterial } from "three";
import { world } from "@/lib/world-store";

const vertex = /* glsl */ `
attribute vec4 aSeed;
uniform float uTime, uPx, uAmt;
varying float vA;
varying vec3 vCol;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float tw = 0.6 + 0.4 * sin(uTime * (0.6 + aSeed.x * 2.0) + aSeed.y * 40.0);
  vA = uAmt * tw * (0.35 + aSeed.z * 0.65);
  vCol = mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.9, 0.78), step(0.8, aSeed.w));
  gl_PointSize = (0.9 + aSeed.z * 2.6) * uPx;
}
`;
const fragment = /* glsl */ `
varying float vA; varying vec3 vCol;
void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(vCol * a * vA, a * vA); }
`;

export function Stars({ count }: { count: number }) {
  const dpr = useThree((s) => s.viewport.dpr);
  const geometry = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      // spread over a wide slab in front of the camera so they fill the view
      pos[i * 3] = (Math.random() - 0.5) * 70;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 40;
      pos[i * 3 + 2] = -18 - Math.random() * 20;
      for (let j = 0; j < 4; j++) seed[i * 4 + j] = Math.random();
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("aSeed", new BufferAttribute(seed, 4));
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
        uniforms: { uTime: { value: 0 }, uPx: { value: 1 }, uAmt: { value: 0 } },
      }),
    [],
  );
  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime;
    material.uniforms.uPx.value = dpr;
    material.uniforms.uAmt.value = Math.max(0, world.space * 1.3 - 0.2);
  });
  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={-5} />;
}
