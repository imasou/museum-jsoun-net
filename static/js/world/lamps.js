// @ts-check
// Lamplight, worked out once: how brightly the lamps of a floor shine on each
// corner of everything there. Real lights would each cost time on every pixel;
// this costs next to nothing, and every floor can be lit at once.
import * as THREE from "three";
import { FLOOR_HEIGHT, U_LAMP } from "../core/config.js";

/** @typedef {{ x: number, y: number, z: number, power: number }} Lamp */
/** the light at a point of a surface facing (nx, ny, nz)
 * @typedef {(x: number, y: number, z: number, nx: number, ny: number, nz: number) => number} LampLight */

export const REACH = 10; // metres
/** @param {Lamp[]} lamps @returns {LampLight} */
export const shine = (lamps) => (x, y, z, nx, ny, nz) => {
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
  return (x, y, z, nx, ny, nz) => {
    const floor = Math.min(roof, Math.floor((y + 0.01) / FLOOR_HEIGHT)),
      indoors = Math.abs(x - hx) < half + 0.05 && Math.abs(z) < half + 0.05;
    if (floor === roof || (indoors && floor >= 0))
      return inside[Math.max(0, floor)](x, y, z, nx, ny, nz);
    return round(x, y, z, nx, ny, nz);
  };
}

const CANDLE = new THREE.Color(1.0, 0.56, 0.24),
  BY_DAY = 0.3,
  AT_NIGHT = 1.5;
/** flames and bulbs, which glow by themselves */
export const flameMat = new THREE.MeshStandardMaterial({
  color: 0xffc878,
  emissive: 0xff8c28,
  emissiveIntensity: 1,
});
/** @param {number} night 0 by day, 1 at night */
export function lightLamps(night) {
  const on = THREE.MathUtils.smoothstep(night, 0.2, 0.8);
  U_LAMP.value
    .copy(CANDLE)
    .multiplyScalar(THREE.MathUtils.lerp(BY_DAY, AT_NIGHT, on));
  flameMat.emissiveIntensity = 0.7 + 0.9 * on;
}
