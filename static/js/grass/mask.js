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
import { HALL_COUNT, hallX, isCircle, solids } from "../world/halls.js";

// ---- grass and wind -------------------------------------------------------------------
// Every blade is placed on the GPU from a fixed seed, wrapped around you, so the lawn is always under your feet and costs nothing to move. A mask keeps
// blades out from under halls, blocks and stairs (and right up to their feet). Wind rolls broad gusts downwind (the same way the clouds drift); blades lean
// and flutter with them, brighten as they bend, and stay flattened behind you for a few seconds. Pale motes drift downwind through the air.
export const WIND = new THREE.Vector2(-0.95, -0.32); // the way the wind blows (and the clouds go)
const MPX = 8,
  MW = Math.ceil(PLATFORM_WIDTH * MPX),
  MD = Math.ceil((PLATFORM_SOUTH - PLATFORM_NORTH) * MPX); // grass mask: 8 pixels per metre, so grass meets the edge of every object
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
for (let i = 0; i < HALL_COUNT; i++)
  clearRect(
    hallX(i) - HALL_HALF - WALL_THICKNESS / 2,
    -HALL_HALF - WALL_THICKNESS / 2,
    hallX(i) + HALL_HALF + WALL_THICKNESS / 2,
    HALL_HALF + WALL_THICKNESS / 2,
  ); // under each hall
solids.forEach((o) => {
  if (!isCircle(o) && o.y0 < 0.1 && o.y1 > 0.1)
    clearRect(o.x0, o.z0, o.x1, o.z1);
}); // under blocks, stairs, pillars, walls: grass grows right up to their feet
clearRect(
  -PLATFORM_WIDTH / 2 - 1,
  PLATFORM_NORTH - 1,
  PLATFORM_WIDTH / 2 + 1,
  PLATFORM_NORTH + 0.1,
);
clearRect(
  -PLATFORM_WIDTH / 2 - 1,
  PLATFORM_SOUTH - 0.1,
  PLATFORM_WIDTH / 2 + 1,
  PLATFORM_SOUTH + 1,
); // a thin bare rim at the edge
clearRect(
  -PLATFORM_WIDTH / 2 - 1,
  PLATFORM_NORTH - 1,
  -PLATFORM_WIDTH / 2 + 0.1,
  PLATFORM_SOUTH + 1,
);
clearRect(
  PLATFORM_WIDTH / 2 - 0.1,
  PLATFORM_NORTH - 1,
  PLATFORM_WIDTH / 2 + 1,
  PLATFORM_SOUTH + 1,
);
const maskTex = new THREE.DataTexture(
  maskData,
  MW,
  MD,
  THREE.RedFormat,
  THREE.UnsignedByteType,
);
maskTex.magFilter = maskTex.minFilter = THREE.LinearFilter;
maskTex.needsUpdate = true;
export const GRASS_MASK_GLSL = `uniform sampler2D grassMask;
  float grassOk(vec2 xz) {   // 1 where grass may grow, 0 under objects, with a crisp edge
    vec2 uv = vec2((xz.x + ${(PLATFORM_WIDTH / 2).toFixed(2)}) / ${PLATFORM_WIDTH.toFixed(2)}, (xz.y - ${PLATFORM_NORTH.toFixed(2)}) / ${(PLATFORM_SOUTH - PLATFORM_NORTH).toFixed(2)});
    return (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) ? smoothstep(0.35, 0.65, texture2D(grassMask, uv).r) : 0.0;
  }`;
export const U_GRASS = { grassMask: { value: maskTex } };
