"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, BackSide, Group, ShaderMaterial, Vector3 } from "three";

const planetMat = () =>
  new ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uLight: { value: new Vector3(-0.6, 0.45, 0.65).normalize() } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vP; varying vec3 vView;
      void main(){ vN = normalize(normalMatrix * normal); vP = position;
        vec4 mv = modelViewMatrix * vec4(position,1.0); vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `
      varying vec3 vN; varying vec3 vP; varying vec3 vView;
      uniform float uTime; uniform vec3 uLight;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }
      float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x), mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x), mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y), f.z); }
      float fbm(vec3 p){ float v=0.0,a=0.5; for(int i=0;i<5;i++){ v+=a*n3(p); p*=2.1; a*=0.5; } return v; }
      void main(){
        vec3 p = normalize(vP);
        float lat = p.y;
        float warp = fbm(p * 3.0 + vec3(uTime * 0.01, 0.0, 0.0));
        float bands = sin((lat + warp * 0.35) * 14.0) * 0.5 + 0.5;
        float cont = fbm(p * 2.2 + 4.0);
        vec3 deep = vec3(0.05, 0.12, 0.32), sea = vec3(0.1, 0.38, 0.62), land = vec3(0.62, 0.38, 0.22), cloud = vec3(0.92, 0.88, 0.95);
        vec3 base = mix(deep, sea, smoothstep(0.35, 0.6, cont));
        base = mix(base, land, smoothstep(0.55, 0.7, cont));
        base = mix(base, mix(vec3(0.55,0.35,0.7), cloud, bands), 0.35 * smoothstep(0.3, 0.8, fbm(p * 5.0 + warp)));
        float d = dot(normalize(vN), uLight);
        float lit = smoothstep(-0.12, 0.35, d);
        vec3 night = vec3(0.01, 0.015, 0.04) + vec3(0.9, 0.55, 0.2) * smoothstep(0.62, 0.8, fbm(p * 9.0)) * (1.0 - lit) * 0.35;
        vec3 col = mix(night, base * (0.25 + 0.95 * max(d, 0.0)), lit);
        float rim = pow(1.0 - max(dot(normalize(vN), vView), 0.0), 3.0);
        col += vec3(0.25, 0.5, 1.0) * rim * (0.25 + 0.75 * lit);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });

const atmoMat = () =>
  new ShaderMaterial({
    side: BackSide,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vView;
      void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0);
        vView = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `varying vec3 vN; varying vec3 vView;
      void main(){ float f = pow(max(dot(-vN, vView), 0.0), 2.4);
        gl_FragColor = vec4(vec3(0.25, 0.55, 1.0) * f * 1.1, f * 0.9);
        #include <colorspace_fragment> }`,
  });

export function Planet({ radius }: { radius: number }) {
  const spin = useRef<Group>(null);
  const mat = useMemo(planetMat, []);
  const atmo = useMemo(atmoMat, []);
  useFrame((state) => {
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    if (spin.current) spin.current.rotation.y = state.clock.elapsedTime * 0.012;
  });
  return (
    <group>
      <group ref={spin} rotation={[0.35, 0, 0.18]}>
        <mesh material={mat}>
          <sphereGeometry args={[radius, 96, 96]} />
        </mesh>
      </group>
      <mesh material={atmo} scale={1.07}>
        <sphereGeometry args={[radius, 64, 64]} />
      </mesh>
    </group>
  );
}
