"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { canvasTexture, glow, islandGeometry, rng } from "./kit";

/** Day 2, The Pandemonium: a neon city on black rock that never agreed to sleep. */

const NEON = ["#ff3c8e", "#27e6ff", "#9a5bff", "#ffd23c"];

/** Standard material + procedural windows and a neon crown band, all from world position. */
function towerMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.35, metalness: 0.55 });
  const uniforms = { uTime: { value: 0 } };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uniforms.uTime;
    sh.vertexShader = sh.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vWP; varying vec3 vWN; varying vec3 vOrigin; varying float vTop;",
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 wp = vec4(transformed, 1.0);
        mat4 instM = mat4(1.0);
        #ifdef USE_INSTANCING
          instM = instanceMatrix;
        #endif
        wp = modelMatrix * instM * wp;
        vWP = wp.xyz;
        vWN = normalize(mat3(modelMatrix) * mat3(instM) * objectNormal);
        vOrigin = (modelMatrix * instM * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        vTop = (modelMatrix * instM * vec4(0.0, 1.0, 0.0, 1.0)).y;`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uTime;
        varying vec3 vWP; varying vec3 vWN; varying vec3 vOrigin; varying float vTop;
        float hh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        if (abs(vWN.y) < 0.5) {
          float side = abs(vWN.x) > 0.5 ? vWP.z : vWP.x;
          vec2 g = vec2(side * 1.1, vWP.y * 0.9);
          vec2 id = floor(g); vec2 f = fract(g);
          float win = step(0.16, f.x) * step(f.x, 0.8) * step(0.22, f.y) * step(f.y, 0.72);
          float r = hh(id + vOrigin.xz * 3.1);
          float seed = hh(vOrigin.xz);
          float lit = step(0.58, r) * step(vWP.y, vTop - 1.4);
          // a few windows flicker
          lit *= 1.0 - step(0.97, r) * step(0.5, fract(uTime * (1.0 + r * 3.0)));
          vec3 warm = vec3(1.0, 0.78, 0.55);
          vec3 tint = mix(vec3(1.0, 0.25, 0.65), vec3(0.2, 0.85, 1.0), step(0.5, seed));
          vec3 wc = mix(warm, tint, step(0.62, hh(id * 1.7 + 3.0)));
          totalEmissiveRadiance += win * lit * wc * (0.55 + 0.6 * hh(id + 9.0));
          // neon crown band below the roof
          float band = smoothstep(0.2, 0.12, abs(vWP.y - (vTop - 0.5)));
          vec3 nc = seed < 0.33 ? vec3(1.0, 0.24, 0.56) : seed < 0.66 ? vec3(0.15, 0.9, 1.0) : vec3(0.6, 0.36, 1.0);
          totalEmissiveRadiance += band * nc * 3.0 * step(0.45, seed);
        }`,
      );
  };
  return { m, uniforms };
}

