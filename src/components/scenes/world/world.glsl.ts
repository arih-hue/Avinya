export const worldVertex = /* glsl */ `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

/**
 * One full-screen pass composites: procedural sunset sky + ocean, the space
 * layer (nebula, stars, planet), then the three art plates on top with
 * per-island reveal masks. Math runs in linear light; textures are decoded
 * from sRGB on read and the result is encoded on write.
 */
export const worldFragment = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;

uniform vec2 uRes;
uniform float uTime, uIntro, uPush, uHorizon, uIsle;
uniform float uSpace, uTilt, uLit, uWheel, uFlick, uDust, uNeon;
uniform float uSunX, uSunY, uSunSize;
uniform vec3 uTop, uHorizonCol, uSunCol, uWater;
uniform vec3 uPlanet; // centre xy (uv), radius (fraction of height); z <= 0 disables

uniform sampler2D uT1, uT2, uT3;
uniform vec3 uHas, uAsp, uRev, uZoom;
uniform vec2 uPan1, uPan2, uPan3, uFoc1, uFoc2, uFoc3;

vec3 tex(sampler2D t, vec2 s) { return pow(texture2D(t, s).rgb, vec3(2.2)); }

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i), b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < OCT; i++) {
    v += a * vnoise(p);
    p = p * 2.03 + vec2(17.1, 9.7);
    a *= 0.5;
  }
  return v;
}
float h3(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float n3(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1.0, 0.0, 0.0)), f.x), mix(h3(i + vec3(0.0, 1.0, 0.0)), h3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
             mix(mix(h3(i + vec3(0.0, 0.0, 1.0)), h3(i + vec3(1.0, 0.0, 1.0)), f.x), mix(h3(i + vec3(0.0, 1.0, 1.0)), h3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
float fbm3(vec3 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * n3(p); p *= 2.1; a *= 0.5; }
  return v;
}
float bump(float x, float c, float w) { float d = (x - c) / w; return exp(-d * d); }

vec3 skyOcean(vec2 uv, float asp) {
  float hz = uHorizon - uTilt * 0.9;
  vec2 sunP = vec2(uSunX, hz + uSunY);
  vec3 col;

  if (uv.y >= hz) {
    float t = clamp((uv.y - hz) / (1.0 - hz + 0.001), 0.0, 1.0);
    col = mix(uHorizonCol, uTop, pow(t, 0.55));

    vec2 cp = vec2(uv.x * asp * 1.4 + uTime * 0.012, uv.y * 4.0);
    float c = fbm(cp * vec2(1.0, 2.2) + fbm(cp * 0.7) * 0.8);
    float cm = smoothstep(0.48, 0.8, c) * smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.55, 0.95, t));
    col = mix(col, mix(uHorizonCol, uSunCol, 0.35) * 0.85, cm * 0.55);

    vec2 d = (uv - sunP) * vec2(asp, 1.0);
    float r = length(d);
    col += uSunCol * (smoothstep(uSunSize, uSunSize * 0.88, r) * 1.2 + exp(-r * 3.2) * 0.55 + exp(-r * 14.0) * 0.4);

    float ridge = 0.03 * bump(uv.x, 0.68, 0.07) + 0.021 * bump(uv.x, 0.82, 0.05) + 0.015 * bump(uv.x, 0.93, 0.04);
    ridge += 0.004 * fbm(vec2(uv.x * 38.0, 3.0)) * step(0.004, ridge);
    float isle = (1.0 - smoothstep(hz + ridge - 0.0015, hz + ridge, uv.y)) * step(0.0005, ridge);
    col = mix(col, vec3(0.025, 0.018, 0.04), isle * 0.9 * uIsle);
  } else {
    float depth = (hz - uv.y) / max(hz, 0.001);
    float z = 1.0 / (depth * 1.8 + 0.06);
    vec2 wp = vec2((uv.x - 0.5) * asp * z * 4.5, z * 4.0 + uTime * 0.9);
    float w1 = sin(wp.x * 1.7 + wp.y * 0.9 + uTime * 0.8);
    float w2 = sin(wp.x * 3.1 - wp.y * 1.9 + uTime * 1.1);
    float w3 = fbm(wp * vec2(0.9, 0.6) + vec2(0.0, uTime * 0.15));
    float n = (w1 * 0.5 + w2 * 0.3 + (w3 - 0.5) * 1.6) * 0.5;

    float fres = pow(1.0 - clamp(depth * 1.15, 0.0, 1.0) * 0.85, 2.2);
    vec3 refl = mix(uHorizonCol, uTop, clamp(0.25 + n * 0.2, 0.0, 1.0)) * 0.9;
    col = mix(uWater, refl, clamp(fres + n * 0.06, 0.0, 1.0));

    float sx = (uv.x - sunP.x) * asp;
    float cw = mix(0.05, 0.42, depth);
    float column = exp(-pow(sx / cw, 2.0)) * (1.0 - depth * 0.55);
    float sparkle = smoothstep(0.45, 0.9, vnoise(wp * vec2(2.2, 1.6) + vec2(0.0, uTime * 0.4)) * 0.6 + n * 0.25 + 0.3);
    col += uSunCol * column * (0.25 + sparkle * 0.9) * 0.9;
    col = mix(col, uHorizonCol, exp(-depth * 14.0) * 0.8);
  }
  return col;
}

vec3 nebula(vec2 uv, float asp) {
  vec2 p = vec2(uv.x * asp, uv.y) * 1.6;
  float n1 = fbm(p + vec2(uTime * 0.004, 0.0));
  float n2 = fbm(p * 1.8 - n1 * 1.2 + 7.0);
  vec3 c = vec3(0.008, 0.01, 0.026);
  c += vec3(0.16, 0.05, 0.32) * pow(n1, 2.2) * 1.4;
  c += vec3(0.015, 0.22, 0.32) * pow(n2, 3.0) * 1.1;
  c += vec3(0.4, 0.08, 0.24) * pow(fbm(p * 3.0 + 13.0), 4.0) * 0.8;
  return c;
}

float starLayer(vec2 uv, float asp, float density, float seed) {
  vec2 g = uv * vec2(asp, 1.0) * density;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float h = hash(id + seed);
  vec2 off = (vec2(hash(id + seed + 3.1), hash(id + seed + 7.7)) - 0.5) * 0.6;
  float star = step(0.965, h) * smoothstep(0.2, 0.0, length(f - off));
  return star * (0.55 + 0.45 * sin(uTime * (0.8 + h * 3.0) + h * 60.0));
}

vec3 planetLayer(vec3 base, vec2 uv, float asp) {
  vec2 d = (uv - uPlanet.xy) * vec2(asp, 1.0) / uPlanet.z;
  float r = length(d);
  if (r > 1.6) return base;
  if (r < 1.0) {
    float z = sqrt(1.0 - r * r);
    vec3 n = vec3(d, z);
    float a = uTime * 0.012;
    vec3 p = vec3(cos(a) * n.x + sin(a) * n.z, n.y, -sin(a) * n.x + cos(a) * n.z);
    float warp = fbm3(p * 3.0);
    float cont = fbm3(p * 2.2 + 4.0);
    vec3 deep = vec3(0.05, 0.12, 0.32);
    vec3 sea = vec3(0.1, 0.38, 0.62);
    vec3 land = vec3(0.62, 0.38, 0.22);
    vec3 cloud = vec3(0.92, 0.88, 0.95);
    vec3 b = mix(deep, sea, smoothstep(0.35, 0.6, cont));
    b = mix(b, land, smoothstep(0.55, 0.7, cont));
    float bands = sin((p.y + warp * 0.35) * 14.0) * 0.5 + 0.5;
    b = mix(b, mix(vec3(0.55, 0.35, 0.7), cloud, bands), 0.35 * smoothstep(0.3, 0.8, fbm3(p * 5.0 + warp)));
    vec3 L = normalize(vec3(-0.6, 0.45, 0.65));
    float dd = dot(n, L);
    float lit = smoothstep(-0.12, 0.35, dd);
    vec3 night = vec3(0.01, 0.015, 0.04) + vec3(0.9, 0.55, 0.2) * smoothstep(0.62, 0.8, fbm3(p * 9.0)) * (1.0 - lit) * 0.35;
    vec3 c = mix(night, b * (0.25 + 0.95 * max(dd, 0.0)), lit);
    c += vec3(0.25, 0.5, 1.0) * pow(1.0 - z, 3.0) * (0.25 + 0.75 * lit);
    return mix(c, base, smoothstep(0.985, 1.0, r));
  }
  float g = exp(-(r - 1.0) * 9.0);
  return base + vec3(0.18, 0.42, 1.0) * g * 0.6;
}

// cover-fit of an image with CSS object-position semantics, plus zoom about view centre
vec2 plateST(vec2 uv, float imgAsp, vec2 foc, float zoom, vec2 pan, float asp) {
  vec2 scale = asp > imgAsp ? vec2(1.0, imgAsp / asp) : vec2(asp / imgAsp, 1.0);
  vec2 f = vec2(foc.x, 1.0 - foc.y);
  vec2 c = (1.0 - scale) * f + 0.5 * scale;
  return c + (uv - 0.5) * scale / zoom + pan;
}
float bounds(vec2 st) {
  vec2 a = smoothstep(vec2(-0.012), vec2(-0.001), st);
  vec2 b = smoothstep(vec2(-0.012), vec2(-0.001), 1.0 - st);
  return a.x * a.y * b.x * b.y;
}
float revealMask(float rev, vec2 uv, vec2 center, float asp, float seed, float streak) {
  float n = fbm(vec2(uv.x * asp * (2.0 + streak * 4.0) - uTime * 0.04 * streak + seed, uv.y * (5.0 + (1.0 - streak) * 4.0) + seed));
  float dist = length((uv - center) * vec2(asp * 0.55, 1.0));
  float field = clamp(0.6 * n + 0.5 * dist, 0.0, 1.1);
  return smoothstep(0.0, 0.35, rev * 1.5 - field);
}

vec2 rotateWheel(vec2 st, float imgAsp, float ang) {
  vec2 wc = vec2(0.275, 0.667);
  vec2 p = (st - wc) * vec2(imgAsp, 1.0);
  float r = length(p);
  float R = 0.172;
  float ring = smoothstep(0.012, 0.02, r) * (1.0 - smoothstep(R * 1.03, R * 1.12, r));
  float upper = smoothstep(-0.07, -0.01, p.y);
  float a = ang * ring * upper;
  float cs = cos(a);
  float sn = sin(a);
  p = vec2(cs * p.x - sn * p.y, sn * p.x + cs * p.y);
  return wc + p / vec2(imgAsp, 1.0);
}

void main() {
  vec2 uv = vUv;
  float asp = uRes.x / uRes.y;

  vec2 uvw = (uv - 0.5) / (1.0 + uPush) + 0.5;
  vec3 col = skyOcean(uvw, asp);

  float sp = clamp(uSpace * 1.5 - (1.0 - uv.y) * 0.45, 0.0, 1.0);
  if (uSpace > 0.001) {
    vec3 sc = nebula(uv, asp);
    sc += vec3(0.8, 0.9, 1.0) * (starLayer(uv, asp, 150.0, 1.0) * 0.9 + starLayer(uv, asp, 70.0, 5.0) * 1.3);
    if (uPlanet.z > 0.0) sc = planetLayer(sc, uv, asp);
    col = mix(col, sc, sp);
  }

  vec2 uvp = uv + vec2(0.0, uTilt);

  // ---- Day 1: The Last Outpost -------------------------------------------
  if (uHas.x > 0.5 && uRev.x > 0.001) {
    vec2 st = plateST(uvp, uAsp.x, uFoc1, uZoom.x, uPan1, asp);
    st.x += sin(st.y * 260.0 + uTime * 1.6) * 0.0005 * smoothstep(0.55, 0.0, st.y);
    float b1 = bounds(st);
    st = clamp(st, 0.0, 1.0);
    vec3 c = tex(uT1, st);
    float m = revealMask(uRev.x, uvp, vec2(0.35, 0.62), asp, 1.3, 1.0) * b1;
    float dv = fbm(vec2(uvp.x * asp * 3.0 - uTime * 0.12 - uRev.x * 2.0, uvp.y * 7.0));
    c += vec3(0.55, 0.32, 0.12) * smoothstep(0.45, 0.85, dv) * (0.05 + 0.22 * uDust);
    float band = smoothstep(0.4, 0.0, uvp.y) * (0.5 + 0.5 * fbm(vec2(uvp.x * asp * 2.5 - uTime * 0.08, uvp.y * 6.0)));
    c = mix(c, vec3(0.5, 0.27, 0.11), band * 0.82 * uDust);
    float g = pow(m * (1.0 - m) * 4.0, 2.0);
    c += vec3(1.0, 0.55, 0.18) * g * 0.7;
    col = mix(col, c, m);
  }

  // ---- Day 2: The Pandemonium ---------------------------------------------
  if (uHas.y > 0.5 && uRev.y > 0.001) {
    vec2 st0 = plateST(uvp, uAsp.y, uFoc2, uZoom.y, uPan2, asp);
    vec2 st = st0;
    float wl = 0.32;
    float inWater = smoothstep(wl + 0.01, wl - 0.02, st.y);
    float depthW = clamp((wl - st.y) / wl, 0.0, 1.0);
    vec3 c0 = tex(uT2, clamp(st0, 0.0, 1.0));
    float gate = smoothstep(0.03, 0.22, max(c0.r, c0.b));
    st.x += inWater * gate * sin(st.y * 210.0 + uTime * 1.7 + fbm(st * 14.0) * 6.0) * (0.0012 + 0.0035 * depthW);
    st = clamp(st, 0.0, 1.0);
    float m = revealMask(uRev.y, uvp, vec2(0.59, 0.72), asp, 4.1, 0.0) * bounds(st0);
    float g = pow(m * (1.0 - m) * 4.0, 2.0);
    float off = 0.007 * g * sin(uTime * 30.0 + uvp.y * 40.0);
    vec3 c = vec3(tex(uT2, clamp(st + vec2(off, 0.0), 0.0, 1.0)).r, tex(uT2, st).g, tex(uT2, clamp(st - vec2(off, 0.0), 0.0, 1.0)).b);
    float lum = dot(c, vec3(0.299, 0.587, 0.114));
    float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
    float neon = smoothstep(0.35, 0.8, lum) * smoothstep(0.12, 0.4, sat);
    float fl = sin(uTime * 19.0 + st.x * 60.0) * sin(uTime * 7.3 + st.y * 30.0);
    c *= 1.0 + uFlick * 0.2 * fl * neon + 0.05 * sin(uTime * 0.6) * neon;
    c += vec3(1.0, 0.2, 0.6) * g * 0.8;
    col = mix(col, c, m);
  }

  // ---- Day 3: The Carnival Island -----------------------------------------
  if (uHas.z > 0.5 && uRev.z > 0.001) {
    vec2 st0 = plateST(uvp, uAsp.z, uFoc3, uZoom.z, uPan3, asp);
    vec2 st = st0;
    float wl = 0.37;
    float inWater = smoothstep(wl + 0.01, wl - 0.02, st.y);
    float depthW = clamp((wl - st.y) / wl, 0.0, 1.0);
    vec3 c0 = tex(uT3, clamp(st0, 0.0, 1.0));
    float gate = smoothstep(0.03, 0.2, max(c0.r, max(c0.g, c0.b)));
    st.x += inWater * gate * sin(st.y * 190.0 + uTime * 1.3 + fbm(st * 12.0) * 6.0) * (0.001 + 0.003 * depthW);
    // the wheel has ~22 spokes, so rotating within one spoke period loops seamlessly
    st = rotateWheel(st, uAsp.z, mod(uWheel + uTime * 0.05, 6.2831853 / 22.0));
    st = clamp(st, 0.0, 1.0);
    float m = revealMask(uRev.z, uvp, vec2(0.27, 0.62), asp, 8.7, 0.3) * bounds(st0);
    float g = pow(m * (1.0 - m) * 4.0, 2.0);
    // as the camera tilts toward space the plate dissolves at its top edge instead of ending in a hard line
    m *= mix(1.0, smoothstep(1.0, 0.8, st0.y), clamp(uTilt * 4.0, 0.0, 1.0));
    vec3 c = tex(uT3, st);
    float mx = max(c.r, max(c.g, c.b));
    float lightMask = smoothstep(0.18, 0.55, mx);
    vec3 dim = c * vec3(0.1, 0.15, 0.3) + vec3(0.002, 0.006, 0.012);
    vec2 wc = vec2(0.275, 0.667);
    float ll = smoothstep(0.0, 0.3, uLit * 2.0 - length((st - wc) * vec2(uAsp.z, 1.0)) * 0.75 - fbm(st * 8.0) * 0.25);
    c = mix(dim, c, ll);
    vec2 cell = floor(st * 70.0);
    float tw = 1.0 + 0.18 * sin(uTime * (3.0 + hash(cell) * 4.0) + hash(cell) * 30.0);
    c *= mix(1.0, tw, lightMask * ll);
    c += c * lightMask * ll * 0.12;
    c += vec3(1.0, 0.78, 0.3) * g * 0.8;
    col = mix(col, c, m);
  }

  float vig = smoothstep(1.3, 0.3, length((uv - 0.5) * vec2(asp * 0.72, 1.0) * 1.35));
  col *= mix(0.5, 1.0, vig);
  col += (hash(uv * uRes + fract(uTime) * 91.7) - 0.5) * 0.016;
  col *= uIntro;

  gl_FragColor = vec4(pow(max(col, 0.0), vec3(1.0 / 2.2)), 1.0);
}
`;
