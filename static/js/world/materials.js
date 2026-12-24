// @ts-check
// Matte materials and the box helper.
import { std } from "./clouds.js";
import * as THREE from "three";

// matte, like a clean unfinished model: plaster-white surfaces, depth comes from shadow and occlusion
export const GLOW = 0.25; // the same everywhere: a shadow is the same grey on a wall, a floor or a table
export const GROUND = 0x86c26a; // meadow green; it glows its own green (not white), so shade keeps the hue
export const groundMat = std(GROUND, 1, GLOW, GROUND),
  cliffMat = std(0xd8cdbb, 1, GLOW);
export const wallMat = std(0xffffff, 1, GLOW),
  floorMat = std(0xffffff, 1, GLOW),
  blockMat = std(0xffffff, 1, GLOW),
  pageMat = std(0xffffff, 1, GLOW),
  woodMat = std(0xffffff, 1, GLOW);
export const box = (
  /** @type {number} */ w,
  /** @type {number} */ h,
  /** @type {number} */ d,
  /** @type {THREE.Material | THREE.Material[]} */ m,
  x = 0,
  y = 0,
  z = 0,
) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  b.castShadow = b.receiveShadow = true;
  return b;
};
