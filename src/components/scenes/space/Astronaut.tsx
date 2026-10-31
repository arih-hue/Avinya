"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CatmullRomCurve3, Group, Vector3 } from "three";

const suit = { color: "#e8ecf2", roughness: 0.55, metalness: 0.05 } as const;

export function Astronaut() {
  const g = useRef<Group>(null);
  const tether = useMemo(
    () =>
      new CatmullRomCurve3([
        new Vector3(0, 0.1, -0.3),
        new Vector3(-0.6, 0.2, -0.9),
        new Vector3(-1.4, -0.3, -1.4),
        new Vector3(-2.6, 0.2, -2.0),
        new Vector3(-4.2, -0.2, -2.8),
      ]),
    [],
  );
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (!g.current) return;
    g.current.rotation.set(0.25 + Math.sin(t * 0.3) * 0.18, -0.6 + t * 0.12, Math.sin(t * 0.25) * 0.3);
    g.current.position.y = Math.sin(t * 0.5) * 0.12;
  });

  return (
    <group ref={g}>
      {/* torso + backpack */}
      <mesh>
        <capsuleGeometry args={[0.27, 0.5, 8, 16]} />
        <meshStandardMaterial {...suit} />
      </mesh>
      <mesh position={[0, 0.05, -0.28]}>
        <boxGeometry args={[0.5, 0.62, 0.22]} />
        <meshStandardMaterial color="#c9d0da" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.08, 0.26]}>
        <boxGeometry args={[0.22, 0.16, 0.05]} />
        <meshStandardMaterial color="#ff6a3d" emissive="#ff6a3d" emissiveIntensity={0.6} />
      </mesh>
      {/* helmet */}
      <mesh position={[0, 0.66, 0.02]}>
        <sphereGeometry args={[0.27, 24, 24]} />
        <meshStandardMaterial {...suit} />
      </mesh>
      <mesh position={[0, 0.66, 0.12]} scale={[1, 0.82, 0.62]}>
        <sphereGeometry args={[0.215, 24, 24]} />
        <meshStandardMaterial color="#1a1206" metalness={0.95} roughness={0.12} emissive="#7a4a14" emissiveIntensity={0.3} />
      </mesh>
      {/* arms */}
      <group position={[0.34, 0.2, 0]} rotation={[0.2, 0, -0.85]}>
        <mesh position={[0, -0.2, 0]}>
          <capsuleGeometry args={[0.085, 0.34, 6, 12]} />
          <meshStandardMaterial {...suit} />
        </mesh>
      </group>
      <group position={[-0.34, 0.2, 0]} rotation={[-0.5, 0, 0.7]}>
        <mesh position={[0, -0.2, 0]}>
          <capsuleGeometry args={[0.085, 0.34, 6, 12]} />
          <meshStandardMaterial {...suit} />
        </mesh>
      </group>
      {/* legs */}
      <group position={[0.14, -0.5, 0]} rotation={[0.5, 0, -0.1]}>
        <mesh position={[0, -0.22, 0]}>
          <capsuleGeometry args={[0.11, 0.38, 6, 12]} />
          <meshStandardMaterial {...suit} />
        </mesh>
      </group>
      <group position={[-0.14, -0.5, 0]} rotation={[-0.2, 0, 0.15]}>
        <mesh position={[0, -0.22, 0]}>
          <capsuleGeometry args={[0.11, 0.38, 6, 12]} />
          <meshStandardMaterial {...suit} />
        </mesh>
      </group>
      {/* tether */}
      <mesh>
        <tubeGeometry args={[tether, 40, 0.012, 6, false]} />
        <meshStandardMaterial color="#ffb36b" emissive="#ff8a3d" emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
}
