"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { canvasTexture, glow, islandGeometry, rng } from "./kit";

/** Day 3, The Carnival Island: a turning wheel, striped tents, lantern strings and fireworks. */

const WHEEL_R = 12;
const CARS = 16;
const BULBS = 72;

function stripes(a: string, b: string, n = 16) {
  const t = canvasTexture(512, 64, (ctx) => {
    for (let i = 0; i < n; i++) {
      ctx.fillStyle = i % 2 ? a : b;
      ctx.fillRect((i * 512) / n, 0, 512 / n + 1, 64);
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

function Wheel({ position }: { position: [number, number, number] }) {
  const spin = useRef<THREE.Group>(null!);
  const cars = useRef<THREE.InstancedMesh>(null!);
  const bulbs = useRef<THREE.InstancedMesh>(null!);
  const bulbMat = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), c: new THREE.Color(), q: new THREE.Quaternion() }), []);

  useLayoutEffect(() => {
    for (let i = 0; i < BULBS; i++) {
      const a = (i / BULBS) * Math.PI * 2;
      tmp.m.makeTranslation(0, Math.sin(a) * WHEEL_R, Math.cos(a) * WHEEL_R);
      bulbs.current.setMatrixAt(i, tmp.m);
      bulbs.current.setColorAt(i, tmp.c.set("#ffcf6a"));
    }
    bulbs.current.instanceMatrix.needsUpdate = true;
  }, [tmp]);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    spin.current.rotation.x -= dt * 0.12;
    const rot = spin.current.rotation.x;
    // cars hang level whatever the wheel's angle
    for (let i = 0; i < CARS; i++) {
      const a = (i / CARS) * Math.PI * 2 + rot;
      tmp.m.makeTranslation(0, Math.sin(a) * WHEEL_R - 1.1, Math.cos(a) * WHEEL_R);
      cars.current.setMatrixAt(i, tmp.m);
    }
    cars.current.instanceMatrix.needsUpdate = true;
    // chasing lights around the rim
    for (let i = 0; i < BULBS; i++) {
      const k = 0.5 + 0.5 * Math.sin(i * 0.7 - t * 5);
      tmp.c.setHSL(0.1 - k * 0.06 + (i % 9 === 0 ? 0.5 : 0), 1, 0.55).multiplyScalar(1.5 + k * 4);
      bulbs.current.setColorAt(i, tmp.c);
    }
    if (bulbs.current.instanceColor) bulbs.current.instanceColor.needsUpdate = true;
  });

  const spokes = Array.from({ length: CARS / 2 }, (_, i) => (i / (CARS / 2)) * Math.PI);
  const steel = <meshStandardMaterial color="#d8d2c8" metalness={0.7} roughness={0.35} />;

  return (
    <group position={position}>
      {/* A-frame legs either side */}
      {[-1.6, 1.6].map((x) =>
        [-1, 1].map((s) => (
          <mesh key={`${x}${s}`} position={[x, WHEEL_R / 2 + 0.6, s * 2.6]} rotation={[-s * 0.33, 0, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.3, WHEEL_R + 3.4, 8]} />
            {steel}
          </mesh>
        )),
      )}
      <group position={[0, WHEEL_R + 2, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.6, 0.6, 3.6, 16]} />
          {steel}
        </mesh>
        <group ref={spin}>
          {[-1.2, 1.2].map((x) => (
            <mesh key={x} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
              <torusGeometry args={[WHEEL_R, 0.16, 8, 96]} />
              {steel}
            </mesh>
          ))}
          {spokes.flatMap((a, i) =>
            [-1.2, 1.2].map((x) => (
              <mesh key={`${i}${x}`} position={[x, 0, 0]} rotation={[a, 0, 0]}>
                <boxGeometry args={[0.08, WHEEL_R * 2, 0.08]} />
                <meshStandardMaterial color="#c9c2b6" metalness={0.6} roughness={0.4} />
              </mesh>
            )),
          )}
          <instancedMesh ref={bulbs} args={[undefined, bulbMat, BULBS]} position={[-1.3, 0, 0]}>
            <sphereGeometry args={[0.16, 8, 6]} />
          </instancedMesh>
        </group>
        <instancedMesh ref={cars} args={[undefined, undefined, CARS]} castShadow>
          <boxGeometry args={[2, 1.3, 1.3]} />
          <meshStandardMaterial color="#d43c3c" roughness={0.5} metalness={0.2} emissive="#ff8a3a" emissiveIntensity={0.25} />
        </instancedMesh>
      </group>
      <pointLight position={[-4, WHEEL_R + 2, 0]} color="#ffa04a" intensity={900} distance={60} decay={2} />
    </group>
  );
}

