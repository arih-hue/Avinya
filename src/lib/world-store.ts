/**
 * Mutable animation state shared between GSAP (writes) and the R3F scene
 * (reads inside useFrame). Deliberately NOT React state: scroll scrubbing
 * must never trigger re-renders.
 */
export const world = {
  ready: false,
  /** 0 → 1 fade in from black on first load. */
  intro: 0,
  /** Palette position: 0 hero, 1 day1, 2 day2, 3 day3. */
  mood: 0,

  // art plates (reveal 0..1, camera zoom, pan in image-uv units)
  p1Rev: 0,
  p1Zoom: 1,
  p1PanX: 0,
  p1PanY: 0,
  p2Rev: 0,
  p2Zoom: 1,
  p2PanX: 0,
  p2PanY: 0,
  p3Rev: 0,
  p3Zoom: 1,
  p3PanX: 0,
  p3PanY: 0,

  // DOM foreground silhouettes (opacity + horizontal sweep in %)
  fg1Op: 0,
  fg1X: 0,
  fg2Op: 0,
  fg2X: 0,
  fg3Op: 0,
  fg3X: 0,

  // atmosphere
  dust: 0,
  neon: 0,
  ember: 0,
  fireworks: 0,
  lit: 0,
  wheel: 0,
  tilt: 0,
  space: 0,
  /** 0..1: embers/lanterns turning into stars. */
  emberToStar: 0,

  // boat
  boatX: 0,
  boatY: -1.5,
  boatYaw: 0,
  boatScale: 0.62,
  boatRise: 0,
  boatVisible: 1,

  // camera push on the opening shot
  push: 0.12,

  // pointer, smoothed in the scene
  pointerX: 0,
  pointerY: 0,
};

export type World = typeof world;

export const pointer = { x: 0, y: 0 };
