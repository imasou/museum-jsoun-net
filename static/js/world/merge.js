// @ts-check
// Many small still solids drawn as one: each mesh costs a draw call (two with
// shadows), so whatever never moves is baked into one mesh per material.
import * as THREE from "three";
import { FLOOR_HEIGHT } from "../core/config.js";
import { BRUSH, skinOn } from "./skins.js";

/** darker where walls and furniture meet the floor or the ceiling
 * @param {number} y @param {number} up how far the surface faces up
 * @param {boolean} indoors */
function nookShade(y, up, indoors) {
  if (up > 0.6 || y < -0.1) return 1;
  if (!indoors) return 1 - 0.38 * Math.exp(-Math.max(0, y) * 3);
  const h = y % FLOOR_HEIGHT;
  return (
    1 - 0.38 * Math.exp(-Math.max(0, h) * 3) - 0.2 * Math.exp((h - 5) * 2.5)
  );
}

/** work out the light and shade of the corners from `from` up to `to` */
function lightUp(
  /** @type {import("./lamps.js").LampLight} */ light,
  /** @type {Float32Array} */ p,
  /** @type {Float32Array} */ n,
  /** @type {number} */ from,
  /** @type {number} */ to,
  /** @type {Float32Array} */ lamp,
  /** @type {Float32Array} */ color,
  /** @type {boolean} */ indoors,
) {
  for (let i = from; i < to; i++) {
    const k = i * 3;
    lamp[i] = light(p[k], p[k + 1], p[k + 2], n[k], n[k + 1], n[k + 2]);
    const shade = nookShade(p[k + 1], n[k + 1], indoors);
    for (let c = k; c < k + 3; c++) color[c] *= shade;
  }
}

/**
 * One mesh holding every given mesh where it stands. With `light`, each keeps
 * its own material's colour as vertex colours, so they can share `material`,
 * and gets the lamplight that falls on it.
 * @param {THREE.Mesh[]} meshes standing in the space the result is added to
 * @param {THREE.Material} material
 * @param {import("./lamps.js").LampLight | null} [light]
 * @param {boolean} [indoors] whether there are ceilings to be darker under
 */
export function merge(meshes, material, light = null, indoors = true) {
  let vertices = 0,
    corners = 0;
  for (const { geometry: g } of meshes) {
    vertices += g.attributes.position.count;
    corners += (g.index ?? g.attributes.position).count;
  }
  const position = new Float32Array(vertices * 3),
    normal = new Float32Array(vertices * 3),
    color = light ? new Float32Array(vertices * 3) : null,
    lamp = new Float32Array(light ? vertices : 0),
    skin = new Float32Array(light ? vertices * 3 : 0),
    index = new Uint32Array(corners);
  let v = 0,
    c = 0;
  for (const mesh of meshes) {
    const g = mesh.geometry;
    mesh.updateWorldMatrix(true, false);
    const own = light ? g.attributes.position.array.slice() : [],
      ownNormal = light ? g.attributes.normal.array.slice() : [];
    g.applyMatrix4(mesh.matrixWorld); // each solid has a geometry of its own
    const n = g.attributes.position.count;
    position.set(g.attributes.position.array, v * 3);
    normal.set(g.attributes.normal.array, v * 3);
    if (color) {
      const m = /** @type {THREE.MeshStandardMaterial} */ (mesh.material);
      if (g.attributes.color) color.set(g.attributes.color.array, v * 3);
      else for (let i = 0; i < n; i++) m.color.toArray(color, (v + i) * 3);
    }
    if (light && color) {
      const { userData } = /** @type {THREE.Material} */ (mesh.material);
      skinOn(g, own, ownNormal, userData.skin ?? BRUSH, skin, v);
      lightUp(light, position, normal, v, v + n, lamp, color, indoors);
    }
    const count = g.index?.count ?? n;
    for (let i = 0; i < count; i++)
      index[c + i] = v + (g.index ? g.index.getX(i) : i);
    v += n;
    c += count;
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  if (color) geo.setAttribute("color", new THREE.BufferAttribute(color, 3));
  if (light) {
    geo.setAttribute("lamp", new THREE.BufferAttribute(lamp, 1));
    geo.setAttribute("skin", new THREE.BufferAttribute(skin, 3));
  }
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  const out = new THREE.Mesh(geo, material);
  out.castShadow = out.receiveShadow = true;
  return out;
}
