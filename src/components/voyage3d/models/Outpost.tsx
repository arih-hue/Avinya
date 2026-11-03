"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { fbm, glow, islandGeometry, noise2, rng } from "./kit";

/** Day 1, The Last Outpost: a sandstone citadel on a desert mesa, a beacon burning on its keep. */

const SAND = "#c98d58";
const STONE = "#b07448";
const DARK = "#5e3524";

function Tower({ x, z, y, r, h }: { x: number; z: number; y: number; r: number; h: number }) {
  const merlons = useRef<THREE.InstancedMesh>(null!);
  const n = Math.max(6, Math.round(r * 7));
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      m.makeRotationY(-a).setPosition(Math.cos(a) * r * 1.02, h + 0.25, Math.sin(a) * r * 1.02);
      merlons.current.setMatrixAt(i, m);
    }
    merlons.current.instanceMatrix.needsUpdate = true;
  }, [n, r, h]);
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[r, r * 1.12, h, 18]} />
        <meshStandardMaterial color={STONE} roughness={0.95} />
      </mesh>
      <mesh position={[0, h + 0.04, 0]}>
        <cylinderGeometry args={[r * 1.08, r * 1.08, 0.18, 18]} />
        <meshStandardMaterial color={SAND} roughness={0.95} />
      </mesh>
      <instancedMesh ref={merlons} args={[undefined, undefined, n]} castShadow>
        <boxGeometry args={[0.32, 0.5, 0.3]} />
        <meshStandardMaterial color={STONE} roughness={0.95} />
      </instancedMesh>
      {/* arrow slits */}
      {[0.35, 0.62].map((f) => (
        <mesh key={f} position={[0, h * f, r * 1.0]}>
          <planeGeometry args={[0.14, 0.6]} />
          <meshBasicMaterial color={DARK} />
        </mesh>
      ))}
    </group>
  );
}

/** A straight crenellated wall between two points on the plateau. */
function Wall({ a, b, y, h }: { a: [number, number]; b: [number, number]; y: number; h: number }) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const n = Math.floor(len / 0.8);
  const merlons = useRef<THREE.InstancedMesh>(null!);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      m.makeTranslation(-len / 2 + (i + 0.5) * (len / n), h + 0.22, 0);
      merlons.current.setMatrixAt(i, m);
    }
    merlons.current.instanceMatrix.needsUpdate = true;
  }, [n, len, h]);
  return (
    <group position={[(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2]} rotation={[0, -ang, 0]}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[len, h, 0.7]} />
        <meshStandardMaterial color={STONE} roughness={0.95} />
      </mesh>
      <instancedMesh ref={merlons} args={[undefined, undefined, n]} castShadow>
        <boxGeometry args={[0.4, 0.44, 0.7]} />
        <meshStandardMaterial color={STONE} roughness={0.95} />
      </instancedMesh>
    </group>
  );
}

/** A frond: a narrow leaf that arches out and droops, built once and shared. */
function frondGeometry() {
  const g = new THREE.PlaneGeometry(0.5, 2.6, 1, 10);
  g.translate(0, 1.3, 0);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const t = y / 2.6;
    // taper to a point, arch outward and droop at the tip
    p.setX(i, p.getX(i) * (1 - t * 0.85) * Math.sin(Math.PI * Math.min(1, t * 1.2 + 0.15)));
    p.setZ(i, y * 0.9);
    p.setY(i, Math.sin(t * Math.PI * 0.8) * 1.0 - t * t * 1.4);
  }
  g.computeVertexNormals();
  return g;
}
let frond: THREE.BufferGeometry | null = null;

function Palm({ x, z, y, s, lean }: { x: number; z: number; y: number; s: number; lean: number }) {
  const trunk = useMemo(() => {
    const pts = Array.from({ length: 6 }, (_, i) => new THREE.Vector3(Math.sin(i / 5) * lean, (i / 5) * 4, 0));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.14, 6);
  }, [lean]);
  frond ??= frondGeometry();
  const top: [number, number, number] = [Math.sin(1) * lean, 4, 0];
  return (
    <group position={[x, y, z]} scale={s} rotation={[0, x * 3.1, 0]}>
      <mesh geometry={trunk} castShadow>
        <meshStandardMaterial color="#6b4a2c" roughness={1} />
      </mesh>
      <group position={top}>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} geometry={frond!} rotation={[0, (i / 8) * Math.PI * 2 + i * 0.2, 0]} castShadow>
            <meshStandardMaterial color={i % 2 ? "#4a6a2e" : "#3c5a26"} roughness={0.9} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** The side of the island that faces the sea lane (toward the camera), as an angle in the island's xz plane. */
