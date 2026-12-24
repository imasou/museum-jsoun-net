// @ts-check
// The shape of the island: a level meadow, a bank, and a beach running down into
// the sea. The ground, the grass, the player and the foam all ask here.
import {
  OCEAN_Y,
  PLATFORM_NORTH,
  PLATFORM_SOUTH,
  PLATFORM_WIDTH,
} from "../core/config.js";

export const MIDDLE = (PLATFORM_NORTH + PLATFORM_SOUTH) / 2;
const EDGE = 10, // room round the island for its headlands
  HALF_X = PLATFORM_WIDTH / 2 - EDGE,
  HALF_Z = (PLATFORM_SOUTH - PLATFORM_NORTH) / 2 - EDGE;
/** bays and headlands: [how many round the island, metres, where] */
const BAYS = [
  [2, 2.6, 1.0],
  [3, 3.2, 2.2],
  [5, 2.2, 0.5],
  [9, 0.9, 3.1],
  [17, 0.4, 1.3],
];
const POWER = 2.6; // between an ellipse and a rectangle
export const BANK = 13, // where the meadow ends, in metres from the water
  DEEP = -7; // as far out as you can wade

/** metres inland from the water's edge, less than 0 in the sea */
export function inland(/** @type {number} */ x, /** @type {number} */ z) {
  const dz = z - MIDDLE,
    r = Math.hypot(x, dz) + 0.001,
    a = Math.atan2(dz, x);
  const rho =
    (Math.abs(x / HALF_X) ** POWER + Math.abs(dz / HALF_Z) ** POWER) **
    (1 / POWER);
  let edge = r / Math.max(rho, 0.001);
  for (const [n, high, at] of BAYS) edge += high * Math.sin(a * n + at);
  return edge - r;
}
const ease = (/** @type {number} */ t) => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};
/** how high the ground is `d` metres inland */
export function heightOf(/** @type {number} */ d) {
  if (d < 0) return OCEAN_Y + d * 0.13;
  // a flat beach, then the bank up to the meadow
  return (
    OCEAN_Y +
    Math.min(d, 8) * 0.1 +
    (-OCEAN_Y - 0.8) * ease((d - 5) / (BANK - 5))
  );
}
export const groundHeight = (
  /** @type {number} */ x,
  /** @type {number} */ z,
) => heightOf(inland(x, z));

const num = (/** @type {number} */ v) => v.toFixed(3);
export const SHORE_GLSL = `float inland(vec2 p) {
      vec2 q = p - vec2(0.0, ${num(MIDDLE)}); float r = length(q) + 0.001, a = atan(q.y, q.x);
      vec2 s = pow(abs(q / vec2(${num(HALF_X)}, ${num(HALF_Z)})), vec2(${num(POWER)}));
      float edge = r / max(pow(s.x + s.y, ${num(1 / POWER)}), 0.001);
      ${BAYS.map(([n, high, at]) => `edge += ${num(high)} * sin(a * ${num(n)} + ${num(at)});`).join(" ")}
      return edge - r;
    }`;
export const SHAPE = { HALF_X, HALF_Z, BAYS, POWER };
