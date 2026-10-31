"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { AdditiveBlending, Group } from "three";

/** Passes left→right every ~26s while the space chapter is active. */
export function Spacecraft() {
  const g = useRef<Group>(null);
  const viewport = useThree((s) => s.viewport);
  useFrame((state) => {
    if (!g.current) return;
    const cycle = (state.clock.elapsedTime % 26) / 26;
    const w = viewport.width * 1.1;
    g.current.position.x = -w + cycle * w * 2.2;
    g.current.position.y = viewport.height * 0.2 + Math.sin(cycle * 6.0) * 0.25;
    g.current.rotation.z = Math.sin(cycle * 6.0) * 0.12 + 0.04;
  });
  return (
    <group ref={g} rotation={[0, 0.25, 0]}>
      <group rotation={[0, 0, -Math.PI / 2]}>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.17, 0.2, 1.1, 14]} />
          <meshStandardMaterial color="#cfd5df" metalness={0.65} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.95, 0]}>
          <coneGeometry args={[0.17, 0.7, 14]} />
          <meshStandardMaterial color="#e6e9ef" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0.3, -0.15, 0]} rotation={[0, 0, -0.5]}>
          <boxGeometry args={[0.07, 0.55, 0.9]} />
          <meshStandardMaterial color="#7a8394" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[-0.3, -0.15, 0]} rotation={[0, 0, 0.5]}>
          <boxGeometry args={[0.07, 0.55, 0.9]} />
          <meshStandardMaterial color="#7a8394" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, -0.45, 0]}>
          <sphereGeometry args={[0.16, 12, 12]} />
          <meshBasicMaterial color="#ffb36b" toneMapped={false} />
        </mesh>
        <mesh position={[0, -1.15, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.15, 1.4, 12, 1, true]} />
          <meshBasicMaterial color="#ff8a3d" transparent opacity={0.45} blending={AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
