// @ts-check
// The shape of the island: a level meadow for the palace, hills behind it, cliffs
// down to the sea, and to the south one cove with a beach. The ground, the
// grass, the player and the foam all ask here.
import {
  OCEAN_Y,
  PLATFORM_NORTH,
  PLATFORM_SOUTH,
  PLATFORM_WIDTH,
} from "../core/config.js";
import { SITES } from "./sites.js";

const HALF_X = Math.max(165, PLATFORM_WIDTH / 2 + 70),
  HALF_Z = 142,
  MIDDLE = 8,
  POWER = 2.5; // between an ellipse and a rectangle
/** bays and headlands: [how many round the island, metres, where] */
const BAYS = [
  [2, 8, 1.0],
  [3, 9, 2.2],
  [5, 7, 0.6],
  [8, 4, 3.1],
  [13, 2.6, 1.3],
  [23, 1.5, 0.4],
];
const COVE = { deep: 24, from: 0.2, to: 0.5 }; // how far in, and half how wide (radians)

const ease = (/** @type {number} */ t, from = 0, to = 1) => {
  const k = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return k * k * (3 - 2 * k);
};
const mix = (
  /** @type {number} */ a,
  /** @type {number} */ b,
  /** @type {number} */ k,
) => a + (b - a) * k;
/** how much this side of the island is the cove, 0 to 1 */
export const coveAt = (/** @type {number} */ x, /** @type {number} */ z) =>
  1 -
  ease(Math.abs(Math.atan2(z - MIDDLE, x) - Math.PI / 2), COVE.from, COVE.to);

/** metres inland from the water's edge, less than 0 in the sea */
export function inland(/** @type {number} */ x, /** @type {number} */ z) {
  const dz = z - MIDDLE,
    r = Math.hypot(x, dz) + 0.001,
    a = Math.atan2(dz, x);
  const rho =
    (Math.abs(x / HALF_X) ** POWER + Math.abs(dz / HALF_Z) ** POWER) **
    (1 / POWER);
  let edge = r / Math.max(rho, 0.001) - COVE.deep * coveAt(x, z);
  for (const [n, high, at] of BAYS) edge += high * Math.sin(a * n + at);
  return edge - r;
}