const SEA = 2.42;
const SANDSTONE = ["#c98d58", "#b97c4a", "#d49a62", "#a86d40", "#c2854f"];

/** A Rajput-style domed pavilion: four slender pillars under a small dome. */
function Chhatri({ y, r }: { y: number; r: number }) {
  return (
    <group position={[0, y, 0]}>
      {[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b], i) => (
        <mesh key={i} position={[a * r * 0.62, 0.55, b * r * 0.62]} castShadow>
          <cylinderGeometry args={[0.09, 0.11, 1.1, 6]} />
          <meshStandardMaterial color={SAND} roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[0, 1.15, 0]} castShadow>
        <boxGeometry args={[r * 1.6, 0.16, r * 1.6]} />
        <meshStandardMaterial color={STONE} roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.2, 0]} castShadow>
        <sphereGeometry args={[r * 0.7, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#d9a066" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.2 + r * 0.7 + 0.15, 0]}>
        <coneGeometry args={[0.07, 0.4, 6]} />
        <meshStandardMaterial color="#c9902a" metalness={0.7} roughness={0.35} />
      </mesh>
    </group>
  );
}

/** A saffron pennant that ripples in the wind. */
function Banner({ position, size = 1 }: { position: [number, number, number]; size?: number }) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(1.3 * size, 0.55 * size, 12, 2).translate(0.65 * size, 0, 0);
    g.userData.rest = Float32Array.from((g.attributes.position as THREE.BufferAttribute).array as Float32Array);
    return g;
  }, [size]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const p = geo.attributes.position as THREE.BufferAttribute;
    const r = geo.userData.rest as Float32Array;
    for (let i = 0; i < p.count; i++) {
      const x = r[i * 3];
      p.setZ(i, Math.sin(x * 5 - t * 6 + position[0]) * 0.12 * x);
      p.setY(i, r[i * 3 + 1] * (1 - (x * 0.25) / size));
    }
    p.needsUpdate = true;
  });
  return (
    <group position={position}>
      <mesh position={[0, -0.9 * size, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 2 * size, 5]} />
        <meshStandardMaterial color="#3a2418" />
      </mesh>
      <mesh geometry={geo}>
        <meshStandardMaterial color="#ff8a1e" emissive="#ff5a00" emissiveIntensity={0.35} side={THREE.DoubleSide} roughness={0.8} />
      </mesh>
    </group>
  );
}

type HeightFn = (x: number, z: number) => number;

