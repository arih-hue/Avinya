export const worldVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/**
 * One full-screen pass composites: procedural sunset sky + ocean, the space
 * nebula, then the three art plates on top with per-island reveal masks.
 * Runs in linear space; <colorspace_fragment> converts on final output.
 */
export const worldFragment = /* glsl */ `
precision highp float;
varying vec2 vUv;

uniform vec2 uRes;
uniform float uTime, uIntro, uPush, uHorizon, uIsle;
uniform float uSpace, uTilt, uLit, uWheel, uFlick, uDust, uNeon;
uniform float uSunX, uSunY, uSunSize;
uniform vec3 uTop, uHorizonCol, uSunCol, uWater;

uniform sampler2D uT1, uT2, uT3;
uniform vec3 uHas, uAsp, uRev, uZoom;
uniform vec2 uPan1, uPan2, uPan3, uFoc1, uFoc2, uFoc3;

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

    // distant island silhouettes on the horizon
    float ridge = 0.03 * bump(uv.x, 0.68, 0.07) + 0.021 * bump(uv.x, 0.82, 0.05) + 0.015 * bump(uv.x, 0.93, 0.04);
    ridge += 0.004 * fbm(vec2(uv.x * 38.0, 3.0)) * step(0.004, ridge);
    float isle = (1.0 - smoothstep(hz + ridge - 0.0015, hz + ridge, uv.y)) * step(0.0005, ridge);
    col = mix(col, vec3(0.025, 0.018, 0.04), isle * 0.9 * uIsle);
  } else {
    float depth = (hz - uv.y) / max(hz, 0.001);
    float z = 1.0 / (depth * 1.8 + 0.06);
    vec2 wp = vec2((uv.x - 0.5) * asp * z * 1.2, z + uTime * 0.35);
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
    float sparkle = smoothstep(0.35, 0.95, n * 0.5 + 0.5 + (hash(floor(wp * vec2(6.0, 5.0))) - 0.5) * 0.5);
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

// cover-fit of an image with CSS object-position semantics, plus zoom about view centre
vec2 plateST(vec2 uv, float imgAsp, vec2 foc, float zoom, vec2 pan, float asp) {
  vec2 scale = asp > imgAsp ? vec2(1.0, imgAsp / asp) : vec2(asp / imgAsp, 1.0);
  vec2 f = vec2(foc.x, 1.0 - foc.y);
  vec2 c = (1.0 - scale) * f + 0.5 * scale;
  return c + (uv - 0.5) * scale / zoom + pan;
}
float bounds(vec2 st) {
  vec2 a = smoothstep(vec2(0.0), vec2(0.01), st);
  vec2 b = smoothstep(vec2(0.0), vec2(0.01), 1.0 - st);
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
  float ring = smoothstep(0.03, 0.05, r) * (1.0 - smoothstep(R * 0.98, R * 1.08, r));
  float upper = smoothstep(-0.07, -0.01, p.y);
  float a = ang * ring * upper;
  float cs = cos(a), sn = sin(a);
  p = vec2(cs * p.x - sn * p.y, sn * p.x + cs * p.y);
  return wc + p / vec2(imgAsp, 1.0);
}

void main() {
  vec2 uv = vUv;
  float asp = uRes.x / uRes.y;

  vec2 uvw = (uv - 0.5) / (1.0 + uPush) + 0.5;
  vec3 col = skyOcean(uvw, asp);

  float sp = clamp(uSpace * 1.5 - (1.0 - uv.y) * 0.45, 0.0, 1.0);
  if (uSpace > 0.001) col = mix(col, nebula(uv, asp), sp);

  vec2 uvp = uv + vec2(0.0, uTilt);

  // ---- Day 1: The Last Outpost -------------------------------------------
  if (uHas.x > 0.5 && uRev.x > 0.001) {
    vec2 st = plateST(uvp, uAsp.x, uFoc1, uZoom.x, uPan1, asp);
    st.x += sin(st.y * 260.0 + uTime * 1.6) * 0.0005 * smoothstep(0.55, 0.0, st.y);
    vec3 c = texture2D(uT1, st).rgb;
    float m = revealMask(uRev.x, uvp, vec2(0.35, 0.62), asp, 1.3, 1.0) * bounds(st);
    float dv = fbm(vec2(uvp.x * asp * 3.0 - uTime * 0.12 - uRev.x * 2.0, uvp.y * 7.0));
    c += vec3(0.55, 0.32, 0.12) * smoothstep(0.45, 0.85, dv) * (0.05 + 0.22 * uDust);
    float g = m * (1.0 - m) * 4.0;
    c += vec3(1.0, 0.45, 0.12) * g * 0.5;
    col = mix(col, c, m);
  }

  // ---- Day 2: The Pandemonium ---------------------------------------------
  if (uHas.y > 0.5 && uRev.y > 0.001) {
    vec2 st = plateST(uvp, uAsp.y, uFoc2, uZoom.y, uPan2, asp);
    float wl = 0.32;
    float inWater = smoothstep(wl + 0.01, wl - 0.02, st.y);
    float depthW = clamp((wl - st.y) / wl, 0.0, 1.0);
    st.x += inWater * sin(st.y * 210.0 + uTime * 1.7 + fbm(st * 14.0) * 6.0) * (0.0012 + 0.0035 * depthW);
    float m = revealMask(uRev.y, uvp, vec2(0.59, 0.72), asp, 4.1, 0.0) * bounds(st);
    float g = m * (1.0 - m) * 4.0;
    float off = 0.007 * g * sin(uTime * 30.0 + uvp.y * 40.0);
    vec3 c = vec3(texture2D(uT2, st + vec2(off, 0.0)).r, texture2D(uT2, st).g, texture2D(uT2, st - vec2(off, 0.0)).b);
    float lum = dot(c, vec3(0.299, 0.587, 0.114));
    float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
    float neon = smoothstep(0.35, 0.8, lum) * smoothstep(0.12, 0.4, sat);
    float fl = sin(uTime * 19.0 + st.x * 60.0) * sin(uTime * 7.3 + st.y * 30.0);
    c *= 1.0 + uFlick * 0.2 * fl * neon + 0.05 * sin(uTime * 0.6) * neon;
    c += vec3(1.0, 0.15, 0.55) * g * 0.6;
    col = mix(col, c, m);
  }

  // ---- Day 3: The Carnival Island -----------------------------------------
  if (uHas.z > 0.5 && uRev.z > 0.001) {
    vec2 st = plateST(uvp, uAsp.z, uFoc3, uZoom.z, uPan3, asp);
    float wl = 0.37;
    float inWater = smoothstep(wl + 0.01, wl - 0.02, st.y);
    float depthW = clamp((wl - st.y) / wl, 0.0, 1.0);
    st.x += inWater * sin(st.y * 190.0 + uTime * 1.3 + fbm(st * 12.0) * 6.0) * (0.001 + 0.003 * depthW);
    st = rotateWheel(st, uAsp.z, uWheel + uTime * 0.06);
    float m = revealMask(uRev.z, uvp, vec2(0.27, 0.62), asp, 8.7, 0.3) * bounds(st);
    vec3 c = texture2D(uT3, st).rgb;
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
    float g = m * (1.0 - m) * 4.0;
    c += vec3(1.0, 0.6, 0.15) * g * 0.45;
    col = mix(col, c, m);
  }

  float vig = smoothstep(1.3, 0.3, length((uv - 0.5) * vec2(asp * 0.72, 1.0) * 1.35));
  col *= mix(0.5, 1.0, vig);
  col += (hash(uv * uRes + fract(uTime) * 91.7) - 0.5) * 0.028;
  col *= uIntro;

  gl_FragColor = vec4(max(col, 0.0), 1.0);
  #include <colorspace_fragment>
}
`;
