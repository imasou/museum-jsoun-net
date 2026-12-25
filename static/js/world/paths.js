// @ts-check
// The plan of the grounds: where the paths run on each planet, and where the
// lamps, seats and launchers stand beside them. Numbers only.
import { MODULES } from "../../data.js";
import { planetOf } from "../core/planets.js";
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
 * side its planet is on, but clear of the main path and the courts */
const padTurn = (/** @type {number} */ b) => {
  const { x, z } = planetOf(b),
    a = Math.atan2(-x, z);
  return (a < 0 ? -1 : 1) * Math.max(0.6, Math.abs(a));
};
/** the launchers to the modules, on the first planet */
export const PAD_SPOTS = MODULES.map((_, b) => ({
  at: polar(padTurn(b), PADS),
  a: padTurn(b),
}));
/** on a castle's planet */
export const GATE = 10.3,
  LANDING = 27, // where you come down
  HOMEWARD = { x: 4.4, z: 33 }, // the launcher back, beside the main path
  WALL = 45, // how far the middle of the outer wall is
  WALK = 40.3, // the path inside it
  ROUND = 54, // and the one outside, of earth
  CROSS = 24, // the street across the front court, and what is at its ends
  WELL = { x: 23 },
  YARD = { x: 21.5, z: -22.5 }; // the gardens behind the wings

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
  { x0: 0, z0: GATE, x1: 0, z1: 54, r: 1.8 }, // through the gate to the way round the wall
  { x0: 0, z0: LANDING, x1: 0, z1: LANDING, r: 2.6 },
  { x0: HOMEWARD.x, z0: HOMEWARD.z, x1: HOMEWARD.x, z1: HOMEWARD.z, r: 2.4 },
  { x0: -WELL.x, z0: CROSS, x1: WELL.x, z1: CROSS, r: 1.2 },
  { x0: -WELL.x, z0: CROSS, x1: -WELL.x, z1: CROSS, r: 3.6 }, // the well
  { x0: WELL.x, z0: CROSS, x1: WELL.x, z1: CROSS, r: 5.2 }, // the market
  // from the corners of the cross street to the walk along the wall
  ...[-1, 1].map((s) => ({
    ...{ x0: s * WELL.x, z0: CROSS, x1: s * 32.6, z1: CROSS, r: 1.1 },
  })),
  // and to the gardens behind the wings
  ...[-1, 1].flatMap((s) => [
    { x0: s * 28.5, z0: -28.5, x1: s * YARD.x, z1: YARD.z, r: 1.1 },
    { x0: s * YARD.x, z0: YARD.z, x1: s * YARD.x, z1: YARD.z, r: 4 },
  ]),
];
/** the paths of planet i */
export const pathsOf = (/** @type {number} */ i) =>
  i ? CASTLE_PATHS : HOME_PATHS;

/** how far (x, z) is from the edge of the nearest path, less than 0 on it; the
 * ones round the willow and inside a castle's wall are plain rings.
 * cobbled: only those of stone */
export function fromPath(
  /** @type {number} */ i,
  /** @type {number} */ x,
  /** @type {number} */ z,
  cobbled = false,
) {
  const far = Math.hypot(x, z);
  let least = Math.abs(far - (i ? WALK : RING)) - 1.1;
  if (i && !cobbled) least = Math.min(least, Math.abs(far - ROUND) - 1.3);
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
export const CASTLE_POSTS = [
  ...[14, 20.8, 27.4, 38].flatMap((z) =>
    [-2.6, 2.6].map((x) => /** @type {Spot} */ ([x, z])),
  ),
  // along the wall, on the inside of the walk
  ...[35, 62, 90, 118, 145, 166]
    .flatMap((a) => [a, -a])
    .map((a) => polar((a * Math.PI) / 180, WALK - 1.7)),
  ...[-1, 1].flatMap((s) => [
    /** @type {Spot} */ ([s * 11.5, CROSS + 1.8]),
    /** @type {Spot} */ ([s * (YARD.x + 3.2), YARD.z + 3.2]),
  ]),
];