function neonSign(text: string, color: string, w = 1024, h = 256) {
  return canvasTexture(w, h, (ctx) => {
    ctx.fillStyle = "rgba(5,3,10,0.85)";
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = color;
    ctx.lineWidth = 10;
    ctx.shadowColor = color;
    ctx.shadowBlur = 30;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.font = `900 ${Math.round(h * 0.52)}px "Arial Black", Impact, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff";
    ctx.shadowBlur = 40;
    ctx.fillText(text, w / 2, h / 2 + 6);
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(0, 0, w, h);
  });
}

export function Pandemonium(props: { position: THREE.Vector3 }) {
  const { geometry, heightAt } = useMemo(
    () => islandGeometry({ radius: 34, height: 2.6, seed: 23, shore: "#2a2630", low: "#1c1a24", high: "#14121a", cliff: 0.95, plateau: 0.72 }),
    [],
  );
  const towers = useRef<THREE.InstancedMesh>(null!);
  const tower = useMemo(towerMaterial, []);
  const box = useMemo(() => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), []);

  const layout = useMemo(() => {
    const r = rng(7);
    const out: { x: number; z: number; w: number; d: number; h: number }[] = [];
    for (let gx = -6; gx <= 6; gx++) {
      for (let gz = -6; gz <= 6; gz++) {
        const x = gx * 3.6 + (r() - 0.5) * 0.8, z = gz * 3.6 + (r() - 0.5) * 0.8;
        const d = Math.hypot(x, z);
        if (d > 21 || r() < 0.3) continue;
        // a skyline that peaks off-centre
        const peak = Math.exp(-((x + 3) ** 2 + (z - 2) ** 2) / 140);
        const h = 3 + peak * 30 * (0.4 + r() * 0.8) + r() * r() * 10;
        out.push({ x, z, w: 2 + r() * 1.3, d: 2 + r() * 1.3, h });
      }
    }
    return out;
  }, []);
  const tallest = useMemo(() => [...layout].sort((a, b) => b.h - a.h).slice(0, 6), [layout]);
  const base = heightAt(0, 0);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    const r = rng(9);
    layout.forEach((t, i) => {
      m.makeScale(t.w, t.h, t.d).setPosition(t.x, base - 0.2, t.z);
      towers.current.setMatrixAt(i, m);
      c.setHSL(0.68 + r() * 0.08, 0.25, 0.08 + r() * 0.08);
      towers.current.setColorAt(i, c);
    });
    towers.current.instanceMatrix.needsUpdate = true;
    if (towers.current.instanceColor) towers.current.instanceColor.needsUpdate = true;
  }, [layout, base]);

  const signs = useMemo(
    () => [
      { tex: neonSign("PANDEMONIUM", "#ff3c8e"), w: 12, h: 3 },
      { tex: neonSign("AVINYA ’27", "#27e6ff"), w: 9, h: 2.25 },
      { tex: neonSign("DAY 02", "#ffd23c", 512, 256), w: 5, h: 2.5 },
    ],
    [],
  );
  const ring = useRef<THREE.Group>(null!);
  const beams = useRef<THREE.Group>(null!);
  const blinks = useRef<THREE.MeshBasicMaterial>(null!);
  const beamMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: { uColor: { value: new THREE.Color("#9a7bff") } },
        vertexShader: `varying float vY; void main(){ vY = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 uColor; varying float vY; void main(){ gl_FragColor = vec4(uColor * 0.55, (1.0 - vY) * 0.22); }`,
      }),
    [],
  );

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    tower.uniforms.uTime.value = t;
    ring.current.rotation.y += dt * 0.25;
    ring.current.position.y = base + 46 + Math.sin(t * 0.6) * 0.6;
    beams.current.children.forEach((b, i) => {
      b.rotation.z = Math.sin(t * 0.5 + i * 2.1) * 0.45;
      b.rotation.x = Math.cos(t * 0.37 + i) * 0.3;
    });
    const on = Math.sin(t * 3) > 0.2 ? 6 : 0.2;
    blinks.current.color.setRGB(on, on * 0.1, on * 0.15);
  });

  return (
    <group position={props.position}>
      <mesh geometry={geometry} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.6} metalness={0.2} />
      </mesh>
      <instancedMesh ref={towers} args={[box, tower.m, layout.length]} castShadow receiveShadow />
      {/* rooftop beacons on the tallest towers */}
      {tallest.map((t, i) => (
        <group key={i} position={[t.x, base - 0.2 + t.h, t.z]}>
          <mesh position={[0, 1.6, 0]}>
            <cylinderGeometry args={[0.05, 0.08, 3.2, 5]} />
            <meshStandardMaterial color="#222" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0, 3.3, 0]}>
            <sphereGeometry args={[0.18, 8, 6]} />
            <meshBasicMaterial ref={i === 0 ? blinks : undefined} color={new THREE.Color(6, 0.6, 0.9)} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* signs face the sea lane (+x, toward the camera) */}
      <mesh position={[16, base + 12, 4]} rotation={[0, Math.PI / 2 - 0.25, 0]}>
        <planeGeometry args={[signs[0].w, signs[0].h]} />
        <meshBasicMaterial map={signs[0].tex} toneMapped={false} color={new THREE.Color(2.2, 2.2, 2.2)} transparent />
      </mesh>
      <mesh position={[13, base + 22, -7]} rotation={[0, Math.PI / 2 - 0.4, 0]}>
        <planeGeometry args={[signs[1].w, signs[1].h]} />
        <meshBasicMaterial map={signs[1].tex} toneMapped={false} color={new THREE.Color(2.2, 2.2, 2.2)} transparent />
      </mesh>
      <mesh position={[18, base + 5, -10]} rotation={[0, Math.PI / 2 - 0.1, 0]}>
        <planeGeometry args={[signs[2].w, signs[2].h]} />
        <meshBasicMaterial map={signs[2].tex} toneMapped={false} color={new THREE.Color(2, 2, 2)} transparent />
      </mesh>
      {/* holographic ring above the skyline */}
      <group ref={ring} position={[-3, base + 46, 2]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[9, 0.12, 8, 120]} />
          <primitive object={glow(NEON[0], 5)} attach="material" />
        </mesh>
        <mesh rotation={[Math.PI / 2 + 0.25, 0.1, 0]}>
          <torusGeometry args={[7.4, 0.07, 8, 120]} />
          <primitive object={glow(NEON[1], 5)} attach="material" />
        </mesh>
      </group>
      {/* searchlights sweeping the clouds */}
      <group ref={beams}>
        {[[-8, -6], [6, 8], [-2, 14]].map(([x, z], i) => (
          <group key={i} position={[x, base, z]}>
            <mesh position={[0, 45, 0]} material={beamMat}>
              <cylinderGeometry args={[4.5, 0.4, 90, 16, 1, true]} />
            </mesh>
          </group>
        ))}
      </group>
      {/* neon edge along the waterfront */}
      <mesh position={[0, base + 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[23.6, 24, 96]} />
        <primitive object={glow(NEON[1], 3)} attach="material" />
      </mesh>
    </group>
  );
}
