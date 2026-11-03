"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Water } from "three/examples/jsm/objects/Water.js";
import { subscribeWorldRunning } from "@/lib/world-control";
import { PLACES, samplePose, type Pose } from "./path";
import { blankMood, blendMood, createSkyMaterial, sunDirection } from "./sky";
import { markReady, measureStages, stageAt, voyage } from "./store";
import { Boat } from "./models/Boat";
import { Carnival } from "./models/Carnival";
import { Orbit } from "./models/Orbit";
import { Outpost } from "./models/Outpost";
import { Pandemonium } from "./models/Pandemonium";

interface Tier {
  dpr: [number, number];
  mirror: number;
  shadows: number;
  msaa: number;
}
const TIERS: Tier[] = [
  { dpr: [0.75, 1], mirror: 256, shadows: 0, msaa: 0 },
  { dpr: [1, 1.25], mirror: 512, shadows: 1024, msaa: 2 },
  { dpr: [1, 1.6], mirror: 1024, shadows: 2048, msaa: 4 },
];

function startTier() {
  const phone = window.matchMedia("(max-width: 820px)").matches || window.matchMedia("(pointer: coarse)").matches;
  if (phone) return 0;
  const nav = navigator as Navigator & { deviceMemory?: number };
  return (nav.deviceMemory ?? 8) <= 4 || (navigator.hardwareConcurrency ?? 8) <= 4 ? 1 : 2;
}

const newPose = (): Pose => ({ cam: new THREE.Vector3(), look: new THREE.Vector3(), boat: new THREE.Vector3(), focus: new THREE.Vector3() });

