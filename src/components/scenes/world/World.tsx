"use client";

import { Suspense, useState, useSyncExternalStore } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { world } from "@/lib/world-store";
import { getWorldRunning, subscribeWorldRunning } from "@/lib/world-control";
import { WorldQuad } from "./WorldQuad";
import { SceneLights } from "./SceneLights";
import { Boat } from "../ocean/Boat";
import { Atmosphere } from "../ocean/Atmosphere";
import { Fireworks } from "../carnival/Fireworks";
import { SpaceScene } from "../space/SpaceScene";

export interface WorldProps {
  quality: "high" | "low";
  onReady?: () => void;
}

function Rig() {
  // subtle camera drift from the pointer, kept tiny so the plates never feel detached
  useFrame((state) => {
    const c = state.camera;
    c.position.x += (world.pointerX * 0.18 - c.position.x) * 0.04;
    c.position.y += (1.4 + world.pointerY * 0.08 - c.position.y) * 0.04;
    c.lookAt(0, 0.2, 0);
  });
  return null;
}

function Scene({ quality }: { quality: "high" | "low" }) {
  const high = quality === "high";
  return (
    <>
      <Rig />
      <SceneLights />
      <Environment resolution={64} frames={1}>
        <Lightformer form="rect" intensity={2.2} color="#ffb070" position={[-5, 2, -4]} scale={[6, 3, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#ff4fa0" position={[5, 1, 3]} scale={[5, 3, 1]} />
        <Lightformer form="ring" intensity={1.2} color="#7ad7ff" position={[0, 5, 2]} scale={4} />
      </Environment>
      <WorldQuad quality={quality} />
      <Atmosphere count={high ? 900 : 360} />
      <Fireworks />
      <BoatFit />
      <SpaceScene starCount={high ? 2600 : 1000} />
      {high && (
        <EffectComposer multisampling={4} enableNormalPass={false}>
          <Bloom mipmapBlur luminanceThreshold={0.62} luminanceSmoothing={0.25} intensity={0.55} />
        </EffectComposer>
      )}
    </>
  );
}

/** Scales the boat down on narrow viewports so it always reads as a whole ship. */
function BoatFit() {
  const [fit, setFit] = useState(1);
  useFrame((state) => {
    const f = Math.min(1, state.viewport.width / 8.2);
    if (Math.abs(f - fit) > 0.01) setFit(f);
  });
  return <Boat scale={fit} />;
}

export default function World({ quality, onReady }: WorldProps) {
  const running = useSyncExternalStore(subscribeWorldRunning, getWorldRunning, () => true);
  const [dpr, setDpr] = useState(quality === "high" ? 1.5 : 1.15);

  return (
    <Canvas
      className="!absolute inset-0"
      frameloop={running ? "always" : "never"}
      dpr={[1, dpr]}
      flat
      gl={{ antialias: false, powerPreference: "high-performance", alpha: false, stencil: false }}
      camera={{ fov: 34, position: [0, 1.4, 8], near: 0.1, far: 120 }}
      onCreated={({ gl }) => {
        gl.setClearColor("#05030a");
        world.ready = true;
        onReady?.();
      }}
    >
      <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(1, d - 0.25))} flipflops={3}>
        <Suspense fallback={null}>
          <Scene quality={quality} />
        </Suspense>
      </PerformanceMonitor>
    </Canvas>
  );
}
