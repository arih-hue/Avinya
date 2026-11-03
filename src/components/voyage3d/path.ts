import * as THREE from "three";

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Where everything sits. The boat sails toward -z; islands alternate sides so the copy can take the other half. */
export const PLACES = {
  outpost: v(34, 0, -150),
  pandemonium: v(-38, 0, -330),
  carnival: v(36, 0, -510),
  /** the orbit scene floats high above the carnival */
  orbit: v(0, 320, -600),
};

export interface Pose {
  cam: THREE.Vector3;
  look: THREE.Vector3;
  /** boat position on the water */
  boat: THREE.Vector3;
  /** what a portrait screen turns to face, since it can't hold the island off to one side */
  focus: THREE.Vector3;
}

/** A point on the water `dist` ahead of the camera along its sight line and `right` to the side. */
function ahead(cam: THREE.Vector3, look: THREE.Vector3, dist: number, right: number) {
  const f = new THREE.Vector3(look.x - cam.x, 0, look.z - cam.z).normalize();
  const r = new THREE.Vector3(-f.z, 0, f.x);
  return cam.clone().setY(0).addScaledVector(f, dist).addScaledVector(r, right);
}

const pose = (cam: THREE.Vector3, look: THREE.Vector3, dist: number, right: number, focus = look): Pose => ({
  cam,
  look,
  boat: ahead(cam, look, dist, right),
  focus,
});
const above = (p: THREE.Vector3, y: number) => p.clone().setY(y);

/** One pose per stage, in the same order as STAGES. The boat always keeps to the half the copy leaves free. */
export const POSES: Pose[] = [
  // hero: low behind the boat, the sun setting dead ahead, the outpost on the horizon
  pose(v(-2, 3.4, 26), v(4, 6.5, -120), 34, 6),
  // about: drifting forward, the first island growing
  pose(v(-6, 5, -30), v(22, 6, -150), 30, 7),
  // day 1: the citadel to starboard
  pose(v(-28, 9, -96), v(24, 10, -156), 30, 8, above(PLACES.outpost, 8)),
  // day 2: the neon city to port
  pose(v(30, 12, -270), v(-24, 16, -346), 34, -8, above(PLACES.pandemonium, 14)),
  // day 3: the carnival to starboard
  pose(v(-28, 8, -458), v(28, 12, -518), 30, 8, above(PLACES.carnival, 10)),
  // ascent: climbing out of the atmosphere, the carnival below
  { cam: v(-10, 120, -520), look: v(0, 260, -640), boat: v(-2, 0, -490), focus: v(0, 260, -640) },
  // space: the astronaut and the planet
  { cam: v(-6, 322, -560), look: v(6, 318, -610), boat: v(-2, 0, -490), focus: v(8, 317, -580) },
];

const easeIO = (t: number) => t * t * (3 - 2 * t);

/** Sample the pose at a continuous stage index; easing between stops makes each one an arrival. */
export function samplePose(s: number, out: Pose) {
  const i = Math.min(POSES.length - 2, Math.max(0, Math.floor(s)));
  const t = easeIO(THREE.MathUtils.clamp(s - i, 0, 1));
  const a = POSES[i];
  const b = POSES[i + 1];
  out.cam.lerpVectors(a.cam, b.cam, t);
  out.look.lerpVectors(a.look, b.look, t);
  out.boat.lerpVectors(a.boat, b.boat, t);
  out.focus.lerpVectors(a.focus, b.focus, t);
  return out;
}
