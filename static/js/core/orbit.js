// @ts-check
// Gravity between the planets, after Newton. Each planet is as heavy
// as it takes to pull equally hard at the ground of all of them, and all of them
// pull on you at once. Places here are places in space (`toSpace`):
//
//   a = sum of -G M d / |d|^3      G M = g r^2, g the pull at the ground
//
// Inside a planet only the ball below you pulls (the shell theorem), so the pull
// falls to nothing in its middle. The planets themselves are held where they are: left
// to their own pull they would fall into each other within a minute. How they
// turn makes no difference to their pull.
// Flights are free fall: nothing but this acts on you between take-off and
// landing. Numbers only.
import { PLANETS, present } from "./planets.js";
import { MODULES } from "../../data.js";

/** @typedef {import("./planets.js").Vec} Vec */
/** @typedef {{ at: Vec, v: Vec }} Moving */

export const GRAVITY = 22; // m/s^2 on the ground of a planet
present.count = MODULES.length + 1;
/** the planets there are, with their G M @type {{ x: number, y: number, z: number, r: number, gm: number }[]} */
const BODIES = PLANETS.slice(0, present.count).map(({ x, y, z, r }) => ({
  ...{ x, y, z, r },
  gm: GRAVITY * r * r,
}));

/** the pull at a point, in m/s^2 @returns {Vec} */
export function gravityAt(
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
) {
  let [ax, ay, az] = [0, 0, 0];
  for (const b of BODIES) {
    const [dx, dy, dz] = [b.x - x, b.y - y, b.z - z],
      d = Math.max(Math.sqrt(dx * dx + dy * dy + dz * dz), b.r),
      k = b.gm / (d * d * d);
    ax += dx * k;
    ay += dy * k;
    az += dz * k;
  }
  return [ax, ay, az];
}

export const TICK = 1 / 120; // seconds in a step of a flight
/** one step of free fall (velocity Verlet, which keeps the energy) */
export function fall(/** @type {Moving} */ { at, v }, h = TICK) {
  const a = gravityAt(at[0], at[1], at[2]);
  for (let k = 0; k < 3; k++) at[k] += v[k] * h + (a[k] * h * h) / 2;
  const b = gravityAt(at[0], at[1], at[2]);
  for (let k = 0; k < 3; k++) v[k] += ((a[k] + b[k]) * h) / 2;
}
/** Too fast ever to come back, and far enough from every planet to see it: moving
 * energy more than the pull of all of them can take up. */
export function escaping(/** @type {Moving} */ { at, v }) {
  let energy = (v[0] ** 2 + v[1] ** 2 + v[2] ** 2) / 2;
  for (const { x, y, z, r, gm } of BODIES) {
    const d = Math.hypot(at[0] - x, at[1] - y, at[2] - z);
    if (d < r + 400) return false;
    energy -= gm / d;
  }
  return energy >= 0 || Math.max(...at.map(Math.abs)) > 950; // the server's limit
}
/** where you are after n steps @returns {Vec} */
function after(
  /** @type {Vec} */ from,
  /** @type {Vec} */ v,
  /** @type {number} */ n,
  /** @type {number} */ h,
) {
  const one = {
    at: /** @type {Vec} */ ([...from]),
    v: /** @type {Vec} */ ([...v]),
  };
  for (let i = 0; i < n; i++) fall(one, h);
  return one.at;
}
const minus = (/** @type {Vec} */ a, /** @type {Vec} */ b) =>
  /** @type {Vec} */ ([a[0] - b[0], a[1] - b[1], a[2] - b[2]]);
const cross = (/** @type {Vec} */ a, /** @type {Vec} */ b) =>
  /** @type {Vec} */ ([
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ]);
const dot = (/** @type {Vec} */ a, /** @type {Vec} */ b) =>
  a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * The speed to leave `from` with so that free fall brings you to `to` after n
 * steps. With several planets pulling there is no formula for it, so it is found
 * by Newton's method: try one, see how far off it lands and how that changes
 * with each part of the speed, and correct it. h: how long a step is.
 * @returns {Vec | null} */
export function aim(
  /** @type {Vec} */ from,
  /** @type {Vec} */ to,
  /** @type {number} */ n,
  /** @type {Vec} */ guess,
  h = TICK,
) {
  let v = guess;
  for (let round = 0; round < 12; round++) {
    const end = after(from, v, n, h),
      miss = minus(to, end);
    if (Math.hypot(...miss) < 1e-3) return v;
    const e = 0.01,
      [a, b, c] = [0, 1, 2].map((k) => {
        const w = /** @type {Vec} */ ([...v]);
        w[k] += e;
        return minus(after(from, w, n, h), end);
      });
    const det = dot(a, cross(b, c)) / e;
    if (Math.abs(det) < 1e-9) return null;
    const add = [
      dot(miss, cross(b, c)) / det,
      dot(a, cross(miss, c)) / det,
      dot(a, cross(b, miss)) / det,
    ];
    const k = Math.min(1, 25 / Math.hypot(...add)); // no wild jumps
    v = [v[0] + add[0] * k, v[1] + add[1] * k, v[2] + add[2] * k];
  }
  return null;
}
