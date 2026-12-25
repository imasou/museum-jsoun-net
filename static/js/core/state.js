// @ts-check
// Mutable values shared between files.
// Values that one file changes and another reads. Imports are read-only, so they live in one object.
import { ZOOM_STEP } from "./config.js";
/** @typedef {import("./planets.js").Vec} Vec */
/**
 * @typedef {{ t: number, x: number, z: number, yaw: number, pitch: number,
 *   dy: number, tp: number, b: any, time: number }} Tween
 */
export const state = {
  /** @type {Tween | null} */
  tween: null,
  /** a flight from a launcher (world/launch.js), in space: step `step` of n, t
   * seconds in; where you are and were a step before, how fast you go, how you
   * stand, and how and on which planet you land; since: when you left */
  /** @type {{ t: number, time: number, step: number, n: number, at: Vec, was: Vec, v: Vec,
   *   since: number, over: import("./planets.js").Planet, to: number[], q: number[] } | null} */
  flight: null,
  /** the seat you are on, how high it is, and where you stood before */
  /** @type {{ before: { x: number, y: number, z: number }, high: number } | null} */
  sitting: null,
  /** the open item: a locus with its view point */
  /** @type {any} */
  current: null,
  grace: 0,
  wantLock: false,
  scripted: false,
  zoom: 1,
  stepOff: 0,
  knees: { y: 0, v: 0 }, // how far they are bent, in metres, and how fast
  /** @type {{ id: number, x: number, y: number, lx: number, ly: number } | null} */
  drag: null,
  wasGrounded: false,
  tier: 0,
};

// the z key: hold to zoom (binoculars), release to unzoom
/**
 * @param {boolean} hold
 */
export function setZoom(hold) {
  state.zoom = hold ? 1 + ZOOM_STEP : 1;
}
