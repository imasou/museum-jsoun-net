// @ts-check
// Where grass may grow.
import * as THREE from "three";
import {
  HALL_HALF,
  PLATFORM_NORTH,
  PLATFORM_SOUTH,
  PLATFORM_WIDTH,
  WALL_THICKNESS,
} from "../core/config.js";
import { SITES } from "../world/sites.js";
import { allDoorLamps } from "../world/castle.js";
import { GROUND_LAMPS, PATHS, fromPath } from "../world/grounds.js";
import { isCircle, solids } from "../world/halls.js";
import { HEIGHTS, LAND, groundHeight, wildGrass } from "../world/island.js";
import { REACH, shine } from "../world/lamps.js";

// ---- grass and wind -------------------------------------------------------------------
// Every blade is placed on the GPU from a fixed seed, wrapped around you, so the lawn is always under your feet and costs nothing to move. A mask keeps
// blades out from under halls, blocks and stairs (and right up to their feet). Wind rolls broad gusts downwind (the same way the clouds drift); blades lean
// and flutter with them, brighten as they bend, and stay flattened behind you for a few seconds. Pale motes drift downwind through the air.
export const WIND = new THREE.Vector2(-0.95, -0.32); // the way the wind blows (and the clouds go)
const MPX = 7,
  MW = Math.ceil(PLATFORM_WIDTH * MPX),
  MD = Math.ceil((PLATFORM_SOUTH - PLATFORM_NORTH) * MPX); // grass mask: 7 pixels per metre, so grass meets the edge of every object
const maskData = new Uint8Array(MW * MD).fill(255);
const clearRect = (
  /** @type {number} */ x0,
  /** @type {number} */ z0,
  /** @type {number} */ x1,
  /** @type {number} */ z1,
  m = 0,
) => {
  // zero every mask pixel whose centre lies inside the rectangle grown by m
  const i0 = Math.max(0, Math.floor((x0 - m + PLATFORM_WIDTH / 2) * MPX) - 1),
    i1 = Math.min(MW - 1, Math.ceil((x1 + m + PLATFORM_WIDTH / 2) * MPX) + 1);
  const j0 = Math.max(0, Math.floor((z0 - m - PLATFORM_NORTH) * MPX) - 1),
    j1 = Math.min(MD - 1, Math.ceil((z1 + m - PLATFORM_NORTH) * MPX) + 1);
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const cx = (i + 0.5) / MPX - PLATFORM_WIDTH / 2,
        cz = (j + 0.5) / MPX + PLATFORM_NORTH;
      if (cx >= x0 - m && cx <= x1 + m && cz >= z0 - m && cz <= z1 + m)
        maskData[j * MW + i] = 0;
    }
};
for (const { x, z } of SITES)
  clearRect(
    x - HALL_HALF - WALL_THICKNESS / 2,
    z - HALL_HALF - WALL_THICKNESS / 2,
    x + HALL_HALF + WALL_THICKNESS / 2,
    z + HALL_HALF + WALL_THICKNESS / 2,
  ); // under each hall
