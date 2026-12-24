// @ts-check
// The trail in the grass: the places people stepped lately. The blades nearest
// each one lie down, and stand up again over nine seconds.
import * as THREE from "three";
import { player } from "../player/physics.js";

export const STEPS = 40;
const LASTS = 9; // seconds
const steps = Array.from(
  { length: STEPS },
  () => new THREE.Vector4(0, 0, 0, 0),
);
/** each step's place, and how flat the grass is there */
export const U_TRAIL = { trail: { value: steps } };
let next = 0;

/** someone stands here now @param {{ x: number, y: number, z: number }} at */
export function tread({ x, y, z }) {
  for (const s of steps)
    if (s.w > 0 && Math.hypot(s.x - x, s.y - y, s.z - z) < 0.55) {
      s.w = 1;
      return;
    }
  steps[next].set(x, y, z, 1);
  next = (next + 1) % STEPS;
}
/** @param {number} dt @param {boolean} on whether you are on the ground */
export function updateTrail(dt, on) {
  for (const s of steps) s.w = Math.max(0, s.w - dt / LASTS);
  if (on) tread(player);
}
