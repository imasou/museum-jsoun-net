// @ts-check
// Where the buildings stand on the island.
import { BUILDINGS, HALL_SPACING } from "../core/config.js";

/** where each building stands: the middle ones further back and higher up
 * @type {{ x: number, y: number, z: number }[]} */
export const SITES = Array.from({ length: BUILDINGS }, (_, b) => {
  const k = b - (BUILDINGS - 1) / 2,
    out = Math.min(1, Math.abs(k));
  return {
    x: k * HALL_SPACING,
    y: out < 1 ? 6 : k < 0 ? 0 : 2.4,
    z: Math.round(-20 * (1 - out)),
  };
});
