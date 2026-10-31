"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  PlaneGeometry,
  PointLight,
  SRGBColorSpace,
  ShaderMaterial,
} from "three";
import { world } from "@/lib/world-store";

const L = 3.2;

/** Parametric dhow-like hull: pointed bow, flat transom, sheer rising at both ends. */
function buildHull() {
  const N = 28;
  const M = 14;
  const pos: number[] = [];
  const idx: number[] = [];
  const profile = (s: number) => {
    const a = Math.abs(s);
    const half = s < 0 ? 0.56 * Math.pow(1 - Math.pow(a, 1.9), 0.62) : 0.56 * (1 - 0.38 * Math.pow(a, 2.4));
    const top = 0.3 + (s < 0 ? 0.3 : 0.16) * Math.pow(a, 3);
    const depth = 0.7 * (1 - Math.pow(a, 2.1)) + 0.04;
    return { half, top, bot: top - depth };
  };
  for (let i = 0; i <= N; i++) {
    const s = -1 + (2 * i) / N;
    const p = profile(s);
    for (let j = 0; j <= M; j++) {
      const th = (Math.PI * j) / M;
      pos.push(p.half * Math.cos(th), p.top - (p.top - p.bot) * Math.pow(Math.sin(th), 0.85), (s * L) / 2);
    }
  }
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < M; j++) {
      const a = i * (M + 1) + j;
      const c = a + (M + 1);
      idx.push(a, c, a + 1, a + 1, c, c + 1);
    }
  }
  const hull = new BufferGeometry();
  hull.setAttribute("position", new Float32BufferAttribute(pos, 3));
  hull.setIndex(idx);
  hull.computeVertexNormals();

  const dpos: number[] = [];
  const didx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const s = -1 + (2 * i) / N;
    const p = profile(s);
    const y = p.top - 0.035;
    dpos.push(-p.half, y, (s * L) / 2, p.half, y, (s * L) / 2);
  }
  for (let i = 0; i < N; i++) {
    const a = i * 2;
    didx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const deck = new BufferGeometry();
  deck.setAttribute("position", new Float32BufferAttribute(dpos, 3));
  deck.setIndex(didx);
  deck.computeVertexNormals();
  return { hull, deck };
}

function sailTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#e9d9b6";
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = "rgba(90,60,30,0.18)";
  g.lineWidth = 2;
  for (let x = 64; x < 512; x += 64) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, 512);
    g.stroke();
  }
  g.translate(256, 250);
  g.strokeStyle = "#7a2d1c";
  g.fillStyle = "#7a2d1c";
  g.lineWidth = 7;
  g.beginPath();
  g.arc(0, 0, 112, 0, Math.PI * 2);
  g.stroke();
  g.lineWidth = 3;
  g.beginPath();
  g.arc(0, 0, 124, 0, Math.PI * 2);
  g.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const long = i % 2 === 0;
    g.beginPath();
    g.moveTo(Math.cos(a - 0.2) * 14, Math.sin(a - 0.2) * 14);
    g.lineTo(Math.cos(a) * (long ? 104 : 70), Math.sin(a) * (long ? 104 : 70));
    g.lineTo(Math.cos(a + 0.2) * 14, Math.sin(a + 0.2) * 14);
    g.closePath();
    g.fill();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const wakeMat = () =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uAlpha: { value: 1 } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      varying vec2 vUv; uniform float uTime, uAlpha;
      void main(){
        float x = (vUv.x - 0.5) * 3.6;      // world-ish units across
        float z = (0.5 - vUv.y) * 7.0;      // +z behind the stern
        float ring = smoothstep(1.35, 0.5, length(vec2(x * 0.8, z * 0.55)));
        float behind = max(z - 1.5, 0.0);
        float vx = behind * 0.38 + 0.42;
        float v = exp(-pow((abs(x) - vx) / (0.1 + behind * 0.05), 2.0)) * step(0.0, z - 1.4) * exp(-behind * 0.42);
        float n = 0.55 + 0.45 * sin(z * 9.0 - uTime * 3.0 + x * 5.0) * sin(x * 7.0 + uTime);
        float a = (ring * 0.28 + v * 0.55) * n * smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        gl_FragColor = vec4(vec3(0.85, 0.92, 1.0) * a * uAlpha, a * uAlpha);
      }`,
  });

export function Boat({ scale: fit = 1 }: { scale?: number }) {
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const sail = useRef<Mesh<PlaneGeometry>>(null);
  const lamp = useRef<PointLight>(null);
  const lamp2 = useRef<PointLight>(null);
  const wake = useMemo(wakeMat, []);
  const { hull, deck } = useMemo(buildHull, []);
  const tex = useMemo(sailTexture, []);
  const sailBase = useMemo(() => {
    const g = new PlaneGeometry(1.8, 1.9, 10, 12);
    return Float32Array.from(g.attributes.position.array as ArrayLike<number>);
  }, []);
  const tint = useMemo(() => new Color(), []);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const r = root.current;
    const b = body.current;
    if (!r || !b) return;

    const k = Math.min(1, dt * 4);
    const vis = world.boatVisible;
    r.visible = vis > 0.01;
    r.position.x += (world.boatX * fit - r.position.x) * k;
    r.position.y += (world.boatY + world.boatRise - r.position.y) * k;
    const s = world.boatScale * fit;
    r.scale.setScalar(s);
    r.rotation.y += (world.boatYaw - r.rotation.y) * k;

    b.position.y = Math.sin(t * 0.9) * 0.05 + Math.sin(t * 1.7 + 1.3) * 0.02;
    b.rotation.z = Math.sin(t * 0.7 + 0.4) * 0.035;
    b.rotation.x = Math.sin(t * 0.55) * 0.02 + world.boatRise * 0.05;

    // billowing sail (belly toward the bow)
    const g = sail.current?.geometry;
    if (g) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = sailBase[i * 3];
        const y = sailBase[i * 3 + 1];
        const nx = x / 0.9;
        const ny = (y + 0.95) / 1.9;
        p.setZ(i, -(1 - nx * nx) * (0.12 + 0.2 * ny) * (1 + 0.12 * Math.sin(t * 1.3 + ny * 3 + nx)));
      }
      p.needsUpdate = true;
      g.computeVertexNormals();
    }

    const flick = 1 + Math.sin(t * 11) * 0.05 + Math.sin(t * 5.3) * 0.08;
    if (lamp.current) lamp.current.intensity = 5 * flick;
    if (lamp2.current) lamp2.current.intensity = 3 * flick;

    wake.uniforms.uTime.value = t;
    wake.uniforms.uAlpha.value = vis * Math.max(0, 1 - world.boatRise * 0.6);
    tint.set("#ffffff");
  });

  return (
    <group ref={root} position={[0, -1.15, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} material={wake} renderOrder={1}>
        <planeGeometry args={[3.6, 7]} />
      </mesh>
      <group ref={body}>
        <mesh geometry={hull}>
          <meshStandardMaterial color="#3a2216" roughness={0.72} metalness={0.05} side={DoubleSide} />
        </mesh>
        <mesh geometry={deck}>
          <meshStandardMaterial color="#8d6038" roughness={0.85} side={DoubleSide} />
        </mesh>
        {/* gunwale stripe */}
        <mesh position={[0, 0.275, 0.4]}>
          <boxGeometry args={[0.02, 0.02, 0.01]} />
          <meshBasicMaterial color="#c8893c" />
        </mesh>
        {/* stern cabin */}
        <mesh position={[0, 0.55, 1.1]}>
          <boxGeometry args={[0.78, 0.5, 0.62]} />
          <meshStandardMaterial color="#4b2c1a" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.85, 1.1]}>
          <boxGeometry args={[0.92, 0.07, 0.76]} />
          <meshStandardMaterial color="#2c180e" roughness={0.8} />
        </mesh>
        {/* mast, yard, boom */}
        <mesh position={[0, 1.55, -0.2]}>
          <cylinderGeometry args={[0.034, 0.045, 2.6, 8]} />
          <meshStandardMaterial color="#2a1a10" roughness={0.9} />
        </mesh>
        <mesh position={[0, 2.5, -0.2]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.026, 0.026, 2.0, 8]} />
          <meshStandardMaterial color="#2a1a10" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.72, -0.2]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.024, 0.024, 1.9, 8]} />
          <meshStandardMaterial color="#2a1a10" roughness={0.9} />
        </mesh>
        <mesh ref={sail} position={[0, 1.61, -0.17]}>
          <planeGeometry args={[1.8, 1.9, 10, 12]} />
          <meshStandardMaterial
            map={tex}
            side={DoubleSide}
            roughness={1}
            emissive="#4a2a14"
            emissiveMap={tex}
            emissiveIntensity={0.35}
          />
        </mesh>
        {/* pennant */}
        <mesh position={[0.22, 2.9, -0.2]}>
          <planeGeometry args={[0.44, 0.16]} />
          <meshBasicMaterial color="#c43b2a" side={DoubleSide} />
        </mesh>
        {/* lanterns: bow and stern */}
        <group position={[0, 0.62, -1.5]}>
          <mesh>
            <sphereGeometry args={[0.07, 12, 12]} />
            <meshBasicMaterial color="#ffb36b" toneMapped={false} />
          </mesh>
          <pointLight ref={lamp2} color="#ffa24d" intensity={3} distance={5} decay={2} />
        </group>
        <group position={[0.34, 1.0, 1.36]}>
          <mesh>
            <sphereGeometry args={[0.08, 12, 12]} />
            <meshBasicMaterial color="#ffc07a" toneMapped={false} />
          </mesh>
          <pointLight ref={lamp} color="#ffa24d" intensity={5} distance={6} decay={2} />
        </group>
      </group>
    </group>
  );
}
