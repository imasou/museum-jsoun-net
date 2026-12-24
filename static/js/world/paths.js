// @ts-check
// The plan of the grounds: where the paths run on each planet, and where the
// lamps, seats and launchers stand beside them. Numbers only.
import { MODULES } from "../../data.js";
import { polar } from "./place.js";

/** a stretch of path from (x0, z0) to (x1, z1) on the plan, r wide to each side
 * @typedef {{ x0: number, z0: number, x1: number, z1: number, r: number }} Stretch */
/** @typedef {[number, number]} Spot */

const TAU = Math.PI * 2;
export const RING = 22, // the path round the willow, in metres from its trunk
  PADS = 26.5, // the launchers, just outside it
  COURT = 34, // how far down the main path the pool and the fire are
  ASIDE = 13; // and how far to either side of it
/** which way launcher b lies from the willow, clockwise from the south: on the
 * side its planet is on */
const padTurn = (/** @type {number} */ b) =>
  (b % 2 ? -1 : 1) * (0.55 + 0.6 * Math.floor(b / 2));
/** the launchers to the modules, on the first planet */
export const PAD_SPOTS = MODULES.map((_, b) => ({
  at: polar(padTurn(b), PADS),
  a: padTurn(b),
}));
/** on a castle's planet */
export const GATE = 10.3,
  LANDING = 33;

/** @type {Stretch[]} */
export const HOME_PATHS = [
  { x0: 0, z0: 47, x1: 0, z1: RING, r: 1.7 },
  { x0: 0, z0: 45.5, x1: 0, z1: 46.5, r: 3.4 }, // where you arrive
  { x0: -ASIDE + 3, z0: COURT, x1: ASIDE - 3, z1: COURT, r: 1.1 },
  { x0: -ASIDE, z0: COURT, x1: -ASIDE, z1: COURT, r: 4.2 },
  { x0: ASIDE, z0: COURT, x1: ASIDE, z1: COURT, r: 3.9 },
  ...PAD_SPOTS.map(({ at: [x, z] }) => ({
    x0: x,
    z0: z,
    x1: x,
    z1: z,
    r: 2.4,
  })),
  ...PAD_SPOTS.map(({ a, at }) => {
    const [x, z] = polar(a, RING);
    return { x0: x, z0: z, x1: at[0], z1: at[1], r: 1.1 };
  }),
];
/** @type {Stretch[]} */
export const CASTLE_PATHS = [
  { x0: 0, z0: GATE, x1: 0, z1: LANDING, r: 1.7 },
  { x0: 0, z0: LANDING, x1: 0, z1: LANDING, r: 2.6 },
];
/** the paths of planet i */
export const pathsOf = (/** @type {number} */ i) =>
  i ? CASTLE_PATHS : HOME_PATHS;

/** how far (x, z) is from the edge of the nearest path, less than 0 on it; the
 * one round the willow is a plain ring */
export function fromPath(
  /** @type {number} */ i,
  /** @type {number} */ x,
  /** @type {number} */ z,
) {
  let least = i ? Infinity : Math.abs(Math.hypot(x, z) - RING) - 1.1;
  for (const o of pathsOf(i)) {
    const dx = o.x1 - o.x0,
      dz = o.z1 - o.z0,
      t = ((x - o.x0) * dx + (z - o.z0) * dz) / (dx * dx + dz * dz || 1),
      k = t < 0 ? 0 : t > 1 ? 1 : t;
    const [u, v] = [x - o.x0 - k * dx, z - o.z0 - k * dz];
    least = Math.min(least, Math.sqrt(u * u + v * v) - o.r);
  }
  return least;
}

/** the lamps stand in pairs, one on each side of a path, evenly spaced
 * @type {Spot[]} */
export const HOME_POSTS = [
  ...[25.5, 29.5, 39].flatMap((z) =>
    [-2.3, 2.3].map((x) => /** @type {Spot} */ ([x, z])),
  ),
  // at the back of where you arrive, clear of the first view
  ...[-1, 1].map((s) => /** @type {Spot} */ ([s * 2.9, 49])),
  // round the willow, on the inside of the path
  ...Array.from({ length: 8 }, (_, i) => polar((i / 8) * TAU, RING - 1.8)),
  // two at the back of each court, between the seats
  ...[-1, 1].flatMap((s) =>
    [1.16, 1.98].map(
      (a) =>
        /** @type {Spot} */ ([
          s * (ASIDE + 4.9 * Math.sin(a)),
          COURT + 4.9 * Math.cos(a),
        ]),
    ),
  ),
];
/** @type {Spot[]} */
export const CASTLE_POSTS = [15, 21, 27].flatMap((z) =>
  [-2.4, 2.4].map((x) => /** @type {Spot} */ ([x, z])),
);
