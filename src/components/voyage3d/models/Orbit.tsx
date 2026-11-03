"use client";

import { useAnimations, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { voyage } from "../store";
import { glow } from "./kit";

/** Hack2Future: high orbit. A living planet below, a station, and an astronaut adrift. */

const NOISE = /* glsl */ `
  float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f);
    return mix(mix(mix(h3(i), h3(i+vec3(1,0,0)), f.x), mix(h3(i+vec3(0,1,0)), h3(i+vec3(1,1,0)), f.x), f.y),
               mix(mix(h3(i+vec3(0,0,1)), h3(i+vec3(1,0,1)), f.x), mix(h3(i+vec3(0,1,1)), h3(i+vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm3(vec3 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * n3(p); p *= 2.07; a *= 0.5; } return v; }
`;

function planetMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uSun: { value: new THREE.Vector3(1, 0.3, 0.4).normalize() }, uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vP; varying vec3 vW;
      void main(){ vP = position; vN = normalize(mat3(modelMatrix) * normal); vW = (modelMatrix * vec4(position,1.0)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uSun; uniform float uTime;
      varying vec3 vN; varying vec3 vP; varying vec3 vW;
      ${NOISE}
      void main(){
        vec3 p = normalize(vP);
        float land = fbm3(p * 2.4 + 3.0);
        float isLand = smoothstep(0.52, 0.56, land);
        vec3 ocean = mix(vec3(0.02, 0.07, 0.2), vec3(0.04, 0.2, 0.38), smoothstep(0.3, 0.52, land));
        vec3 ground = mix(vec3(0.16, 0.3, 0.14), vec3(0.45, 0.36, 0.22), smoothstep(0.56, 0.75, land));
        ground = mix(ground, vec3(0.9), smoothstep(0.82, 0.95, abs(p.y)));
        vec3 col = mix(ocean, ground, isLand);
        float clouds = smoothstep(0.56, 0.8, fbm3(p * 7.0 + vec3(uTime * 0.01, 0.0, 0.0)));
        col = mix(col, vec3(1.0), clouds * 0.85);
        vec3 n = normalize(vN);
        float diff = dot(n, uSun);
        float day = smoothstep(-0.12, 0.25, diff);
        vec3 lit = col * (0.04 + 1.25 * max(diff, 0.0));
        // city lights on the night side, warm, along the coasts
        float cities = step(0.82, n3(p * 90.0)) * isLand * (1.0 - clouds) * smoothstep(0.6, 0.53, land + 0.02);
        lit += vec3(1.0, 0.62, 0.3) * cities * (1.0 - day) * 1.6;
        // ocean glint
        vec3 v = normalize(cameraPosition - vW);
        float spec = pow(max(dot(reflect(-uSun, n), v), 0.0), 60.0) * (1.0 - isLand) * (1.0 - clouds);
        lit += vec3(1.0, 0.9, 0.75) * spec * 0.8;
        gl_FragColor = vec4(lit, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

function atmosphereMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uSun: { value: new THREE.Vector3(1, 0.3, 0.4).normalize() } },
    vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vW;
      void main(){ vN = normalize(mat3(modelMatrix) * normal); vW = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW,1.0); }`,
    fragmentShader: /* glsl */ `uniform vec3 uSun; varying vec3 vN; varying vec3 vW;
      void main(){
        vec3 v = normalize(cameraPosition - vW);
        float rim = pow(1.0 - abs(dot(normalize(vN), v)), 3.0);
        float lit = smoothstep(-0.4, 0.6, dot(normalize(vN), uSun));
        vec3 c = mix(vec3(0.25, 0.45, 1.0), vec3(0.55, 0.8, 1.0), lit) * rim * (0.25 + lit * 1.6);
        gl_FragColor = vec4(c, rim);
      }`,
  });
}

function Station() {
  const g = useRef<THREE.Group>(null!);
  useFrame((_, dt) => {
    g.current.rotation.y += dt * 0.08;
  });
  const panel = <meshStandardMaterial color="#1e3a8a" metalness={0.8} roughness={0.25} emissive="#0a1a50" emissiveIntensity={0.6} />;
  const hull = <meshStandardMaterial color="#e6e8ee" metalness={0.6} roughness={0.35} />;
  return (
    <group ref={g} position={[34, 14, -40]} rotation={[0.3, 0, 0.2]}>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.9, 0.9, 8, 16]} />
        {hull}
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[4.5, 0.35, 10, 48]} />
        {hull}
      </mesh>
      {[-6.5, 6.5].map((x) => (
        <mesh key={x} position={[x, 0, 0]}>
          <boxGeometry args={[4.5, 0.06, 2.2]} />
          {panel}
        </mesh>
      ))}
      <mesh position={[4.1, 0, 0]}>
        <sphereGeometry args={[0.18, 8, 6]} />
        <primitive object={glow("#ff4040", 6)} attach="material" />
      </mesh>
    </group>
  );
}

function Astronaut() {
  const group = useRef<THREE.Group>(null!);
  const { scene, animations } = useGLTF("/models/astronaut.glb");
  const { actions, mixer } = useAnimations(animations, group);
  const waved = useRef(false);

  useEffect(() => {
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.frustumCulled = false;
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat) mat.envMapIntensity = 0.8;
      }
    });
    actions.floating?.reset().fadeIn(0.5).play();
  }, [scene, actions]);

  // wave once on arrival, then drift again
  useEffect(() => {
    const done = (e: { action: THREE.AnimationAction }) => {
      if (e.action === actions.wave) {
        actions.floating?.reset().fadeIn(0.6).play();
        actions.wave?.fadeOut(0.6);
      }
    };
    mixer.addEventListener("finished", done);
    return () => mixer.removeEventListener("finished", done);
  }, [mixer, actions]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    group.current.rotation.set(Math.sin(t * 0.3) * 0.12, -0.6 + Math.sin(t * 0.17) * 0.35, 0.15 + Math.sin(t * 0.23) * 0.1);
    group.current.position.y = -2 + Math.sin(t * 0.5) * 0.4;
    if (!waved.current && voyage.smooth > 5.85 && actions.wave) {
      waved.current = true;
      const w = actions.wave;
      w.reset().setLoop(THREE.LoopOnce, 1);
      w.clampWhenFinished = true;
      w.fadeIn(0.5).play();
      actions.floating?.fadeOut(0.5);
    }
  });

  return (
    <group ref={group} position={[8, -1, 20]} scale={2.8}>
      <primitive object={scene} />
      <pointLight position={[-1.4, 1.8, 2]} color="#cfe6ff" intensity={30} distance={12} decay={2} />
      <pointLight position={[1.6, 2.6, -1.6]} color="#8fd0ff" intensity={22} distance={10} decay={2} />
    </group>
  );
}

export function Orbit(props: { position: THREE.Vector3 }) {
  const root = useRef<THREE.Group>(null!);
  const planet = useMemo(planetMaterial, []);
  const atmo = useMemo(atmosphereMaterial, []);
  // nothing up here is drawn, or even loaded, until the voyage is close
  const [near, setNear] = useState(false);

  useFrame((state) => {
    const show = state.camera.position.y > 40;
    root.current.visible = show;
    if (!near && voyage.smooth > 3.2) setNear(true);
    planet.uniforms.uTime.value = state.clock.elapsedTime;
  });

  return (
    <group ref={root} position={props.position} visible={false}>
      <group position={[110, -205, -300]} rotation={[0.35, 0, 0.25]}>
        <mesh material={planet}>
          <sphereGeometry args={[130, 128, 80]} />
        </mesh>
        <mesh material={atmo} scale={1.06}>
          <sphereGeometry args={[130, 64, 48]} />
        </mesh>
      </group>
      {/* a small grey moon on the far side */}
      <mesh position={[-90, 40, -260]}>
        <sphereGeometry args={[9, 32, 24]} />
        <meshStandardMaterial color="#9a9aa4" roughness={1} />
      </mesh>
      <Station />
      {near && (
        <Suspense fallback={null}>
          <Astronaut />
        </Suspense>
      )}
    </group>
  );
}
