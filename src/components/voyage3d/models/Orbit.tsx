"use client";

import { useAnimations, useGLTF, useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { voyage } from "../store";
import { glow } from "./kit";

/** Hack2Future: high orbit. The Earth below, a station, and an astronaut adrift. */

/** Lights most of the face we see, leaving a terminator for the city lights. */
const SUN = new THREE.Vector3(1, 0.3, 0.4).normalize();
const RADIUS = 130;
const ATMO = 1.045;

type EarthMaps = Record<"day" | "night" | "clouds" | "normal" | "ocean", THREE.Texture>;

/** Day map, night lights, drifting clouds with their shadows, ocean glint and limb haze. */
function earthMaterial(maps: EarthMaps) {
  return new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uDay: { value: maps.day },
      uNight: { value: maps.night },
      uClouds: { value: maps.clouds },
      uNormal: { value: maps.normal },
      uOcean: { value: maps.ocean },
      uSun: { value: SUN.clone() },
      uTime: { value: 0 },
      uFade: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vN; varying vec3 vE; varying vec3 vNo; varying vec3 vW;
      void main(){
        vUv = uv;
        // tangent frame of the sphere's uv layout: u runs east, v runs north
        vec3 p = normalize(position);
        vec3 east = normalize(vec3(p.z, 0.0, -p.x) + vec3(1e-5, 0.0, 0.0));
        mat3 m = mat3(modelMatrix);
        vN = normalize(m * normal); vE = normalize(m * east); vNo = normalize(m * cross(p, east));
        vW = (modelMatrix * vec4(position,1.0)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uDay, uNight, uClouds, uNormal, uOcean;
      uniform vec3 uSun; uniform float uTime, uFade;
      varying vec2 vUv; varying vec3 vN; varying vec3 vE; varying vec3 vNo; varying vec3 vW;
      void main(){
        vec3 eastW = normalize(vE), northW = normalize(vNo);
        vec3 n0 = normalize(vN);
        vec3 tn = texture2D(uNormal, vUv).xyz * 2.0 - 1.0;
        vec3 n = normalize(n0 + (eastW * tn.x + northW * tn.y) * 0.45);
        vec3 v = normalize(cameraPosition - vW);

        float ndl0 = dot(n0, uSun);
        float day = smoothstep(-0.18, 0.22, ndl0);

        vec2 cuv = vUv + vec2(uTime * 0.0009, 0.0);
        float cloud = texture2D(uClouds, cuv).r;
        // cloud shadows fall a little away from the sun
        vec2 away = vec2(dot(uSun, eastW), dot(uSun, northW)) * 0.0022;
        float shade = texture2D(uClouds, cuv + vec2(away.x * 0.5, away.y)).r;

        vec3 albedo = texture2D(uDay, vUv).rgb * (1.0 - shade * 0.45);
        float ocean = texture2D(uOcean, vUv).r;
        float diff = max(dot(n, uSun) * 0.9 + 0.1, 0.0) * smoothstep(-0.2, 0.05, ndl0);
        vec3 col = albedo * diff * 1.7;

        // sun glint off open water
        vec3 h = normalize(uSun + v);
        float nh = max(dot(n0, h), 0.0);
        float glint = (pow(nh, 160.0) * 2.4 + pow(nh, 18.0) * 0.12) * ocean * (1.0 - cloud);
        col += vec3(1.0, 0.86, 0.66) * glint * day;

        // clouds, lit by the sun with a warm edge at the terminator
        vec3 cloudLit = mix(vec3(1.0, 0.62, 0.42), vec3(1.0), smoothstep(0.0, 0.3, ndl0)) * max(ndl0 * 1.6 + 0.04, 0.0);
        col = mix(col, cloudLit, cloud * 0.92);

        // city lights where the night side is clear
        vec3 lights = texture2D(uNight, vUv).rgb;
        col += lights * vec3(1.0, 0.78, 0.5) * (1.0 - day) * (1.0 - cloud * 0.85) * 2.6;

        // atmosphere seen edge-on: blue haze on the day limb, a thin orange band at the terminator
        float fres = pow(1.0 - max(dot(n0, v), 0.0), 3.0);
        float dusk = exp(-pow(ndl0 * 5.0, 2.0));
        vec3 haze = vec3(0.32, 0.58, 1.0) * smoothstep(-0.25, 0.4, ndl0) * 1.4 + vec3(1.0, 0.45, 0.2) * dusk * 0.5;
        col = mix(col, haze, fres * 0.75);

        gl_FragColor = vec4(col, uFade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** The glow around the planet: brightest at the limb and gone by the shell's edge, so there is no hard rim. */
function atmosphereMaterial() {
  // how far the shell's back face turns toward us right at the planet's silhouette
  const edge = Math.sqrt(1 - 1 / (ATMO * ATMO));
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uSun: { value: SUN.clone() }, uEdge: { value: edge }, uFade: { value: 0 } },
    vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vW;
      void main(){ vN = normalize(mat3(modelMatrix) * normal); vW = (modelMatrix * vec4(position,1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW,1.0); }`,
    fragmentShader: /* glsl */ `uniform vec3 uSun; uniform float uEdge, uFade; varying vec3 vN; varying vec3 vW;
      void main(){
        vec3 n = normalize(vN);
        vec3 v = normalize(cameraPosition - vW);
        float glow = pow(clamp(abs(dot(n, v)) / uEdge, 0.0, 1.0), 3.0);
        float sun = dot(n, uSun);
        float lit = smoothstep(-0.45, 0.5, sun);
        float dusk = exp(-pow(sun * 4.0, 2.0));
        vec3 c = (vec3(0.28, 0.52, 1.0) * lit * 1.5 + vec3(1.0, 0.5, 0.25) * dusk * 0.35 + vec3(0.02, 0.04, 0.12)) * glow;
        gl_FragColor = vec4(c * uFade, 1.0);
      }`,
  });
}

const EARTH_MAPS = ["day", "night", "clouds", "normal", "ocean"] as const;

function earthUrls() {
  // 4K on desktop, 2K on phones; the normal and ocean masks only come in 2K
  const k = window.matchMedia("(max-width: 820px), (pointer: coarse)").matches ? 2 : 4;
  return EARTH_MAPS.map((id) => `/textures/earth/${id}-${id === "normal" || id === "ocean" ? 2 : k}k.webp`);
}

/** The planet eases in only once the camera has climbed out of the sky, so it never hangs over the sea. */
export const earthFade = (y: number) => THREE.MathUtils.smoothstep(y, 175, 290);

function Earth() {
  const [urls] = useState(earthUrls);
  const tex = useTexture(urls);
  const gl = useThree((s) => s.gl);
  const root = useRef<THREE.Group>(null!);
  const spin = useRef<THREE.Mesh>(null!);
  const born = useRef(-1);
  const { earth, atmo } = useMemo(() => {
    const aniso = Math.min(8, gl.capabilities.getMaxAnisotropy());
    tex.forEach((t, i) => {
      t.colorSpace = i < 2 ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      t.anisotropy = aniso;
      t.wrapS = THREE.RepeatWrapping;
      t.needsUpdate = true;
    });
    const [day, night, clouds, normal, ocean] = tex;
    return { earth: earthMaterial({ day, night, clouds, normal, ocean }), atmo: atmosphereMaterial() };
  }, [tex, gl]);
  useEffect(() => () => {
    earth.dispose();
    atmo.dispose();
  }, [earth, atmo]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (born.current < 0) born.current = t;
    // also ease in after the textures arrive, in case they land while the planet is already in view
    const f = earthFade(state.camera.position.y) * THREE.MathUtils.smoothstep(t - born.current, 0, 1.2);
    earth.uniforms.uFade.value = f;
    earth.uniforms.uTime.value = t;
    atmo.uniforms.uFade.value = f;
    root.current.visible = f > 0.002;
    // India faces the camera on arrival; the planet keeps turning, slowly
    spin.current.rotation.y = 3.05 + t * 0.004;
  });

  return (
    <group ref={root} position={[110, -205, -300]} rotation={[0.35, 0, 0.25]} visible={false}>
      <mesh ref={spin} material={earth} renderOrder={1}>
        <sphereGeometry args={[RADIUS, 160, 96]} />
      </mesh>
      <mesh material={atmo} scale={ATMO} renderOrder={2}>
        <sphereGeometry args={[RADIUS, 96, 64]} />
      </mesh>
    </group>
  );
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
  // nothing up here is drawn, or even loaded, until the voyage is close
  const [near, setNear] = useState(false);

  useFrame((state) => {
    const show = state.camera.position.y > 40;
    root.current.visible = show;
    if (!near && voyage.smooth > 3.2) setNear(true);
  });

  return (
    <group ref={root} position={props.position} visible={false}>
      {near && (
        <Suspense fallback={null}>
          <Earth />
        </Suspense>
      )}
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
