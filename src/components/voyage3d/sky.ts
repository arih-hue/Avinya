import * as THREE from "three";

/** Lighting mood for one stage. Blended continuously as the voyage advances. */
export interface Mood {
  top: THREE.Color;
  mid: THREE.Color;
  horizon: THREE.Color;
  sun: THREE.Color;
  /** sun elevation / azimuth in radians */
  sunEl: number;
  sunAz: number;
  sunSize: number;
  stars: number;
  fog: THREE.Color;
  fogD: number;
  water: THREE.Color;
  light: THREE.Color;
  lightI: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiI: number;
}

const c = (hex: string) => new THREE.Color(hex);

const mood = (m: Omit<Mood, "top" | "mid" | "horizon" | "sun" | "fog" | "water" | "light" | "hemiSky" | "hemiGround"> & Record<"top" | "mid" | "horizon" | "sun" | "fog" | "water" | "light" | "hemiSky" | "hemiGround", string>): Mood => ({
  ...m,
  top: c(m.top), mid: c(m.mid), horizon: c(m.horizon), sun: c(m.sun), fog: c(m.fog), water: c(m.water),
  light: c(m.light), hemiSky: c(m.hemiSky), hemiGround: c(m.hemiGround),
});

const dusk = mood({
  top: "#1b1440", mid: "#7a3a6a", horizon: "#ff9a5c", sun: "#ffd3a0", sunEl: 0.035, sunAz: 0.06, sunSize: 1,
  stars: 0.15, fog: "#d77a62", fogD: 0.0042, water: "#1a2238", light: "#ffb27a", lightI: 2.4,
  hemiSky: "#ffb48a", hemiGround: "#2a1830", hemiI: 0.9,
});
const desert = mood({
  top: "#2a2350", mid: "#a2566a", horizon: "#ffc074", sun: "#ffe0a8", sunEl: 0.07, sunAz: 0.42, sunSize: 1.1,
  stars: 0.05, fog: "#e0966a", fogD: 0.0036, water: "#20283c", light: "#ffc58a", lightI: 2.8,
  hemiSky: "#ffcf9c", hemiGround: "#3a2228", hemiI: 1.0,
});
const neon = mood({
  top: "#05031a", mid: "#2a0b46", horizon: "#b0207a", sun: "#ff5fb0", sunEl: -0.02, sunAz: -0.5, sunSize: 0.8,
  stars: 0.7, fog: "#2d0d3e", fogD: 0.0048, water: "#0a0a1e", light: "#b46cff", lightI: 0.7,
  hemiSky: "#6a3bd0", hemiGround: "#12051c", hemiI: 0.7,
});
const lanterns = mood({
  top: "#060a24", mid: "#1c1e4e", horizon: "#e07a3a", sun: "#ffb46a", sunEl: -0.04, sunAz: 0.5, sunSize: 0.6,
  stars: 0.9, fog: "#3a2a44", fogD: 0.0038, water: "#0c1226", light: "#8aa0ff", lightI: 0.5,
  hemiSky: "#6070c0", hemiGround: "#1e1220", hemiI: 0.6,
});
const thin = mood({
  top: "#000006", mid: "#05092a", horizon: "#3a5ab0", sun: "#ffffff", sunEl: 0.25, sunAz: 0.9, sunSize: 0.5,
  stars: 1, fog: "#0a1030", fogD: 0.0012, water: "#05081a", light: "#cfe0ff", lightI: 1.6,
  hemiSky: "#5a78c0", hemiGround: "#05060f", hemiI: 0.4,
});
const space = mood({
  top: "#000002", mid: "#02030c", horizon: "#0a1236", sun: "#ffffff", sunEl: 0.3, sunAz: 1.1, sunSize: 0.45,
  stars: 1, fog: "#000000", fogD: 0, water: "#000000", light: "#f4f6ff", lightI: 2.6,
  hemiSky: "#3a4a80", hemiGround: "#000000", hemiI: 0.35,
});

/** One mood per stage, in STAGES order. */
export const MOODS: Mood[] = [dusk, dusk, desert, neon, lanterns, thin, space];

export function blendMood(s: number, out: Mood) {
  const i = Math.min(MOODS.length - 2, Math.max(0, Math.floor(s)));
  const t = THREE.MathUtils.clamp(s - i, 0, 1);
  const a = MOODS[i];
  const b = MOODS[i + 1];
  for (const k of Object.keys(a) as (keyof Mood)[]) {
    const av = a[k];
    const bv = b[k];
    if (av instanceof THREE.Color) (out[k] as THREE.Color).lerpColors(av, bv as THREE.Color, t);
    else (out[k] as number) = THREE.MathUtils.lerp(av, bv as number, t);
  }
  return out;
}

export const blankMood = (): Mood => {
  const m = { ...dusk } as Mood;
  for (const k of Object.keys(m) as (keyof Mood)[]) {
    const val = m[k];
    if (val instanceof THREE.Color) (m[k] as THREE.Color) = val.clone();
  }
  return m;
};

export function sunDirection(m: Mood, out: THREE.Vector3) {
  // azimuth 0 = straight down the -z sailing line
  return out.set(Math.sin(m.sunAz) * Math.cos(m.sunEl), Math.sin(m.sunEl), -Math.cos(m.sunAz) * Math.cos(m.sunEl)).normalize();
}

/** Gradient dome with a sun, a soft horizon band and stars. Drawn behind everything. */
export function createSkyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color() },
      uMid: { value: new THREE.Color() },
      uHorizon: { value: new THREE.Color() },
      uSun: { value: new THREE.Color() },
      uSunDir: { value: new THREE.Vector3(0, 0.1, -1) },
      uSunSize: { value: 1 },
      uStars: { value: 0 },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop, uMid, uHorizon, uSun, uSunDir;
      uniform float uSunSize, uStars, uTime;
      varying vec3 vDir;
      float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        // the band of horizon colour is widest toward the sun
        float sunSide = max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(uSunDir.x, 0.0, uSunDir.z))), 0.0);
        float band = exp(-max(h, 0.0) * mix(9.0, 4.0, sunSide));
        vec3 col = mix(uMid, uTop, smoothstep(0.05, 0.75, h));
        col = mix(col, uHorizon, band);
        // below the horizon: a dark reflection of the horizon colour, seen only in water reflections
        col = mix(col, uHorizon * 0.35, smoothstep(0.0, -0.08, h));
        float s = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSun * (pow(s, 900.0 / uSunSize) * 6.0 + pow(s, 60.0) * 0.45 + pow(s, 8.0) * 0.18);
        // stars: a hashed grid on the dome, twinkling
        vec3 g = floor(d * 620.0);
        float r = hash(g);
        float star = step(0.9978, r) * smoothstep(0.02, 0.25, h);
        star *= 0.55 + 0.45 * sin(uTime * (1.5 + r * 3.0) + r * 40.0);
        col += vec3(star) * uStars * (0.35 + 0.9 * fract(r * 91.0));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}
