// @ts-check
// Matte materials and the box helper.
import { std } from "./clouds.js";
import * as THREE from "three";
import { leafMap } from "./leaves-map.js";

// matte, like a clean unfinished model: plaster-white surfaces, depth comes from shadow and occlusion
export const GLOW = 0.12; // the same everywhere: a shadow is the same grey on a wall, a floor or a table
export const GROUND = 0x6fa556; // meadow green; it glows its own green (not white), so shade keeps the hue
export const pageMat = std(0xffffff, 1, GLOW);
// Buildings, furniture and items are baked into big meshes that share this one:
// each corner has its own colour and share of the lamplight.
/** @type {any} */
export const bakedMat = std(0xffffff, 0.85, GLOW, 0xffffff, "solid");
bakedMat.vertexColors = true;
/** sprays of leaves @type {any} */
export const leafMat = std(0xffffff, 0.9, GLOW, 0xffffff, "leaf");
/** the same, on plants indoors: there is no wind there @type {any} */
export const potMat = std(0xffffff, 0.9, GLOW, 0xffffff, "pot");
for (const m of [leafMat, potMat])
  Object.assign(m, {
    ...{ vertexColors: true, map: leafMap, alphaTest: 0.4 },
    ...{ side: THREE.DoubleSide, shadowSide: THREE.DoubleSide },
  });
/** the strands of the great willow @type {any} */
export const willowMat = std(0xffffff, 0.9, GLOW, 0xffffff, "willow");
Object.assign(willowMat, {
  ...{ vertexColors: true, map: leafMap, alphaTest: 0.4 },
  ...{ side: THREE.DoubleSide, shadowSide: THREE.DoubleSide },
});
/** a colour to bake, and what it is made of; it is never drawn as itself
 * @param {THREE.ColorRepresentation} color
 * @param {import("./grain.js").Grain} [grain] */
export const paint = (color, grain = "none") => {
  const m = new THREE.MeshBasicMaterial({ color });
  m.userData.grain = grain;
  return m;
};
/** a colour for cushions and curtains: boxes of it are stuffed, so rounder
 * @param {THREE.ColorRepresentation} color */
export const cloth = (color) => {
  const m = paint(color, "cloth");
  m.userData.stuffed = true;
  return m;
};
/** what shines by itself: crystals, magic water, the discs of the launchers */
export const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
/** a colour to bake into something that shines @param {THREE.ColorRepresentation} color */
export const glowPaint = (color) => {
  const m = new THREE.MeshBasicMaterial({ color });
  m.userData.glows = true;
  return m;
};
export const wallMat = paint(0xf0e6d2, "plaster"),
  stoneMat = paint(0xbdb09a, "stone"),
  rockMat = paint(0x8f877b, "stone"),
  paleStoneMat = paint(0xece2cd, "stone"),
  timberMat = paint(0x553c29, "wood"),
  floorMat = paint(0xc09a6c, "wood"),
  blockMat = paint(0x9c7448, "wood"), // stairs, rails and blocks: lighter wood
  woodMat = paint(0x996c42, "wood"),
  ironMat = paint(0x3d3a3c);

/** the corners and triangles of a box with its edges taken off: each face is
 * drawn in a little, and the light rolls over the strips between them */
const SOFT = (() => {
  /** @type {number[][]} */ const corners = []; // [axis, x, y, z] with signs
  for (let axis = 0; axis < 3; axis++)
    for (let k = 0; k < 8; k++)
      corners.push([axis, k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1]);
  const find = (/** @type {number} */ axis, /** @type {number[]} */ s) =>
    axis * 8 + (s[0] > 0 ? 1 : 0) + (s[1] > 0 ? 2 : 0) + (s[2] > 0 ? 4 : 0);
  const at = corners.map(([axis, ...s]) =>
    s.map((v, i) => (i === axis ? v : v * 0.8)),
  );
  /** @type {number[]} */ const index = [];
  const face = (/** @type {number[]} */ ...ring) => {
    const [p, q, r] = ring.map((i) => new THREE.Vector3(...at[i]));
    const out = q.clone().sub(p).cross(r.clone().sub(p));
    if (out.dot(p) < 0) ring.reverse();
    for (let i = 1; i + 1 < ring.length; i++)
      index.push(ring[0], ring[i], ring[i + 1]);
  };
  for (let a = 0; a < 3; a++) {
    const [b, c] = [(a + 1) % 3, (a + 2) % 3];
    const signs = (
      /** @type {number} */ x,
      /** @type {number} */ y,
      /** @type {number} */ z,
    ) => {
      const s = [0, 0, 0];
      [s[a], s[b], s[c]] = [x, y, z];
      return s;
    };
    for (const s of [-1, 1]) {
      face(
        ...[
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([y, z]) => find(a, signs(s, y, z))),
      );
      for (const t of [-1, 1])
        face(
          find(a, signs(s, t, -1)),
          find(a, signs(s, t, 1)),
          find(b, signs(s, t, 1)),
          find(b, signs(s, t, -1)),
        );
    }
  }
  for (let k = 0; k < 8; k++) face(k, 8 + k, 16 + k);
  return { corners, index };
})();
/** a box with softened edges */
export class SoftBox extends THREE.BufferGeometry {
  constructor(
    /** @type {number} */ w,
    /** @type {number} */ h,
    /** @type {number} */ d,
    most = 0.035,
    share = 0.18,
  ) {
    super();
    const size = [w / 2, h / 2, d / 2],
      soft = Math.min(most, 2 * share * Math.min(...size));
    const position = new Float32Array(72),
      normal = new Float32Array(72);
    SOFT.corners.forEach(([axis, ...s], i) => {
      for (let k = 0; k < 3; k++)
        position[i * 3 + k] = s[k] * (k === axis ? size[k] : size[k] - soft);
      normal[i * 3 + axis] = s[axis];
    });
    this.setAttribute("position", new THREE.BufferAttribute(position, 3));
    this.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
    this.setIndex(SOFT.index);
    this.parameters = { width: w, height: h, depth: d };
  }
}

export const box = (
  /** @type {number} */ w,
  /** @type {number} */ h,
  /** @type {number} */ d,
  /** @type {THREE.Material} */ m,
  x = 0,
  y = 0,
  z = 0,
) => {
  const geo = m.userData.stuffed
    ? new SoftBox(w, h, d, 0.1, 0.4)
    : new SoftBox(w, h, d);
  const b = new THREE.Mesh(geo, m);
  b.position.set(x, y, z);
  b.castShadow = b.receiveShadow = true;
  return b;
};
