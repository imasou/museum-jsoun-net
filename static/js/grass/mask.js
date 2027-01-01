// @ts-check
// Where grass may grow on top of a planet: not on the paths, nor under walls and
// stones. A crisp map of the middle of each planet's plan; further out
// the coarse one of the ground (world/land.js) is enough.
import * as THREE from "three";
import { CAT_PLANET, PLAN, inGarden } from "../core/cat-garden.js";
import { PLANETS, planAt, surface, turnBack } from "../core/planets.js";
import { castles, covered, beside, isCircle, props } from "../world/bumps.js";
import { fromPath } from "../world/paths.js";

export const HALF = 58, // metres of the plan it covers, either way
  PX = 6, // pixels a metre
  MOWN = 111; // grass at about a fifth of its height (grass/shader.js)
const W = 2 * HALF * PX;

/** @typedef {import("../world/bumps.js").Solid} Solid */
/** clear the pixels a solid covers; `to` gives a corner's place on the plan */
function clear(
  /** @type {Uint8Array} */ mask,
  /** @type {Solid} */ o,
  /** @type {(x: number, z: number) => [number, number]} */ to,
  /** @type {(x: number, z: number) => [number, number]} */ from,
) {
  const corners = [
    to(o.x0, o.z0),
    to(o.x1, o.z0),
    to(o.x0, o.z1),
    to(o.x1, o.z1),
  ];
  const range = (/** @type {0 | 1} */ k) => {
    const v = corners.map((c) => c[k]);
    return [Math.min(...v), Math.max(...v)].map((x, i) =>
      Math.max(0, Math.min(W - 1, Math.floor((x + HALF) * PX) + i)),
    );
  };
  const [i0, i1] = range(0),
    [j0, j1] = range(1);
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const [x, z] = from((i + 0.5) / PX - HALF, (j + 0.5) / PX - HALF);
      const inside = isCircle(o)
        ? Math.hypot(x - o.cx, z - o.cz) < o.r
        : beside(o, x, z) === 0;
      if (inside) mask[j * W + i] = 0;
    }
}
/** the paths, with a slightly ragged edge */
function clearPaths(/** @type {Uint8Array} */ mask, /** @type {number} */ i) {
  for (let v = 0, k = 0; v < W; v++)
    for (let u = 0; u < W; u++, k++) {
      const [x, z] = [(u + 0.5) / PX - HALF, (v + 0.5) / PX - HALF];
      const ragged = 0.1 * Math.sin(x * 3.1 + z * 1.7) * Math.sin(z * 4.3 - x);
      if (fromPath(i, x, z) < ragged - 0.1) mask[k] = 0;
    }
}
const SHADE = 18; // metres: how far the willow's crown reaches
/** the cat's garden is mown short enough to see it in, and bare at its dishes */
function mowGarden(/** @type {Uint8Array} */ mask) {
  for (let v = 0, k = 0; v < W; v++)
    for (let u = 0; u < W; u++, k++) {
      const [x, z] = [(u + 0.5) / PX - HALF, (v + 0.5) / PX - HALF];
      if (!inGarden(x, z)) continue;
      const bare = [...PLAN.dishes, ...PLAN.bowls, PLAN.shelter].some(
        (o) => Math.hypot(x - o.x, z - o.z) < 0.5,
      );
      mask[k] = bare ? 0 : MOWN;
    }
}
/** little grass grows in the shade of the willow, in tufts */
function thinUnderWillow(/** @type {Uint8Array} */ mask) {
  const out = Math.ceil(SHADE * PX);
  let a = 7;
  for (let v = -out; v < out; v++)
    for (let u = -out; u < out; u++) {
      a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
      const shade = 1 - Math.hypot(u, v) / out;
      if (a / 2 ** 32 < Math.min(0.86, shade * 2.2))
        mask[(v + W / 2) * W + u + W / 2] = 0;
    }
}
/** @type {Map<number, THREE.DataTexture>} */
const masks = new Map();
export const lawnMask = (/** @type {number} */ i) => masks.get(i);
/** make the map of planet i, once everything on it is placed */
export function makeMask(/** @type {number} */ i) {
  const p = PLANETS[i],
    mask = new Uint8Array(W * W).fill(255);
  clearPaths(mask, i);
  if (i === CAT_PLANET) mowGarden(mask);
  if (!i) thinUnderWillow(mask);
  const floor = p.y + p.h + 0.1;
  const walls = castles[i].filter((o) => o.y0 < floor && o.y1 > floor);
  for (const o of [...covered[i], ...walls])
    clear(
      ...[mask, o],
      (x, z) => [x - p.x, z - p.z],
      (x, z) => [x + p.x, z + p.z],
    );
  for (const { at, q, solids } of props[i]) {
    const d = /** @type {const} */ ([at[0] - p.x, at[1] - p.y, at[2] - p.z]),
      long = Math.hypot(...d);
    const [mx, mz] = planAt(p, [d[0] / long, d[1] / long, d[2] / long]);
    if (Math.max(Math.abs(mx), Math.abs(mz)) > HALF + 3) continue;
    // a small thing: the plan round it is as good as flat
    const [ex, ez] = [surface(p, mx + 0.5, mz), surface(p, mx, mz + 0.5)].map(
      (s) => turnBack(q, [s[0] - at[0], s[1] - at[1], s[2] - at[2]]),
    );
    const [c, s] = [2 * ex[0], 2 * ex[2]],
      [c2, s2] = [2 * ez[2], 2 * ez[0]],
      det = c * c2 - s * s2;
    for (const o of solids)
      if (o.y0 < 0.1 && o.y1 > 0.1)
        clear(
          ...[mask, o],
          (x, z) => [mx + (x * c2 - z * s2) / det, mz + (z * c - x * s) / det],
          (x, z) => [
            (x - mx) * c + (z - mz) * s2,
            (x - mx) * s + (z - mz) * c2,
          ],
        );
  }
  const made = new THREE.DataTexture(mask, W, W, THREE.RedFormat);
  made.magFilter = made.minFilter = THREE.LinearFilter;
  made.unpackAlignment = 1;
  made.needsUpdate = true;
  masks.set(i, made);
}