/** Rocks tumbled around the foot of the mesa, and a few sea stacks standing off the coast. */
function Rocks({ heightAt }: { heightAt: HeightFn }) {
  const boulders = useRef<THREE.InstancedMesh>(null!);
  const geo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 1);
    const p = g.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).multiplyScalar(0.8 + 0.35 * noise2(v.x * 2 + 3, v.z * 2 + v.y, 9));
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const placed = useMemo(() => {
    const r = rng(31);
    const out: { x: number; y: number; z: number; s: [number, number, number]; ry: number }[] = [];
    for (let tries = 0; tries < 900 && out.length < 60; tries++) {
      const a = r() * Math.PI * 2, d = 12 + r() * 18;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      const h = heightAt(x, z);
      if (h < -0.8 || h > 3) continue;
      const k = 0.4 + r() * r() * 2.2;
      out.push({ x, y: h - k * 0.2, z, s: [k * (0.8 + r() * 0.6), k * (0.5 + r() * 0.5), k * (0.8 + r() * 0.6)], ry: r() * 6.3 });
    }
    return out;
  }, [heightAt]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    placed.forEach((b, i) => {
      q.setFromEuler(e.set(0, b.ry, 0));
      m.compose(new THREE.Vector3(b.x, b.y, b.z), q, new THREE.Vector3(...b.s));
      boulders.current.setMatrixAt(i, m);
      boulders.current.setColorAt(i, c.set(SANDSTONE[i % SANDSTONE.length]).multiplyScalar(0.8));
    });
    boulders.current.instanceMatrix.needsUpdate = true;
  }, [placed]);

  const stacks = useMemo(() => {
    const make = (seed: number, h: number, r0: number) => {
      const g = new THREE.CylinderGeometry(r0 * 0.7, r0, h, 14, 10);
      const p = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const n = 0.75 + 0.5 * fbm(Math.atan2(z, x) * 1.3 + seed, y * 0.35, seed, 3);
        const ledge = 1 + 0.06 * Math.sin(y * 2.4 + seed);
        p.setXYZ(i, x * n * ledge, y, z * n * ledge);
      }
      g.translate(0, h / 2 - 1, 0);
      g.computeVertexNormals();
      return g;
    };
    return [
      { g: make(3, 13, 2.6), a: SEA + 1.75, d: 34 },
      { g: make(7, 8, 1.8), a: SEA + 1.2, d: 31 },
      { g: make(5, 10, 2.1), a: SEA - 1.15, d: 33 },
    ];
  }, []);

  return (
    <>
      <instancedMesh ref={boulders} args={[geo, undefined, placed.length]} castShadow receiveShadow>
        <meshStandardMaterial roughness={1} />
      </instancedMesh>
      {stacks.map((s, i) => (
        <mesh key={i} geometry={s.g} position={[Math.cos(s.a) * s.d, 0, Math.sin(s.a) * s.d]} castShadow receiveShadow>
          <meshStandardMaterial color={SANDSTONE[i + 1]} roughness={1} />
        </mesh>
      ))}
    </>
  );
}

/** A flat arch: a rectangle with a round head, base at y = 0, centred on x. */
function archShape(w: number, h: number) {
  const s = new THREE.Shape();
  const r = w / 2;
  s.moveTo(-r, 0);
  s.lineTo(-r, h - r);
  s.absarc(0, h - r, r, Math.PI, 0, true);
  s.lineTo(r, 0);
  s.lineTo(-r, 0);
  return s;
}

/**
 * Everything built, in a frame turned so local +x faces the sea lane. That keeps the
 * gate, the cliff stair and the jetty on the side the voyage sees.
 */