/** a repeatable random number for a point of the grid */
const dot = (/** @type {number} */ i, /** @type {number} */ j) => {
  const h = Math.imul(i * 374761393 + j * 668265263, 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** smooth noise, 0 to 1 */
function noise(/** @type {number} */ x, /** @type {number} */ z) {
  const [i, j] = [Math.floor(x), Math.floor(z)],
    [u, v] = [ease(x - i), ease(z - j)];
  return mix(
    mix(dot(i, j), dot(i + 1, j), u),
    mix(dot(i, j + 1), dot(i + 1, j + 1), u),
    v,
  );
}
/** the lawn of the palace: it climbs to the north, level under each building */
function lawn(/** @type {number} */ x, /** @type {number} */ z) {
  let y = 5 * ease(-z, -20, 24);
  for (const site of SITES) {
    const far = Math.hypot(
      Math.max(0, Math.abs(x - site.x) - 14.5),
      Math.max(0, Math.abs(z - site.z) - 14.5),
    );
    y = mix(site.y, y, ease(far, 0, 15));
  }
  return y;
}
/** metres outside the grounds of the palace */
const outside = (/** @type {number} */ x, /** @type {number} */ z) =>
  Math.hypot(
    Math.max(0, Math.abs(x) - PLATFORM_WIDTH / 2),
    Math.max(0, PLATFORM_NORTH - z, z - PLATFORM_SOUTH),
  );

/** metres from the footpath that winds from the garden down to the beach */
export const fromTrail = (/** @type {number} */ x, /** @type {number} */ z) =>
  z < 70 ? Infinity : Math.abs(x - 7 * Math.sin((z - 70) * 0.075)) - 1.1;

function shape(/** @type {number} */ x, /** @type {number} */ z) {
  const d = inland(x, z),
    cove = coveAt(x, z);
  if (d < 0) return OCEAN_Y + d * mix(0.6, 0.1, cove);
  const wild = ease(outside(x, z), 3, 48);
  const hills =
    19 * noise(x * 0.018 + 9, z * 0.018 + 4) ** 1.3 +
    3 * noise(x * 0.07, z * 0.07) +
    15 * ease(-z, 34, 92) * (0.4 + 0.6 * noise(x * 0.03 + 2, 5));
  const top = lawn(x, z) + wild * hills * (1 - 0.85 * cove);
  // cliffs: broken edges, and ledges where the rock is harder
  const ragged =
    d -
    9 * Math.abs(noise(x * 0.07, z * 0.07) - 0.5) +
    7 * (noise(x * 0.13, z * 0.13) - 0.5) +
    2.4 * (noise(x * 0.4, z * 0.4) - 0.5);
  let cliff = mix(OCEAN_Y + Math.min(d, 3) * 0.3, top, ease(ragged, 1, 8.5));
  cliff +=
    1.1 *
    Math.sin(cliff * 1.2 + 3 * noise(x * 0.04, z * 0.04)) *
    ease(cliff, OCEAN_Y + 1, OCEAN_Y + 4) *
    (1 - ease(ragged, 6, 10));
  const beach = mix(OCEAN_Y + d * 0.085, top, ease(d, 12, 56));
  return mix(cliff, beach, ease(cove, 0.25, 0.75));
}

// ---- worked out once, for every metre ------------------------------------------------------
export const LAND = {
  x0: -Math.ceil(HALF_X + 26),
  z0: MIDDLE - HALF_Z - 26,
  nx: 2 * Math.ceil(HALF_X + 26) + 1,
  nz: 2 * (HALF_Z + 26) + 1,
};
export const HEIGHTS = new Float32Array(LAND.nx * LAND.nz);
for (let j = 0, p = 0; j < LAND.nz; j++)
  for (let i = 0; i < LAND.nx; i++, p++)
    HEIGHTS[p] = shape(LAND.x0 + i, LAND.z0 + j);

/** how high the ground is */
export function groundHeight(/** @type {number} */ x, /** @type {number} */ z) {
  const u = Math.min(LAND.nx - 1.001, Math.max(0, x - LAND.x0)),
    v = Math.min(LAND.nz - 1.001, Math.max(0, z - LAND.z0));
  const [i, j] = [Math.floor(u), Math.floor(v)],
    p = j * LAND.nx + i;
  return mix(
    mix(HEIGHTS[p], HEIGHTS[p + 1], u - i),
    mix(HEIGHTS[p + LAND.nx], HEIGHTS[p + LAND.nx + 1], u - i),
    v - j,
  );
}
/** which way is uphill, as metres up for each metre along x and z */
export const uphill = (/** @type {number} */ x, /** @type {number} */ z) => [
  groundHeight(x + 0.5, z) - groundHeight(x - 0.5, z),
  groundHeight(x, z + 0.5) - groundHeight(x, z - 0.5),
];
export const TOO_STEEP = 1.1; // you cannot walk up this
/** how sandy a place is, 0 to 1: only the cove has a beach */
export const sandAt = (/** @type {number} */ x, /** @type {number} */ z) =>
  ease(coveAt(x, z), 0.2, 0.6) *
  (1 -
    ease(
      groundHeight(x, z) + 1.4 * noise(x * 0.3, z * 0.3),
      OCEAN_Y + 2.6,
      OCEAN_Y + 4.4,
    ));
/** where wild grass grows, 0 to 1 */
export function wildGrass(/** @type {number} */ x, /** @type {number} */ z) {
  if (groundHeight(x, z) < OCEAN_Y + 2.4) return 0;
  const [dx, dz] = uphill(x, z);
  return (
    (1 - ease(Math.hypot(dx, dz), 0.7, 1)) *
    (1 - sandAt(x, z)) *
    ease(groundHeight(x, z), OCEAN_Y + 2.4, OCEAN_Y + 4) *
    ease(fromTrail(x, z), 0, 0.5)
  );
}
export { noise };

// ---- for the sea's shaders ------------------------------------------------------------------
const num = (/** @type {number} */ v) => v.toFixed(3);
export const SHORE_GLSL = `float inland(vec2 p) {
      vec2 q = p - vec2(0.0, ${num(MIDDLE)}); float r = length(q) + 0.001, a = atan(q.y, q.x);
      vec2 s = pow(abs(q / vec2(${num(HALF_X)}, ${num(HALF_Z)})), vec2(${num(POWER)}));
      float edge = r / max(pow(s.x + s.y, ${num(1 / POWER)}), 0.001);
      edge -= ${num(COVE.deep)} * (1.0 - smoothstep(${num(COVE.from)}, ${num(COVE.to)}, abs(a - 1.570796)));
      ${BAYS.map(([n, high, at]) => `edge += ${num(high)} * sin(a * ${num(n)} + ${num(at)});`).join(" ")}
      return edge - r;
    }`;
export const SHAPE = { HALF_X, HALF_Z, BAYS, POWER, COVE, MIDDLE };
