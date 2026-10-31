"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Group } from "three";
import { world } from "@/lib/world-store";
import { Planet } from "./Planet";
import { Astronaut } from "./Astronaut";
import { Station } from "./Station";
import { Spacecraft } from "./Spacecraft";
import { Stars } from "./Stars";

const ease = (x: number) => x * x * (3 - 2 * x);

/** Everything that exists only once the voyage leaves the water. */
export function SpaceScene({ starCount }: { starCount: number }) {
  const root = useRef<Group>(null);
  const planet = useRef<Group>(null);
  const astro = useRef<Group>(null);
  const station = useRef<Group>(null);
  const camera = useThree((s) => s.camera);
  const viewport = useThree((s) => s.viewport);

  useFrame(() => {
    const s = world.space;
    if (root.current) root.current.visible = s > 0.02;
    if (s <= 0.02) return;

    const far = viewport.getCurrentViewport(camera, [0, 0, -10]);
    const near = viewport.getCurrentViewport(camera, [0, 0, -1]);
    const rise = ease(Math.min(1, Math.max(0, (s - 0.25) / 0.75)));
    const portrait = viewport.width < viewport.height;

    if (planet.current) {
      planet.current.position.set(
        far.width * (portrait ? 0.18 : 0.3),
        -far.height * (portrait ? 0.34 : 0.3) - (1 - rise) * far.height * 0.8,
        -10,
      );
      planet.current.scale.setScalar((portrait ? far.width * 0.62 : far.height * 0.52) / 5);
    }
    if (astro.current) {
      astro.current.position.set(near.width * (portrait ? 0.18 : 0.22), near.height * (portrait ? 0.22 : 0.16), -1);
      astro.current.scale.setScalar(ease(Math.min(1, Math.max(0, (s - 0.5) / 0.5))) * (portrait ? 0.85 : 1.15));
    }
    if (station.current) {
      station.current.position.set(near.width * (portrait ? -0.18 : 0.02) * 1.0, near.height * 0.36, -7);
      station.current.scale.setScalar(ease(Math.min(1, Math.max(0, (s - 0.4) / 0.6))) * 0.9);
    }
  });

  return (
    <group ref={root} visible={false}>
      <Stars count={starCount} />
      <group ref={planet}>
        <Planet radius={5} />
      </group>
      <group ref={astro}>
        <Astronaut />
      </group>
      <group ref={station}>
        <Station />
      </group>
      <Spacecraft />
    </group>
  );
}