function Tent({ position, r, h, a, b }: { position: [number, number, number]; r: number; h: number; a: string; b: string }) {
  const tex = useMemo(() => stripes(a, b), [a, b]);
  return (
    <group position={position}>
      <mesh position={[0, h * 0.3, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[r, r, h * 0.6, 32, 1, true]} />
        <meshStandardMaterial map={tex} roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, h * 0.6 + h * 0.25, 0]} castShadow>
        <coneGeometry args={[r * 1.08, h * 0.5, 32, 1, true]} />
        <meshStandardMaterial map={tex} roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, h * 1.15, 0]}>
        <cylinderGeometry args={[0.05, 0.05, h * 0.3, 5]} />
        <meshStandardMaterial color="#333" />
      </mesh>
      <mesh position={[0.35, h * 1.25, 0]}>
        <planeGeometry args={[0.7, 0.4]} />
        <meshStandardMaterial color="#ffd23c" side={THREE.DoubleSide} />
      </mesh>
      {/* glowing doorway facing the sea */}
      <mesh position={[-r - 0.01, h * 0.22, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[r * 0.6, h * 0.42]} />
        <primitive object={glow("#ffb45a", 2.2)} attach="material" />
      </mesh>
    </group>
  );
}

/** Strings of lanterns sagging between poles. */
function Lanterns({ poles }: { poles: [number, number, number][] }) {
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const per = 14;
  const count = (poles.length - 1) * per;
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    const r = rng(3);
    let k = 0;
    for (let p = 0; p < poles.length - 1; p++) {
      const a = new THREE.Vector3(...poles[p]), b = new THREE.Vector3(...poles[p + 1]);
      for (let i = 0; i < per; i++) {
        const t = (i + 0.5) / per;
        const pt = a.clone().lerp(b, t);
        pt.y -= Math.sin(Math.PI * t) * 1.4;
        m.makeTranslation(pt.x, pt.y, pt.z);
        mesh.current.setMatrixAt(k, m);
        c.set(["#ffb43b", "#ff5a3c", "#ffe07a", "#ff3c8e"][Math.floor(r() * 4)]).multiplyScalar(4);
        mesh.current.setColorAt(k++, c);
      }
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  }, [poles]);
  return (
    <>
      <instancedMesh ref={mesh} args={[undefined, mat, count]}>
        <sphereGeometry args={[0.2, 8, 6]} />
      </instancedMesh>
      {poles.map((p, i) => (
        <mesh key={i} position={[p[0], p[1] / 2, p[2]]}>
          <cylinderGeometry args={[0.08, 0.1, p[1], 6]} />
          <meshStandardMaterial color="#3a2a20" />
        </mesh>
      ))}
    </>
  );
}