function Fort({ heightAt }: { heightAt: HeightFn }) {
  const hAt = useMemo(() => {
    const cs = Math.cos(SEA), sn = Math.sin(SEA);
    return (lx: number, lz: number) => heightAt(lx * cs - lz * sn, lx * sn + lz * cs);
  }, [heightAt]);
  const H = hAt(0, 0);
  const fire = useRef<THREE.PointLight>(null!);
  const flame = useRef<THREE.Mesh>(null!);
  const flameMat = useMemo(() => glow("#ff9a3a", 7), []);
  const windowMat = useMemo(() => glow("#ffb060", 2.4), []);
  const gateMat = useMemo(() => glow("#ff9a4a", 1.7), []);
  const torchMat = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 2.6, 0.8), toneMapped: false }), []);
  const houses = useRef<THREE.InstancedMesh>(null!);
  const windows = useRef<THREE.InstancedMesh>(null!);
  const steps = useRef<THREE.InstancedMesh>(null!);
  const torches = useRef<THREE.InstancedMesh>(null!);

  // the curtain wall: a pentagon whose first wall faces the sea
  const ring = useMemo(() => {
    const pts: [number, number][] = [];
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 5 + (i / 5) * Math.PI * 2;
      pts.push([Math.cos(a) * 8.5, Math.sin(a) * 8.5]);
    }
    return pts;
  }, []);
  const gateX = 8.5 * Math.cos(Math.PI / 5);

  // a town of flat-roofed houses packed between the keep and the walls
  const town = useMemo(() => {
    const r = rng(12);
    const out: { x: number; z: number; w: number; d: number; h: number; a: number }[] = [];
    for (let tries = 0; tries < 400 && out.length < 34; tries++) {
      const a = r() * Math.PI * 2, d = 4.6 + r() * 2.4;
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.32) continue; // keep the gate street clear
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      const w = 1.1 + r() * 1.1, dd = 1.1 + r() * 1.1;
      if (out.some((o) => Math.hypot(o.x - x, o.z - z) < (o.w + w) * 0.5)) continue;
      out.push({ x, z, w, d: dd, h: 1.1 + r() * 1.9, a });
    }
    return out;
  }, []);

  // the stair: down from the gate, following the cliff, to the waterline
  const stair = useMemo(() => {
    const out: { x: number; y: number; z: number; rise: number }[] = [];
    let last = H;
    for (let x = gateX + 0.8; x < 30; x += 0.55) {
      const z = Math.sin((x - gateX) * 0.16) * 1.6;
      const g = hAt(x, z);
      const y = Math.min(last, Math.max(g, 0.35));
      out.push({ x, y, z, rise: last - y });
      last = y;
      if (g < 0.2) break;
    }
    return out;
  }, [hAt, H, gateX]);
  const shore = stair[stair.length - 1] ?? { x: 20, z: 0, y: 0.4 };

  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    const v = new THREE.Vector3(), sc = new THREE.Vector3();
    const r = rng(5);
    let wi = 0;
    town.forEach((t, i) => {
      q.setFromEuler(e.set(0, -t.a, 0));
      const y = hAt(t.x, t.z) - 0.2;
      m.compose(v.set(t.x, y + t.h / 2, t.z), q, sc.set(t.w, t.h, t.d));
      houses.current.setMatrixAt(i, m);
      houses.current.setColorAt(i, c.set(SANDSTONE[i % SANDSTONE.length]));
      // one or two lit windows on the outward face
      for (let k = 0; k < 2; k++) {
        if (r() < 0.35) continue;
        const along = (k - 0.5) * t.d * 0.45;
        const ox = Math.cos(t.a) * (t.w / 2 + 0.02) - Math.sin(t.a) * along;
        const oz = Math.sin(t.a) * (t.w / 2 + 0.02) + Math.cos(t.a) * along;
        q.setFromEuler(e.set(0, -t.a + Math.PI / 2, 0));
        m.compose(v.set(t.x + ox, y + t.h * 0.55, t.z + oz), q, sc.set(0.32, 0.5, 1));
        windows.current.setMatrixAt(wi++, m);
      }
    });
    windows.current.count = wi;
    houses.current.instanceMatrix.needsUpdate = true;
    windows.current.instanceMatrix.needsUpdate = true;

    stair.forEach((s, i) => {
      q.identity();
      m.compose(v.set(s.x, s.y - 0.6, s.z), q, sc.set(0.62, 1.2 + s.rise, 1.5));
      steps.current.setMatrixAt(i, m);
    });
    steps.current.instanceMatrix.needsUpdate = true;

    // torches: along the stair, on the wall-walks and either side of the gate
    let ti = 0;
    const torch = (x: number, y: number, z: number) => {
      m.makeTranslation(x, y, z);
      torches.current.setMatrixAt(ti++, m);
    };
    stair.forEach((s, i) => {
      if (i % 6 === 3) torch(s.x, s.y + 0.9, s.z + (i % 12 === 3 ? 0.9 : -0.9));
    });
    ring.forEach((p, i) => {
      const n = ring[(i + 1) % 5];
      torch((p[0] + n[0]) / 2, H + 3.9, (p[1] + n[1]) / 2);
    });
    torch(gateX + 0.6, H + 3.2, 1.9);
    torch(gateX + 0.6, H + 3.2, -1.9);
    torches.current.count = ti;
    torches.current.instanceMatrix.needsUpdate = true;
  }, [town, stair, ring, hAt, H, gateX]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const f = 0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.3 + 1);
    fire.current.intensity = 260 * f;
    flame.current.scale.set(1, 0.85 + 0.3 * f, 1);
    const g = 0.8 + 0.2 * Math.sin(t * 17) * Math.sin(t * 5.1);
    torchMat.color.setRGB(6 * g, 2.6 * g, 0.8 * g);
  });

  return (
    <group rotation={[0, -SEA, 0]}>
      {ring.map((p, i) => (
        <group key={i}>
          <Tower x={p[0]} z={p[1]} y={H - 0.3} r={1.5} h={6 + (i % 2) * 1.5} />
          {i % 2 === 0 ? (
            <group position={[p[0], H - 0.3, p[1]]}>
              <Chhatri y={6.3} r={1.1} />
            </group>
          ) : (
            <Banner position={[p[0], H - 0.3 + 9.7, p[1]]} />
          )}
          {i === 0 ? (
            // the sea wall is split by the gatehouse
            <>
              <Wall a={p} b={[gateX, -1.9]} y={H - 0.3} h={3.6} />
              <Wall a={[gateX, 1.9]} b={ring[1]} y={H - 0.3} h={3.6} />
            </>
          ) : (
            <Wall a={p} b={ring[(i + 1) % 5]} y={H - 0.3} h={3.6} />
          )}
        </group>
      ))}

      {/* gatehouse: two bastions and a lit arch */}
      <group position={[gateX, H - 0.3, 0]}>
        {[-1.55, 1.55].map((z) => (
          <group key={z}>
            <mesh position={[0, 2.6, z]} castShadow receiveShadow>
              <boxGeometry args={[1.8, 5.2, 1.2]} />
              <meshStandardMaterial color={SAND} roughness={0.95} />
            </mesh>
            <group position={[0, 5.2, z]}>
              <Chhatri y={0} r={0.7} />
            </group>
          </group>
        ))}
        <mesh position={[0, 4.3, 0]} castShadow>
          <boxGeometry args={[1.8, 1.4, 2]} />
          <meshStandardMaterial color={STONE} roughness={0.95} />
        </mesh>
        <mesh position={[0.91, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={gateMat}>
          <shapeGeometry args={[archShape(1.9, 3.6)]} />
        </mesh>
        <pointLight position={[2.2, 2.2, 0]} color="#ff9a4a" intensity={70} distance={18} decay={2} />
      </group>

      {/* the town */}
      <instancedMesh ref={houses} args={[undefined, undefined, town.length]} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={windows} args={[undefined, windowMat, town.length * 2]}>
        <planeGeometry args={[1, 1]} />
      </instancedMesh>

      {/* the keep: two tiers, jharokha balconies, a gilded dome and the beacon */}
      <group position={[0, H - 0.2, 0]}>
        <mesh position={[0, 3, 0]} castShadow receiveShadow>
          <boxGeometry args={[6, 6, 6]} />
          <meshStandardMaterial color={SAND} roughness={0.95} />
        </mesh>
        <mesh position={[0, 6.15, 0]} castShadow>
          <boxGeometry args={[6.5, 0.3, 6.5]} />
          <meshStandardMaterial color={STONE} roughness={0.95} />
        </mesh>
        <mesh position={[0, 7.9, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.2, 3.4, 4.2]} />
          <meshStandardMaterial color="#d49a62" roughness={0.95} />
        </mesh>
        <mesh position={[0, 9.75, 0]} castShadow>
          <boxGeometry args={[4.7, 0.3, 4.7]} />
          <meshStandardMaterial color={STONE} roughness={0.95} />
        </mesh>
        <mesh position={[0, 9.9, 0]} castShadow>
          <sphereGeometry args={[1.9, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#d9a066" roughness={0.45} metalness={0.25} />
        </mesh>
        <mesh position={[0, 12.4, 0]} castShadow>
          <coneGeometry args={[0.2, 1.4, 8]} />
          <meshStandardMaterial color="#c9902a" metalness={0.7} roughness={0.35} />
        </mesh>
        <Banner position={[0, 14.6, 0]} size={1.3} />
        {/* balconies and lit windows on the sea face */}
        {[-1.7, 0, 1.7].map((z) => (
          <group key={z}>
            <mesh position={[3.25, 4.4, z]} castShadow>
              <boxGeometry args={[0.6, 1.3, 1.1]} />
              <meshStandardMaterial color="#d49a62" roughness={0.9} />
            </mesh>
            <mesh position={[3.3, 5.15, z]} castShadow>
              <boxGeometry args={[0.85, 0.14, 1.35]} />
              <meshStandardMaterial color={STONE} roughness={0.9} />
            </mesh>
            <mesh position={[3.56, 3.9, z]} rotation={[0, Math.PI / 2, 0]} material={windowMat}>
              <shapeGeometry args={[archShape(0.6, 0.95)]} />
            </mesh>
            <mesh position={[2.11, 7.4, z * 0.8]} rotation={[0, Math.PI / 2, 0]} material={windowMat}>
              <shapeGeometry args={[archShape(0.45, 1)]} />
            </mesh>
          </group>
        ))}
        <mesh position={[3.01, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={gateMat}>
          <shapeGeometry args={[archShape(1.3, 2.4)]} />
        </mesh>
        {/* beacon brazier on the upper roof */}
        <group position={[1.6, 9.9, 1.6]}>
          <mesh>
            <cylinderGeometry args={[0.45, 0.3, 0.5, 10]} />
            <meshStandardMaterial color="#3a2418" metalness={0.5} roughness={0.5} />
          </mesh>
          <mesh ref={flame} position={[0, 0.8, 0]} material={flameMat}>
            <coneGeometry args={[0.38, 1.4, 10]} />
          </mesh>
          <pointLight ref={fire} position={[0, 1.5, 0]} color="#ff8a3a" distance={60} decay={2} />
        </group>
      </group>

      {/* the cliff stair, down to a timber jetty */}
      <instancedMesh ref={steps} args={[undefined, undefined, stair.length]} castShadow receiveShadow>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#b98256" roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={torches} args={[undefined, torchMat, stair.length + 8]}>
        <sphereGeometry args={[0.13, 8, 6]} />
      </instancedMesh>
      <group position={[shore.x, 0, shore.z]}>
        <mesh position={[4.2, 0.62, 0]} castShadow receiveShadow>
          <boxGeometry args={[9, 0.18, 1.8]} />
          <meshStandardMaterial color="#6b4428" roughness={0.9} />
        </mesh>
        {Array.from({ length: 6 }, (_, i) =>
          [-0.85, 0.85].map((z) => (
            <mesh key={`${i}${z}`} position={[0.6 + i * 1.6, -0.3, z]} castShadow>
              <cylinderGeometry args={[0.11, 0.13, 2, 6]} />
              <meshStandardMaterial color="#3e2716" roughness={1} />
            </mesh>
          )),
        )}
        <mesh position={[8.4, 1.5, 0.75]}>
          <cylinderGeometry args={[0.05, 0.05, 1.8, 5]} />
          <meshStandardMaterial color="#3e2716" />
        </mesh>
        <mesh position={[8.4, 2.45, 0.75]} material={torchMat}>
          <sphereGeometry args={[0.16, 10, 8]} />
        </mesh>
        <pointLight position={[8.4, 2.6, 0.75]} color="#ffa050" intensity={30} distance={12} decay={2} />
      </group>
    </group>
  );
}

export function Outpost(props: { position: THREE.Vector3 }) {
  const { geometry, heightAt } = useMemo(
    () =>
      islandGeometry({ radius: 25, height: 8.5, seed: 11, shore: "#e8c08a", low: "#c88a56", high: "#a8683e", cliff: 0.85, plateau: 0.5 }),
    [],
  );
  const palms = useMemo(() => {
    const r = rng(4);
    return Array.from({ length: 14 }, () => {
      const a = r() * Math.PI * 2;
      const d = 15 + r() * 9;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      return { x, z, y: heightAt(x, z) - 0.1, s: 1.2 + r() * 0.7, lean: 0.6 + r() * 1.2 };
    }).filter((p) => p.y > 0.3 && p.y < 3.5);
  }, [heightAt]);

  return (
    <group position={props.position}>
      <mesh geometry={geometry} receiveShadow castShadow>
        <meshStandardMaterial vertexColors roughness={1} />
      </mesh>
      <Rocks heightAt={heightAt} />
      <Fort heightAt={heightAt} />
      {palms.map((p, i) => (
        <Palm key={i} {...p} />
      ))}
    </group>
  );
}