solids.forEach((o) => {
  const ground = groundHeight((o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2) + 0.1;
  if (!isCircle(o) && o.y0 < ground && o.y1 > ground)
    clearRect(o.x0, o.z0, o.x1, o.z1);
}); // under blocks, stairs, pillars, walls: grass grows right up to their feet
/** run through the pixels within `r` of the box from (x0, z0) to (x1, z1) */
function eachPixel(
  /** @type {{ x0: number, z0: number, x1: number, z1: number, r: number }} */ o,
  /** @type {(p: number, x: number, z: number) => void} */ visit,
) {
  const at = (/** @type {number} */ v, /** @type {number} */ most) =>
    Math.max(0, Math.min(most, Math.floor(v * MPX)));
  const i0 = at(Math.min(o.x0, o.x1) - o.r + PLATFORM_WIDTH / 2, MW),
    i1 = at(Math.max(o.x0, o.x1) + o.r + PLATFORM_WIDTH / 2, MW),
    j0 = at(Math.min(o.z0, o.z1) - o.r - PLATFORM_NORTH, MD),
    j1 = at(Math.max(o.z0, o.z1) + o.r - PLATFORM_NORTH, MD);
  for (let j = j0; j < j1; j++)
    for (let i = i0; i < i1; i++)
      visit(
        j * MW + i,
        (i + 0.5) / MPX - PLATFORM_WIDTH / 2,
        (j + 0.5) / MPX + PLATFORM_NORTH,
      );
}
for (const { x, z } of SITES)
  clearRect(x - 2.3, z + HALL_HALF, x + 2.3, z + HALL_HALF + 1.9); // the doorsteps
// the paths, with a slightly ragged edge
for (const stretch of PATHS)
  eachPixel(stretch, (p, x, z) => {
    const ragged = 0.1 * Math.sin(x * 3.1 + z * 1.7) * Math.sin(z * 4.3 - x);
    if (fromPath(x, z) < ragged - 0.1) maskData[p] = 0;
  });
// Beside the mask, which way blades fan out near an object: how much freer the
// lawn is 0.3 m to one side than to the other. Worked out once here, it costs a
// blade one lookup instead of five.
const FAN = 0.3 * MPX; // in pixels
/** the mask between pixels, with the crisp edge the shaders give it */
function freeAt(/** @type {number} */ x, /** @type {number} */ y) {
  const at = (/** @type {number} */ i, /** @type {number} */ j) =>
    maskData[
      Math.min(MD - 1, Math.max(0, j)) * MW + Math.min(MW - 1, Math.max(0, i))
    ] / 255;
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [x - i, y - j];
  const free =
    (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) +
    (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
  return THREE.MathUtils.smoothstep(free, 0.35, 0.65);
}
// the lamplight on the lawn, for the blades
export const LAMP_MOST = 2; // what the texture's 1 stands for
const lampData = new Float32Array(MW * MD);
const lamps = [...GROUND_LAMPS, ...allDoorLamps()];
for (const lamp of lamps) {
  const light = shine([lamp]),
    { x, z } = lamp;
  eachPixel({ x0: x, x1: x, z0: z, z1: z, r: REACH }, (p, px, pz) => {
    lampData[p] += light(px, groundHeight(px, pz) + 0.3, pz, 0, 1, 0);
  });
}
const lawnData = new Uint8Array(MW * MD * 4);
for (let j = 0; j < MD; j++)
  for (let i = 0; i < MW; i++) {
    const p = j * MW + i;
    const awayX = freeAt(i + FAN, j) - freeAt(i - FAN, j),
      awayZ = freeAt(i, j + FAN) - freeAt(i, j - FAN);
    const lamp = Math.min(1, lampData[p] / LAMP_MOST);
    // red: the mask; green and blue: the fan, with 128 for none; alpha: lamplight
    lawnData.set(
      [maskData[p], 128 + 127 * awayX, 128 + 127 * awayZ, 255 * lamp],
      p * 4,
    );
  }
const maskTex = new THREE.DataTexture(
  lawnData,
  MW,
  MD,
  THREE.RGBAFormat,
  THREE.UnsignedByteType,
);
maskTex.magFilter = maskTex.minFilter = THREE.LinearFilter;
maskTex.needsUpdate = true;
// how high the ground is, for every metre of the island, and how much grass grows
// there: the mask covers only the level ground
const wild = new Uint16Array(LAND.nx * LAND.nz * 2);
for (let j = 0, p = 0; j < LAND.nz; j++)
  for (let i = 0; i < LAND.nx; i++, p++) {
    wild[p * 2] = THREE.DataUtils.toHalfFloat(HEIGHTS[p]);
    wild[p * 2 + 1] = THREE.DataUtils.toHalfFloat(
      wildGrass(LAND.x0 + i, LAND.z0 + j),
    );
  }
const landTex = new THREE.DataTexture(
  wild,
  LAND.nx,
  LAND.nz,
  THREE.RGFormat,
  THREE.HalfFloatType,
);
landTex.magFilter = landTex.minFilter = THREE.LinearFilter;
landTex.needsUpdate = true;
export const GRASS_MASK_GLSL = `uniform sampler2D grassMask, grassLand;
  vec2 landAt(vec2 xz) {   // x: height; y: how much grass
    return texture2D(grassLand, (xz - vec2(${(LAND.x0 - 0.5).toFixed(1)}, ${(LAND.z0 - 0.5).toFixed(1)})) / vec2(${LAND.nx.toFixed(1)}, ${LAND.nz.toFixed(1)})).xy;
  }
  vec4 lawnAt(vec2 xz) {   // w: lamplight; x: 1 where grass may grow, 0 under objects, with a crisp edge; yz: which way blades fan out near an object
    vec2 uv = vec2((xz.x + ${(PLATFORM_WIDTH / 2).toFixed(2)}) / ${PLATFORM_WIDTH.toFixed(2)}, (xz.y - ${PLATFORM_NORTH.toFixed(2)}) / ${(PLATFORM_SOUTH - PLATFORM_NORTH).toFixed(2)});
    if (uv.x <= 0.0 || uv.x >= 1.0 || uv.y <= 0.0 || uv.y >= 1.0) return vec4(1.0, 0.0, 0.0, 0.0);
    vec4 lawn = texture2D(grassMask, uv);
    return vec4(smoothstep(0.35, 0.65, lawn.r), (lawn.gb * 255.0 - 128.0) / 127.0, lawn.a * ${LAMP_MOST.toFixed(1)});
  }
  float grassOk(vec2 xz) { return lawnAt(xz).x; }`;
export const U_GRASS = {
  grassMask: { value: maskTex },
  grassLand: { value: landTex },
};