/** GPU fireworks: every particle knows its burst, so one draw call and no per-frame CPU work. */
function Fireworks({ origin }: { origin: [number, number, number] }) {
  const BURSTS = 7, PER = 160;
  const { geo, mat } = useMemo(() => {
    const r = rng(17);
    const o: number[] = [], d: number[] = [], c: number[] = [], t: number[] = [];
    const palette = ["#ffd23c", "#ff3c8e", "#27e6ff", "#ff7d45", "#b98cff", "#ffffff"];
    const col = new THREE.Color();
    for (let b = 0; b < BURSTS; b++) {
      const ox = (r() - 0.5) * 50, oy = 34 + r() * 22, oz = (r() - 0.5) * 50;
      const period = 4.5 + r() * 4, t0 = r() * period;
      col.set(palette[b % palette.length]);
      for (let i = 0; i < PER; i++) {
        // uniform directions on a sphere
        const u = r() * 2 - 1, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
        const sp = 9 + r() * 3;
        o.push(ox, oy, oz);
        d.push(Math.cos(th) * s * sp, u * sp, Math.sin(th) * s * sp);
        c.push(col.r, col.g, col.b);
        t.push(t0, period);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(o, 3));
    g.setAttribute("aDir", new THREE.Float32BufferAttribute(d, 3));
    g.setAttribute("aColor", new THREE.Float32BufferAttribute(c, 3));
    g.setAttribute("aTime", new THREE.Float32BufferAttribute(t, 2));
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uScale: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute vec3 aDir; attribute vec3 aColor; attribute vec2 aTime;
        uniform float uTime, uScale;
        varying vec3 vColor; varying float vA;
        void main() {
          float age = mod(uTime - aTime.x, aTime.y);
          float life = 2.4;
          float k = 1.0 - exp(-age * 2.2);
          vec3 p = position + aDir * k * 1.4 - vec3(0.0, 2.2 * age * age, 0.0);
          vA = age < life ? (1.0 - age / life) : 0.0;
          vA *= smoothstep(0.0, 0.08, age);
          vColor = aColor;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = uScale * (vA * 3.0 + 1.0) * 300.0 / -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vColor; varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d) * vA;
          gl_FragColor = vec4(vColor * 3.0 * a, a);
        }`,
    });
    return { geo: g, mat: m };
  }, []);
  useFrame((state) => {
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    mat.uniforms.uScale.value = state.gl.getPixelRatio();
  });
  return <points geometry={geo} material={mat} position={origin} frustumCulled={false} />;
}

export function Carnival(props: { position: THREE.Vector3 }) {
  const { geometry, heightAt } = useMemo(
    () => islandGeometry({ radius: 32, height: 3.2, seed: 41, shore: "#d9c08c", low: "#4d6b3a", high: "#3a5530", cliff: 0.35, plateau: 0.55 }),
    [],
  );
  const g = heightAt(0, 0);
  const poles = useMemo<[number, number, number][]>(
    () => [[-12, g + 5, -10], [-14, g + 5, -2], [-12, g + 5, 6], [-8, g + 5, 13], [0, g + 5, 15]],
    [g],
  );
  return (
    <group position={props.position}>
      <mesh geometry={geometry} receiveShadow>
        <meshStandardMaterial vertexColors roughness={1} />
      </mesh>
      <Wheel position={[2, g - 0.2, -2]} />
      <Tent position={[-6, g - 0.1, 10]} r={4.6} h={7} a="#c8302c" b="#f3ead9" />
      <Tent position={[-9, g - 0.1, -9]} r={3.4} h={5.6} a="#2c5ac8" b="#ffd23c" />
      <Tent position={[9, g - 0.1, 11]} r={3} h={5} a="#7a2ca8" b="#f3ead9" />
      {/* carousel */}
      <group position={[-14, g, 3]}>
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[3, 3.2, 0.6, 28]} />
          <meshStandardMaterial color="#e9d8b4" />
        </mesh>
        <mesh position={[0, 3.6, 0]}>
          <coneGeometry args={[3.6, 1.6, 28]} />
          <meshStandardMaterial color="#d43c3c" />
        </mesh>
        <mesh position={[0, 2.85, 0]}>
          <torusGeometry args={[3.3, 0.08, 6, 48]} />
          <primitive object={glow("#ffd27a", 4)} attach="material" />
        </mesh>
        <mesh position={[0, 1.6, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 2.6, 8]} />
          <meshStandardMaterial color="#c9a24a" metalness={0.7} roughness={0.3} />
        </mesh>
        <pointLight position={[-3, 2, 0]} color="#ffb060" intensity={120} distance={20} decay={2} />
      </group>
      <Lanterns poles={poles} />
      <Fireworks origin={[0, g, 0]} />
    </group>
  );
}
