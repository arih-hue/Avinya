import * as THREE from "three";

/** Small deterministic helpers shared by the procedural models. */

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(x: number, y: number, seed: number) {
  const s = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

/** 2D value noise, roughly in [0, 1]. */
export function noise2(x: number, y: number, seed = 0) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed), b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed), d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

export function fbm(x: number, y: number, seed = 0, oct = 4) {
  let v = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) {
    v += noise2(x * f, y * f, seed + i * 13) * amp;
    f *= 2.03;
    amp *= 0.5;
  }
  return v;
}

export interface IslandSpec {
  radius: number;
  /** plateau height */
  height: number;
  seed: number;
  /** colours from waterline up */
  shore: string;
  low: string;
  high: string;
  /** 0 = gentle hill, 1 = sheer cliff */
  cliff?: number;
  /** flat plateau radius as a fraction of radius */
  plateau?: number;
}

/**
 * An island as a displaced disc: beach, slope or cliff, then a buildable plateau.
 * Returns the geometry and a height sampler so props can sit on the ground.
 */
export function islandGeometry(spec: IslandSpec) {
  const { radius: R, height: H, seed, cliff = 0.5, plateau = 0.55 } = spec;
  const rings = 72, segs = 160;
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const shore = new THREE.Color(spec.shore), low = new THREE.Color(spec.low), high = new THREE.Color(spec.high);
  const tmp = new THREE.Color();

  // cliff width: how much of the radius the drop from plateau to beach takes
  const drop = THREE.MathUtils.lerp(0.36, 0.1, cliff);
  const foot = 0.16;
  const heightAt = (x: number, z: number) => {
    const ang = Math.atan2(z, x);
    // the coastline wobbles so the island never reads as a circle
    const edge = R * (0.8 + 0.34 * fbm(Math.cos(ang) * 1.7 + 5, Math.sin(ang) * 1.7 + 5, seed, 3));
    const r = Math.hypot(x, z) / edge;
    if (r >= 1.2) return -2;
    const rough = fbm(x * 0.35, z * 0.35, seed + 7, 4) - 0.5;
    let h: number;
    if (r < plateau) {
      h = H * (1 + 0.05 * rough);
    } else if (r < plateau + drop) {
      // the cliff face, with ledges
      const t = (r - plateau) / drop;
      const k = 1 - t * t * (3 - 2 * t);
      h = H * (foot + (1 - foot) * k) + rough * H * 0.25 * Math.sin(Math.PI * t);
      h += Math.sin(h * 2.6 + rough * 4) * 0.12 * H * 0.1;
    } else {
      // the apron and beach
      const t = THREE.MathUtils.clamp((r - plateau - drop) / (1.1 - plateau - drop), 0, 1);
      h = THREE.MathUtils.lerp(H * foot, -1.4, Math.pow(t, 0.8)) + rough * 0.8 * (1 - t);
    }
    return h;
  };

  for (let i = 0; i <= rings; i++) {
    const rr = (i / rings) * R * 1.25;
    for (let j = 0; j < segs; j++) {
      const a = (j / segs) * Math.PI * 2;
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      const y = i === 0 ? heightAt(0, 0) : heightAt(x, z);
      pos.push(x, y, z);
      const k = THREE.MathUtils.clamp(y / H, 0, 1);
      if (y < 0.5) tmp.copy(shore);
      else tmp.copy(low).lerp(high, THREE.MathUtils.smoothstep(k, 0.25, 0.9));
      // horizontal rock strata
      const band = noise2(y * 2.2, seed, seed + 5);
      const n = (0.86 + 0.22 * noise2(x * 0.6, z * 0.6, seed + 11)) * (0.88 + 0.24 * band);
      col.push(tmp.r * n, tmp.g * n, tmp.b * n);
    }
  }
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < segs; j++) {
      const a = i * segs + j, b = i * segs + ((j + 1) % segs);
      const c2 = (i + 1) * segs + j, d = (i + 1) * segs + ((j + 1) % segs);
      idx.push(a, b, c2, b, d, c2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return { geometry: g, heightAt };
}

/** Canvas texture helper; the draw callback paints at the given size. */
export function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, srgb = true) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Glowing material that bloom picks up: colour multiplied past 1. */
export function glow(color: string, intensity = 3) {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), toneMapped: false });
  return m;
}
