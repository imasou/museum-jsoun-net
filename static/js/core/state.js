// @ts-check
// Mutable values shared between files.
// Values that one file changes and another reads. Imports are read-only, so they live in one object.
import { ZOOM_STEP } from "./config.js";
/**
 * @typedef {{ t: number, x: number, z: number, yaw: number, pitch: number,
 *   dy: number, tp: number, b: any }} Tween
 */
export const state = {
  /** @type {Tween | null} */
  tween: null,
  /** a jump from one planet to another, or up a tower: t from 0 to 1 */
  /** @type {{ t: number, time: number, from: number[], over: number[], to: number[], q: number[], yaw: number, turn: number } | null} */
  flight: null,
  /** the seat you are on, and where you stood before */
  /** @type {{ before: { x: number, y: number, z: number } } | null} */
  sitting: null,
  /** the open item: a locus with its view point */
  /** @type {any} */
  current: null,
  grace: 0,
  wantLock: false,
  scripted: false,
  zoom: 1,
  stepOff: 0,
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
