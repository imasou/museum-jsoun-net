// @ts-check
// Lamplight, worked out once: how brightly the lamps of a floor shine on each
// corner of everything there. Real lights would each cost time on every pixel;
// this costs next to nothing, and every floor can be lit at once.
import * as THREE from "three";
import { FLOOR_HEIGHT, U_LAMP, U_WAKE } from "../core/config.js";

/** @typedef {{ x: number, y: number, z: number, power: number }} Lamp */
/** the light at a point of a surface facing (nx, ny, nz); `near` gives the same
 * light for the inside of a box only, with fewer lamps to go through
 * @typedef {((x: number, y: number, z: number, nx: number, ny: number, nz: number) => number)
 *   & { near?: (lo: number[], hi: number[]) => LampLight }} LampLight */

export const REACH = 10; // metres
export const DARK = /** @type {LampLight} */ (() => 0);
/** @param {Lamp[]} lamps @returns {LampLight} */
export const shine = (lamps) =>
  Object.assign(shineAt(lamps), {
    near: (/** @type {number[]} */ lo, /** @type {number[]} */ hi) => {
      const some = lamps.filter(({ x, y, z }) => {
        const [dx, dy, dz] = [x, y, z].map((v, k) =>
          Math.max(0, lo[k] - v, v - hi[k]),
        );
        return dx * dx + dy * dy + dz * dz < REACH * REACH;
      });
      if (!some.length) return DARK;
      return some.length < lamps.length ? shineAt(some) : shineAt(lamps);
    },
  });
/** @param {Lamp[]} lamps @returns {LampLight} */
const shineAt = (lamps) => (x, y, z, nx, ny, nz) => {
  let light = 0;
  for (const l of lamps) {
    const dx = l.x - x,
      dy = l.y - y,
      dz = l.z - z,
      square = dx * dx + dy * dy + dz * dz;
    if (square > REACH * REACH) continue;
    const d = Math.sqrt(square) || 0.01,
      facing = (dx * nx + dy * ny + dz * nz) / d,
      spread = Math.max(0, 0.25 + 0.75 * facing),
      fade = 1 - (d / REACH) ** 2;
    light += (l.power * spread * fade * fade) / (1 + (d / 3) ** 2);
  }
  return light;
};

/**
 * The light inside and round one building: each floor's lamps stay on their
 * floor, and those outside light only the outside.
 * @param {number} hx the building's middle
 * @param {number} half from there to the inner walls
 * @param {Lamp[][]} floors the lamps on each floor, the roof last
 * @param {Lamp[]} outside
 * @returns {LampLight}
 */
export function buildingLight(hx, half, floors, outside) {
  const close = half + REACH + 4; // further lamps light nothing of this building
  const inside = floors.map(shine),
    round = shine(
      outside.filter(
        (l) => Math.abs(l.x - hx) < close && Math.abs(l.z) < close,
      ),
    ),
    roof = floors.length - 1;
  /** @type {LampLight} */
  const all = (x, y, z, nx, ny, nz) => {
    const floor = Math.min(roof, Math.floor((y + 0.01) / FLOOR_HEIGHT)),
      indoors = Math.abs(x - hx) < half + 0.05 && Math.abs(z) < half + 0.05;
    if (floor === roof || (indoors && floor >= 0))
      return inside[Math.max(0, floor)](x, y, z, nx, ny, nz);
    return round(x, y, z, nx, ny, nz);
  };
  const edge = half + 0.05,
    level = (/** @type {number} */ y) =>
      Math.min(roof, Math.floor((y + 0.01) / FLOOR_HEIGHT));
  all.near = (lo, hi) => {
    const [a, b] = [level(lo[1]), level(hi[1])];
    if (a === roof) return inside[roof].near?.(lo, hi) ?? all;
    if (b === roof) return all;
    if (lo[0] > hx + edge || hi[0] < hx - edge || lo[2] > edge || hi[2] < -edge)
      return round.near?.(lo, hi) ?? all;
    const within =
      lo[0] > hx - edge && hi[0] < hx + edge && lo[2] > -edge && hi[2] < edge;
    return (within && a === b && a >= 0 && inside[a].near?.(lo, hi)) || all;
  };
  return all;
}

const CANDLE = new THREE.Color(1.0, 0.7, 0.43).multiplyScalar(1.7);
/** flames and bulbs, which glow by themselves */
export const flameMat = new THREE.MeshStandardMaterial({
  color: 0xffc878,
  emissive: 0xff8c28,
  emissiveIntensity: 1.6,
});
/** the lamps come alight as you land and go out as you leave
 * @param {number} dt @param {boolean} away flying between planets */
export function lightLamps(dt, away) {
  U_WAKE.value = THREE.MathUtils.clamp(
    U_WAKE.value + (away ? -dt / 0.8 : dt / 4.5),
    0,
    1,
  );
  U_LAMP.value.copy(CANDLE).multiplyScalar(U_WAKE.value);
}
