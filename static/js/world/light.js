// @ts-check
// Starlight. There is no sun and no moon: a cool light from one side of the sky
// and a soft glow from everywhere. Both turn with you as you walk round a
// planet, so there is no dark side, and shadows always fall the same way.
import * as THREE from "three";
import { PLANETS, toSpace } from "../core/planets.js";
import { scene } from "../core/renderer.js";

export const hemi = new THREE.HemisphereLight(0xb9c3ec, 0x6a6c62, 1.9);
scene.add(hemi);
export const sun = new THREE.DirectionalLight(0xdde0ff, 2.2);
const HALF = 52, // half the width of the shadow map, in metres
  FAR = 130; // how far back the light stands
Object.assign(sun.shadow.camera, {
  ...{ left: -HALF, right: HALF, top: HALF, bottom: -HALF },
  ...{ near: 1, far: 2 * FAR },
});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.06;
sun.shadow.autoUpdate = false;
scene.add(sun, sun.target);

const SLANT = new THREE.Vector3(-0.5, 0.78, 0.42).normalize(),
  way = new THREE.Vector3(),
  middle = new THREE.Vector3(),
  shown = new THREE.Vector3(1e9, 0, 0),
  lean = new THREE.Quaternion(),
  own = new THREE.Quaternion(),
  shownLean = new THREE.Quaternion();
/**
 * Bring the light to where you are. On top of a planet the shadows cover the
 * whole castle and stay as they are; further out they follow you.
 * @param {{ x: number, y: number, z: number }} at
 * @param {{ p: import("../core/planets.js").Planet, q: number[] }} stance
 * @returns {boolean} whether the shadows have to be drawn again */
export function followLight(at, { p, q }) {
  lean.fromArray(p.q).multiply(own.fromArray(q));
  hemi.position.set(0, 1, 0).applyQuaternion(lean);
  const top = p !== PLANETS[0] && Math.hypot(at.x - p.x, at.z - p.z) < p.flat;
  if (top && at.y > p.y) middle.set(p.x, p.y + p.h + 14, p.z - 4);
  else middle.set(at.x, at.y, at.z);
  middle.fromArray(toSpace(p, middle.x, middle.y, middle.z));
  if (middle.distanceTo(shown) < 6 && lean.angleTo(shownLean) < 0.05)
    return false;
  shown.copy(middle);
  shownLean.copy(lean);
  way.copy(SLANT).applyQuaternion(lean);
  sun.target.position.copy(middle);
  sun.position.copy(middle).addScaledVector(way, FAR);
  sun.target.updateMatrixWorld();
  return true;
}
