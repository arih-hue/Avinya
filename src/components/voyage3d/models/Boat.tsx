"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Suspense, useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { glow } from "./kit";

/**
 * The voyage's ship: the supplied frigate (fregat.obj), simplified and compressed into
 * public/models/ship.glb. Its parts are grouped into materials by name: hull, wood,
 * rope, sail and window. Bow points to -z, waterline at y = 0, about 10 units long.
 */

const URL = "/models/ship.glb";

function Ship() {
  const { scene } = useGLTF(URL);
  useLayoutEffect(() => {
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true;
      m.receiveShadow = true;
      const mat = m.material as THREE.MeshStandardMaterial;
      if (mat.name === "window") {
        // gun ports and stern lights glow warm once the sun is down
        mat.emissive = new THREE.Color("#ffa040");
        mat.emissiveIntensity = 1.6;
      }
      if (mat.name === "sail") mat.side = THREE.DoubleSide;
    });
  }, [scene]);
  return <primitive object={scene} />;
}

export function Boat() {
  const lantern = useMemo(() => glow("#ffb45a", 6), []);
  const wake = useMemo(() => wakeMaterial(), []);

  useFrame((state) => {
    wake.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <group>
      <group name="hull">
        <Suspense fallback={null}>
          <Ship />
        </Suspense>
        {/* stern lantern */}
        <mesh position={[0, 2.9, 4.75]} material={lantern}>
          <sphereGeometry args={[0.14, 12, 8]} />
        </mesh>
        <pointLight position={[0, 3, 5.2]} color="#ffaa55" intensity={10} distance={16} decay={2} />
        {/* bow lamp */}
        <mesh position={[0, 2.2, -5.3]} material={lantern}>
          <sphereGeometry args={[0.08, 10, 6]} />
        </mesh>
      </group>
      <mesh position={[0, 0.06, 8.6]} rotation={[-Math.PI / 2, 0, 0]} material={wake} renderOrder={2}>
        <planeGeometry args={[10, 18, 1, 1]} />
      </mesh>
    </group>
  );
}

useGLTF.preload(URL);

/** V-shaped foam trail and bow wave, drawn as a transparent decal just above the water. */
function wakeMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; uniform float uTime;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        // v: 1 at the stern end (near the boat), 0 far behind
        float along = vUv.y;
        float x = (vUv.x - 0.5) * 2.0;
        float spread = mix(0.95, 0.16, along);
        float arm = exp(-pow((abs(x) - spread * 0.85) * 9.0, 2.0));
        float centre = exp(-pow(x * 4.0, 2.0)) * smoothstep(0.55, 1.0, along);
        float foam = n(vec2(x * 8.0, along * 26.0 + uTime * 3.0)) * n(vec2(x * 21.0, along * 61.0 + uTime * 4.0));
        float a = (arm * 0.8 + centre) * smoothstep(0.0, 0.6, along) * smoothstep(1.0, 0.9, along);
        a *= 0.35 + foam * 1.3;
        gl_FragColor = vec4(vec3(0.92, 0.94, 1.0), clamp(a, 0.0, 0.85) * 0.75);
      }`,
  });
}
