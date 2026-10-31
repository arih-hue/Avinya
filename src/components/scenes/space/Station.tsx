"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, Group, RepeatWrapping, SRGBColorSpace } from "three";

function panelTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0b1a3a";
  g.fillRect(0, 0, 256, 128);
  g.strokeStyle = "#4a78d8";
  g.lineWidth = 2;
  for (let x = 0; x <= 256; x += 32) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, 128);
    g.stroke();
  }
  for (let y = 0; y <= 128; y += 32) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(256, y);
    g.stroke();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

export function Station() {
  const g = useRef<Group>(null);
  const panel = useMemo(panelTexture, []);
  useFrame((state) => {
    if (g.current) {
      g.current.rotation.y = state.clock.elapsedTime * 0.08 + 0.6;
      g.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.1) * 0.08 + 0.1;
    }
  });
  return (
    <group ref={g}>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.22, 0.22, 1.7, 16]} />
        <meshStandardMaterial color="#d6dbe4" roughness={0.45} metalness={0.4} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.85, 0.06, 10, 48]} />
        <meshStandardMaterial color="#aeb6c4" roughness={0.4} metalness={0.6} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} rotation={[0, 0, (i * Math.PI) / 2]}>
          <boxGeometry args={[0.04, 1.7, 0.04]} />
          <meshStandardMaterial color="#8d96a6" metalness={0.6} roughness={0.4} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, s * 1.35, 0]} rotation={[0, 0, 0]}>
          <boxGeometry args={[0.04, 1.2, 0.9]} />
          <meshStandardMaterial map={panel} emissiveMap={panel} emissive="#3b66c4" emissiveIntensity={0.55} roughness={0.35} metalness={0.5} />
        </mesh>
      ))}
      <mesh position={[0.9, 0, 0]}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshBasicMaterial color="#ff4a3a" toneMapped={false} />
      </mesh>
    </group>
  );
}
