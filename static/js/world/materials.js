// @ts-check
// Matte materials and the box helper.
import { std } from "./clouds.js";
import * as THREE from "three";

// matte, like a clean unfinished model: plaster-white surfaces, depth comes from shadow and occlusion
export const GLOW = 0.25; // the same everywhere: a shadow is the same grey on a wall, a floor or a table
export const GROUND = 0x86c26a; // meadow green; it glows its own green (not white), so shade keeps the hue
export const groundMat = std(GROUND, 1, GLOW, GROUND),
  cliffMat = std(0xd8cdbb, 1, GLOW);
export const pageMat = std(0xffffff, 1, GLOW);
// Buildings, furniture and items are baked into big meshes that share this one:
// each corner has its own colour and its own share of the lamplight.
/** @type {any} its WebGPU twin gets an emissiveNode (gpu/nodes.js) */
export const bakedMat = std(0xffffff, 0.85, GLOW, 0xffffff, true);
bakedMat.vertexColors = true;
/** a colour to bake: it is never drawn as itself
 * @param {THREE.ColorRepresentation} color */
export const paint = (color) => new THREE.MeshBasicMaterial({ color });
export const wallMat = paint(0xf0ddb8), // plaster
  stoneMat = paint(0xb5a78f),
  paleStoneMat = paint(0xd9c9a8),
  timberMat = paint(0x5b3a22),
  floorMat = paint(0xc9a877),
  blockMat = paint(0xa9784a), // stairs, rails and blocks: lighter wood
  woodMat = paint(0x8a5a34),
  ironMat = paint(0x33302f);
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
