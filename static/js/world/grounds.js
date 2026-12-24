// @ts-check
// The plan of the grounds: where the paths run and where the lamps stand. The
// lawn, the buildings and the garden all follow it.
import { BUILDINGS, HALL_SPACING } from "../core/config.js";

const DOORS = Array.from(
  { length: BUILDINGS },
  (_, b) => (b - (BUILDINGS - 1) / 2) * HALL_SPACING,
);
const STREET = 17, // z of the path that joins the doors
  WIDE = 1.35; // half the width of a path
/** the round square in the middle, with the well */
export const SQUARE = { x: 0, z: 30, r: 5 };
export const CAMPFIRE = { x: -15, z: 37 };

/** a stretch of path from (x0, z0) to (x1, z1), `r` to either side
 * @typedef {{ x0: number, z0: number, x1: number, z1: number, r: number }} Stretch */
const path = (
  /** @type {number} */ x0,
  /** @type {number} */ z0,
  /** @type {number} */ x1,
  /** @type {number} */ z1,
  r = WIDE,
) => ({ x0, z0, x1, z1, r });
/** @type {Stretch[]} */
export const PATHS = [
  path(0, 70, 0, STREET),
  path(DOORS[0], STREET, DOORS[DOORS.length - 1], STREET),
  ...DOORS.map((x) => path(x, STREET, x, 11.4)),
  path(SQUARE.x, SQUARE.z, SQUARE.x, SQUARE.z, SQUARE.r),
  path(SQUARE.x, SQUARE.z, CAMPFIRE.x, CAMPFIRE.z, 0.9),
  path(CAMPFIRE.x, CAMPFIRE.z, CAMPFIRE.x, CAMPFIRE.z, 2.6),
];

/** metres from (x, z) to the edge of the nearest path, less than 0 on it */
export function fromPath(/** @type {number} */ x, /** @type {number} */ z) {
  let nearest = Infinity;
  for (const { x0, z0, x1, z1, r } of PATHS) {
    const [dx, dz] = [x1 - x0, z1 - z0],
      long = dx * dx + dz * dz || 1;
    const t = ((x - x0) * dx + (z - z0) * dz) / long,
      k = Math.max(0, Math.min(1, t));
    nearest = Math.min(
      nearest,
      Math.hypot(x - x0 - k * dx, z - z0 - k * dz) - r,
    );
  }
  return nearest;
}

/** the lamp posts @type {[number, number][]} */
export const POSTS = [
  [2.3, 57],
  [-2.3, 44],
  [5.2, 35.2],
  [-5.2, 24.8],
  [5.2, 24.8],
  [-7.5, 36.6],
  ...DOORS.slice(1).map(
    (x) => /** @type {[number, number]} */ ([x - HALL_SPACING / 2, 15]),
  ),
  [DOORS[0] - 4.5, 19],
  [DOORS[DOORS.length - 1] - 4.5, 19],
];
export const POST_LIGHT = 3; // metres up
/** @type {import("./lamps.js").Lamp[]} */
export const GROUND_LAMPS = [
  ...POSTS.map(([x, z]) => ({ x, y: POST_LIGHT, z, power: 2.6 })),
  { ...CAMPFIRE, y: 0.8, power: 3 },
];