function Scene({ tier, msaa }: { tier: Tier; msaa: number }) {
  const { camera, scene, size, invalidate, setFrameloop } = useThree();
  const sky = useMemo(createSkyMaterial, []);
  const mood = useMemo(blankMood, []);
  const water = useMemo(() => {
    const normals = new THREE.TextureLoader().load("/textures/waternormals.jpg", () => invalidate());
    normals.wrapS = normals.wrapT = THREE.RepeatWrapping;
    const w = new Water(new THREE.PlaneGeometry(3000, 3000), {
      textureWidth: tier.mirror,
      textureHeight: tier.mirror,
      waterNormals: normals,
      sunDirection: new THREE.Vector3(0, 0.1, -1),
      sunColor: 0xffd3a0,
      waterColor: 0x1a2238,
      distortionScale: 2.6,
      fog: true,
    });
    w.rotation.x = -Math.PI / 2;
    w.material.uniforms.size.value = 2.2;
    w.material.transparent = true;
    return w;
    // the mirror size is fixed at creation; tier changes only touch the cheaper knobs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => () => {
    water.geometry.dispose();
    water.material.dispose();
  }, [water]);

  const dome = useRef<THREE.Mesh>(null!);
  const sun = useRef<THREE.DirectionalLight>(null!);
  const hemi = useRef<THREE.HemisphereLight>(null!);
  const boat = useRef<THREE.Group>(null!);
  const target = useMemo(() => new THREE.Object3D(), []);
  const goal = useMemo(newPose, []);
  const ahead = useMemo(newPose, []);
  const tmp = useMemo(() => ({ look: new THREE.Vector3(), back: new THREE.Vector3(), sunDir: new THREE.Vector3(), lightDir: new THREE.Vector3(), first: true, heading: 0, frames: 0 }), []);

  // stage keys follow layout, never measured inside the frame loop
  useEffect(() => {
    let raf = 0;
    const remeasure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        measureStages();
        invalidate();
      });
    };
    remeasure();
    window.addEventListener("resize", remeasure);
    document.fonts?.ready.then(remeasure);
    const ro = new ResizeObserver(remeasure);
    ro.observe(document.body);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", remeasure);
      ro.disconnect();
    };
  }, [invalidate]);

  // the opaque Events section covers the canvas; stop drawing underneath it
  useEffect(() => subscribeWorldRunning((on) => setFrameloop(on ? "always" : "never")), [setFrameloop]);

  useEffect(() => {
    const s = sun.current;
    s.castShadow = tier.shadows > 0;
    if (tier.shadows > 0) {
      s.shadow.mapSize.set(tier.shadows, tier.shadows);
      s.shadow.map?.dispose();
      s.shadow.map = null as unknown as THREE.WebGLRenderTarget;
      Object.assign(s.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 400 });
      s.shadow.camera.updateProjectionMatrix();
      s.shadow.bias = -0.0005;
      s.shadow.normalBias = 0.05;
    }
  }, [tier]);

  useFrame((state, rawDt) => {
    // a generous cap: slow devices should still catch up with the scroll, not trail it
    const dt = Math.min(rawDt, 0.1);
    const t = state.clock.elapsedTime;
    const reduced = voyage.reduced;

    voyage.s = stageAt(window.scrollY);
    voyage.smooth = tmp.first || reduced ? voyage.s : THREE.MathUtils.damp(voyage.smooth, voyage.s, 3.2, dt);
    const s = voyage.smooth;
    samplePose(s, goal);

    // Portrait screens can't keep the island off to one side of the copy: turn to face it,
    // back off so it fits across, and aim low so it sits in the top half above the text.
    const aspect = size.width / size.height;
    const k = THREE.MathUtils.clamp(aspect / 1.4, 0.4, 1);
    if (k < 1) {
      const w = THREE.MathUtils.clamp((1 - k) * 1.8, 0, 1);
      goal.look.lerp(goal.focus, w);
      tmp.back.subVectors(goal.cam, goal.look).setY(0).normalize();
      const space = goal.cam.y > 200;
      goal.cam.addScaledVector(tmp.back, (1 - k) * (space ? 14 : 40));
      goal.cam.y += (1 - k) * (space ? 0 : 6);
      goal.look.y -= (1 - k) * (space ? 6 : 30);
    }
    if (!reduced) {
      goal.cam.x += voyage.pointer.x * 0.8 * k;
      goal.cam.y += voyage.pointer.y * 0.4 + Math.sin(t * 0.5) * 0.08;
    }

    if (tmp.first) {
      camera.position.copy(goal.cam);
      tmp.look.copy(goal.look);
    }
    const lam = reduced ? 100 : 5;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, goal.cam.x, lam, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, goal.cam.y, lam, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, goal.cam.z, lam, dt);
    tmp.look.x = THREE.MathUtils.damp(tmp.look.x, goal.look.x, lam, dt);
    tmp.look.y = THREE.MathUtils.damp(tmp.look.y, goal.look.y, lam, dt);
    tmp.look.z = THREE.MathUtils.damp(tmp.look.z, goal.look.z, lam, dt);
    camera.lookAt(tmp.look);
    const cam = camera as THREE.PerspectiveCamera;
    const fov = aspect < 0.8 ? 58 : 46;
    if (cam.fov !== fov) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }

    // mood: sky, fog, water, lights
    blendMood(s, mood);
    sunDirection(mood, tmp.sunDir);
    dome.current.position.copy(camera.position);
    const u = sky.uniforms;
    u.uTop.value.copy(mood.top);
    u.uMid.value.copy(mood.mid);
    u.uHorizon.value.copy(mood.horizon);
    u.uSun.value.copy(mood.sun);
    u.uSunDir.value.copy(tmp.sunDir);
    u.uSunSize.value = mood.sunSize;
    u.uStars.value = mood.stars;
    u.uTime.value = t;

    const fog = scene.fog as THREE.FogExp2;
    fog.color.copy(mood.fog);
    fog.density = mood.fogD;

    const wu = water.material.uniforms;
    wu.time.value = t * 0.55;
    wu.sunDirection.value.copy(tmp.sunDir);
    wu.sunColor.value.copy(mood.sun);
    wu.waterColor.value.copy(mood.water);
    water.position.x = Math.round(camera.position.x / 50) * 50;
    water.position.z = Math.round(camera.position.z / 50) * 50;
    // the sea thins away as we climb, long before the planet eases in above it
    wu.alpha.value = 1 - THREE.MathUtils.smoothstep(camera.position.y, 70, 165);
    water.visible = wu.alpha.value > 0.002;

    target.position.copy(goal.boat).lerp(goal.look, 0.35).setY(0);
    sun.current.position.copy(target.position).addScaledVector(tmp.lightDir.copy(tmp.sunDir).setY(Math.max(0.35, tmp.sunDir.y)).normalize(), 160);
    sun.current.color.copy(mood.light);
    sun.current.intensity = mood.lightI;
    hemi.current.color.copy(mood.hemiSky);
    hemi.current.groundColor.copy(mood.hemiGround);
    hemi.current.intensity = mood.hemiI;

    // the boat: on the path, bow toward the next stop, riding the swell
    const b = boat.current;
    b.position.copy(goal.boat);
    samplePose(Math.min(6, s + 0.04), ahead);
    const dx = ahead.boat.x - goal.boat.x, dz = ahead.boat.z - goal.boat.z;
    if (dx * dx + dz * dz > 1e-4) tmp.heading = Math.atan2(-dx, -dz);
    const turn = Math.atan2(Math.sin(tmp.heading - b.rotation.y), Math.cos(tmp.heading - b.rotation.y));
    b.rotation.y += tmp.first ? turn : turn * (1 - Math.exp(-2 * dt));
    b.position.y = Math.sin(t * 1.1) * 0.12 + Math.sin(t * 0.63 + 1) * 0.08;
    b.rotation.x = Math.sin(t * 0.9) * 0.025;
    b.rotation.z = Math.sin(t * 0.7 + 0.5) * 0.04;
    b.visible = camera.position.y < 160;

    tmp.first = false;
    if (++tmp.frames === 2) markReady();
  });

  return (
    <>
      <fogExp2 attach="fog" args={["#d77a62", 0.004]} />
      <hemisphereLight ref={hemi} />
      <directionalLight ref={sun} target={target} />
      <primitive object={target} />
      <mesh ref={dome} frustumCulled={false} renderOrder={-1} material={sky}>
        <sphereGeometry args={[1200, 48, 24]} />
      </mesh>
      <primitive object={water} />
      <group ref={boat}>
        <Boat />
      </group>
      <Outpost position={PLACES.outpost} />
      <Pandemonium position={PLACES.pandemonium} />
      <Carnival position={PLACES.carnival} />
      <Orbit position={PLACES.orbit} />
      {/* MSAA stays at the starting tier so the composer buffers are never rebuilt */}
      <EffectComposer multisampling={msaa}>
        <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.75} radius={0.7} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <Vignette eskil={false} offset={0.2} darkness={0.6} />
      </EffectComposer>
    </>
  );
}

export default function VoyageCanvas() {
  const [start] = useState(() => {
    voyage.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return startTier();
  });
  const [tierIdx, setTierIdx] = useState(start);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      voyage.pointer.set((e.clientX / window.innerWidth) * 2 - 1, -((e.clientY / window.innerHeight) * 2 - 1));
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  return (
    <Canvas
      dpr={TIERS[tierIdx].dpr}
      shadows={TIERS[start].shadows > 0}
      camera={{ fov: 46, near: 0.3, far: 3000, position: [0, 4, 26] }}
      gl={{ antialias: false, powerPreference: "high-performance", toneMapping: THREE.NoToneMapping, stencil: false }}
    >
      <PerformanceMonitor flipflops={3} onDecline={() => setTierIdx((t) => Math.max(0, t - 1))} onFallback={() => setTierIdx(0)} />
      <Scene tier={TIERS[tierIdx]} msaa={TIERS[start].msaa} />
    </Canvas>
  );
}
