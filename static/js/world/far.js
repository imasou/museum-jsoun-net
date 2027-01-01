// @ts-check
// A whole planet as you see it from another: everything on it in a few meshes, one
// for each material, with far fewer triangles. It takes the place of the real ones
// until you come close.
import * as THREE from "three";
import { later } from "../core/later.js";
import { bakedMat, glowMat, leafMat, willowMat } from "./materials.js";
import { flameMat } from "./lamps.js";
import { worlds } from "./place.js";

/** what is part of it; fires and water are too small to see from there */
const PART = new Set([bakedMat, leafMat, willowMat, glowMat, flameMat]);
export const partOfFar = (/** @type {THREE.Mesh} */ mesh) =>
  PART.has(/** @type {any} */ (mesh.material));

/** only the corners that `list` uses @returns {THREE.BufferGeometry} */
function only(
  /** @type {THREE.BufferGeometry} */ geo,
  /** @type {ArrayLike<number>} */ list,
) {
  // a Map would say the same, many times more slowly
  const place = new Int32Array(geo.attributes.position.count).fill(-1),
    kept = new Uint32Array(Math.min(place.length, list.length)),
    index = new Uint32Array(list.length);
  let size = 0;
  for (let i = 0; i < list.length; i++) {
    const from = list[i];
    if (place[from] < 0) kept[(place[from] = size++)] = from;
    index[i] = place[from];
  }
  const out = new THREE.BufferGeometry();
  out.setIndex(new THREE.BufferAttribute(index, 1));
  for (const [name, a] of Object.entries(geo.attributes)) {
    const { array, itemSize, normalized } =
      /** @type {THREE.BufferAttribute} */ (a);
    const Kind = /** @type {any} */ (array).constructor,
      to = new Kind(size * itemSize);
    for (let v = 0; v < size; v++)
      for (let k = 0; k < itemSize; k++)
        to[v * itemSize + k] = array[kept[v] * itemSize + k];
    out.setAttribute(name, new THREE.BufferAttribute(to, itemSize, normalized));
  }
  return out;
}
const EACH = 5, // one leaf in so many is left from afar,
  WIDER = 1.8; // so much bigger, so that the trees stay as full
/** a few big leaves for many small ones @param {THREE.BufferGeometry} geo */
function fewLeaves(geo) {
  const from = /** @type {THREE.BufferAttribute} */ (geo.index).array,
    /** @type {number[][]} */
    leaves = [];
  // the triangles of a leaf come after each other and share corners
  let leaf = /** @type {number[]} */ ([]),
    n = 0;
  for (let i = 0; i < from.length; i += 3) {
    const three = [from[i], from[i + 1], from[i + 2]];
    if (!three.some((v) => leaf.includes(v))) {
      leaf = [];
      if (n++ % EACH === 0) leaves.push(leaf);
    }
    leaf.push(...three);
  }
  const out = only(geo, leaves.flat()),
    { array } = out.attributes.position;
  let at = 0;
  for (const { length } of leaves) {
    const corners = [
      ...new Set(
        /** @type {any} */ (out.index).array.subarray(at, at + length),
      ),
    ];
    at += length;
    for (let k = 0; k < 3; k++) {
      const middle =
        corners.reduce((sum, v) => sum + array[v * 3 + k], 0) / corners.length;
      for (const v of corners)
        array[v * 3 + k] = middle + (array[v * 3 + k] - middle) * WIDER;
    }
  }
  return out;
}
/** all of them after each other @param {THREE.BufferGeometry[]} parts */
function join(parts) {
  const out = new THREE.BufferGeometry(),
    first = [0];
  for (const g of parts)
    first.push(first[first.length - 1] + g.attributes.position.count);
  for (const [name, a] of Object.entries(parts[0].attributes)) {
    const { array, itemSize, normalized } =
      /** @type {THREE.BufferAttribute} */ (a);
    const Kind = /** @type {any} */ (array).constructor,
      to = new Kind(first[parts.length] * itemSize);
    parts.forEach((g, i) =>
      to.set(g.attributes[name].array, first[i] * itemSize),
    );
    out.setAttribute(name, new THREE.BufferAttribute(to, itemSize, normalized));
  }
  const lists = parts.map((g) => /** @type {any} */ (g.index).array),
    index = new Uint32Array(lists.reduce((n, list) => n + list.length, 0));
  let at = 0;
  lists.forEach((list, i) => {
    for (let k = 0; k < list.length; k++) index[at++] = list[k] + first[i];
  });
  out.setIndex(new THREE.BufferAttribute(index, 1));
  return out;
}

/** make planet i's, a little at a time, and hand it over when it is there
 * @param {number} i
 * @param {{ mesh: THREE.Mesh, list: THREE.BufferAttribute }[]} parts with the triangles to use of each
 * @param {(meshes: THREE.Mesh[]) => void} done */
export function makeFar(i, parts, done) {
  const own = new THREE.Matrix4().copy(worlds[i].matrixWorld).invert(),
    /** @type {Map<any, THREE.BufferGeometry[]>} */
    kinds = new Map(),
    /** @type {THREE.Mesh[]} */
    made = [];
  for (const { mesh, list } of parts) {
    // the planet turns before the job is done, so take where it stands now
    const stands = own.clone().multiply(mesh.matrixWorld);
    const kind = kinds.get(mesh.material) ?? [];
    kinds.set(mesh.material, kind);
    later(
      () =>
        void kind.push(
          (mesh.material === bakedMat ||
          mesh.material === glowMat ||
          mesh.material === flameMat
            ? only(mesh.geometry, list.array)
            : fewLeaves(mesh.geometry)
          ).applyMatrix4(stands),
        ),
    );
  }
  for (const [material, kind] of kinds)
    later(() => {
      const mesh = new THREE.Mesh(join(kind), material);
      mesh.userData.moves = true; // not one of the still ones itself
      mesh.receiveShadow = true; // as the real ones, or it needs shaders of its own
      mesh.visible = false;
      mesh.renderOrder = 2;
      made.push(mesh);
    });
  later(() => {
    worlds[i].add(...made);
    done(made);
  });
}
