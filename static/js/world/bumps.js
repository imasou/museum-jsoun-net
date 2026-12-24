// @ts-check
// What you can bump into and stand on. A castle stands upright, so its solids
// are kept as they are in the world. Everything else on a planet leans with the
// ground it is on, and keeps its solids in a space of its own.
import { PLANETS } from "../core/planets.js";

/**
 * A box (x0, z0, x1, z1) or a circle (cx, cz, r); both have a height range y0..y1.
 * `seat`: you can sit on it, and look this way (0 is +z).
 * `slip`: too steep to stand on, you slide off away from its middle.
 * @typedef {{ x0: number, z0: number, x1: number, z1: number, y0: number, y1: number,
 *   on: boolean, cx?: number, cz?: number, r?: number, slip?: boolean, seat?: number }} Solid
 */
/** @typedef {{ at: import("../core/planets.js").Vec, q: import("../core/planets.js").Quat, reach: number, solids: Solid[], seat?: Seat }} Prop */
/** where you sit on a thing, as if it stood upright at 0, and how high the seat
 * is; you look to +z @typedef {{ x: number, z: number, y: number }} Seat */

/** for each planet, its castle @type {Solid[][]} */
export const castles = PLANETS.map(() => []);
/** for each planet, the ground its castle covers @type {Solid[][]} */
export const covered = PLANETS.map(() => []);
/** for each planet, what stands on its ground @type {Prop[][]} */
export const props = PLANETS.map(() => []);

/** @param {Solid} o @returns {o is Solid & { cx: number, cz: number, r: number }} */
export const isCircle = (o) => o.cx !== undefined;
/** @typedef {[x0: number, z0: number, x1: number, z1: number, y0: number, y1: number]} Box */
/** @typedef {[cx: number, cz: number, r: number, y0: number, y1: number]} Round */
/** @type {(...o: Box) => Solid} */
export const boxSolid = (x0, z0, x1, z1, y0, y1) => ({
  ...{ x0, z0, x1, z1, y0, y1 },
  on: true,
});
/** @type {(...o: Round) => Solid} */
export const roundSolid = (cx, cz, r, y0, y1) => ({
  ...{ x0: cx - r, x1: cx + r, z0: cz - r, z1: cz + r },
  ...{ y0, y1, on: true, cx, cz, r },
});
/** how far (x, z) is from the outline of a solid, 0 inside it */
export function beside(
  /** @type {Solid} */ o,
  /** @type {number} */ x,
  /** @type {number} */ z,
) {
  if (isCircle(o)) return Math.max(0, Math.hypot(x - o.cx, z - o.cz) - o.r);
  return Math.hypot(
    Math.max(o.x0 - x, 0, x - o.x1),
    Math.max(o.z0 - z, 0, z - o.z1),
  );
}
