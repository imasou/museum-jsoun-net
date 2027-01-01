// @ts-check
// Many small still solids drawn as one: each mesh costs a draw call (two with
// shadows), so whatever never moves is baked into one mesh per material.
import * as THREE from "three";
import { FLOOR_HEIGHT } from "../core/config.js";
import { grainOn } from "./grain.js";
import { fireMat, mergeFire } from "./fire.js";
import { DARK, flameMat } from "./lamps.js";
import { bakedMat, glowMat, leafMat, potMat } from "./materials.js";

/** darker where walls and furniture meet the floor or the ceiling
 * @param {number} y @param {number} up how far the surface faces up
 * @param {boolean} indoors */
function nookShade(y, up, indoors) {
  if (up > 0.6 || y < -0.1) return 1;
  if (!indoors && y > 2.5) return 1;
  if (!indoors) return 1 - 0.38 * Math.exp(-Math.max(0, y) * 3);
  const h = y % FLOOR_HEIGHT;
  return (
    1 - 0.38 * Math.exp(-Math.max(0, h) * 3) - 0.2 * Math.exp((h - 5) * 2.5)
  );
}

/** what a piece outdoors stands on: a point of the ground and the way up there
 * @typedef {{ at: number[], up: number[] }} Foot */
/** work out the light and shade of the corners from `from` up to `to` */
function lightUp(
  /** @type {import("./lamps.js").LampLight} */ light,
  /** @type {Float32Array} */ p,
  /** @type {Float32Array} */ n,
  /** @type {number} */ from,
  /** @type {number} */ to,
  /** @type {Float32Array} */ lamp,
  /** @type {Float32Array} */ color,
  /** @type {Foot | undefined} */ foot,
  bare = false,
) {
  for (let i = from; i < to; i++) {
    const k = i * 3;
    lamp[i] =
      light === DARK
        ? 0
        : light(p[k], p[k + 1], p[k + 2], n[k], n[k + 1], n[k + 2]);
    if (bare) continue;
    let [high, up] = [p[k + 1], n[k + 1]];
    if (foot) {
      const { at, up: u } = foot;
      high =
        (p[k] - at[0]) * u[0] +
        (p[k + 1] - at[1]) * u[1] +
        (p[k + 2] - at[2]) * u[2];
      up = n[k] * u[0] + n[k + 1] * u[1] + n[k + 2] * u[2];
    }
    const shade = nookShade(high, up, !foot);
    for (let c = k; c < k + 3; c++) color[c] *= shade;
  }
}

/** give n corners from `first` one colour, copying what is done already: far
 * quicker than writing them one by one
 * @param {Float32Array} color @param {THREE.Color} colour @param {number} first @param {number} n */
function paint(color, colour, first, n) {
  const from = first * 3,
    to = from + n * 3;
  if (n <= 0) return;
  colour.toArray(color, from);
  for (let done = 3; done < to - from; done *= 2)
    color.copyWithin(from + done, from, Math.min(from + done, to - done));
}

const turned = new THREE.Matrix3();
/** copy a solid's corners to `position` and `normal`, from corner `first`, where it stands */
function stand(
  /** @type {THREE.Mesh} */ mesh,
  /** @type {Float32Array} */ position,
  /** @type {Float32Array} */ normal,
  /** @type {number} */ first,
) {
  const { position: from, normal: facing } = mesh.geometry.attributes,
    [p, n] = [from.array, facing.array],
    m = mesh.matrixWorld.elements,
    t = turned.getNormalMatrix(mesh.matrixWorld).elements;
  const [lo, hi] = [
    [1e9, 1e9, 1e9],
    [-1e9, -1e9, -1e9],
  ]; // the box it fills
  for (let i = 0, k = first * 3; i < p.length; i += 3, k += 3) {
    const [x, y, z] = [p[i], p[i + 1], p[i + 2]];
    position[k] = m[0] * x + m[4] * y + m[8] * z + m[12];
    position[k + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
    position[k + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
    for (let c = 0; c < 3; c++) {
      const at = position[k + c];
      if (at < lo[c]) lo[c] = at;
      if (at > hi[c]) hi[c] = at;
    }
    const [u, v, w] = [n[i], n[i + 1], n[i + 2]];
    const a = t[0] * u + t[3] * v + t[6] * w,
      b = t[1] * u + t[4] * v + t[7] * w,
      c = t[2] * u + t[5] * v + t[8] * w,
      long = Math.sqrt(a * a + b * b + c * c) || 1;
    normal[k] = a / long;
    normal[k + 1] = b / long;
    normal[k + 2] = c / long;
  }
  return [lo, hi];
}

/** @param {Uint32Array} index @param {Record<string, any[]>} lists each a list of numbers, and how many belong to a corner */
function geometry(index, lists) {
  const geo = new THREE.BufferGeometry();
  for (const [name, [array, size]] of Object.entries(lists))
    if (array?.length)
      geo.setAttribute(
        name,
        new THREE.BufferAttribute(array, size, name === "grain"),
      );
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  return geo;
}

/**
 * One mesh holding every given mesh where it stands. With `light`, each keeps
 * its own material's colour as vertex colours, so they can share `material`,
 * and gets the lamplight that falls on it.
 * @param {THREE.Mesh[]} meshes standing in the space the result is added to
 * @param {THREE.Material} material
 * @param {import("./lamps.js").LampLight | null} [light]
 * @param {boolean | null} [indoors] whether there are ceilings to be darker under; null for the ground itself, which has no corners to darken
 */
export function merge(meshes, material, light = null, indoors = true) {
  const leafy = material === leafMat || material === potMat;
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
    grain = new Int16Array(light && !leafy ? vertices * 4 : 0),
    uv = new Float32Array(leafy ? vertices * 2 : 0),
    index = new Uint32Array(corners);
  let [v, c] = [0, 0];
  for (const mesh of meshes) {
    const g = mesh.geometry;
    mesh.updateWorldMatrix(true, false);
    if (grain.length) {
      const made = /** @type {THREE.Material} */ (mesh.material).userData.grain;
      grainOn(g, made ?? "none", grain, v, mesh.matrixWorld);
    }
    if (leafy) uv.set(g.attributes.uv.array, v * 2);
    const [lo, hi] = stand(mesh, position, normal, v);
    const n = g.attributes.position.count;
    if (color) {
      const m = /** @type {THREE.MeshStandardMaterial} */ (mesh.material);
      if (g.attributes.color) color.set(g.attributes.color.array, v * 3);
      else paint(color, m.color, v, n);
    }
    if (light && color) {
      const { foot } = mesh.userData;
      lightUp(
        light.near?.(lo, hi) ?? light,
        position,
        normal,
        v,
        v + n,
        lamp,
        color,
        foot,
        indoors === null,
      );
    }
    const count = g.index?.count ?? n;
    for (let i = 0; i < count; i++)
      index[c + i] = v + (g.index ? g.index.getX(i) : i);
    v += n;
    c += count;
  }
  const geo = geometry(index, {
    ...{ position: [position, 3], normal: [normal, 3], color: [color, 3] },
    ...{ lamp: [lamp, 1], grain: [grain, 4], uv: [uv, 2] },
  });
  const out = new THREE.Mesh(geo, material);
  out.castShadow = out.receiveShadow = true;
  return out;
}

/** merge everything in one place: a mesh of solids, one of leaves, one of flames
 * @param {THREE.Mesh[]} meshes @param {import("./lamps.js").LampLight} light */
export function bake(
  meshes,
  light,
  indoors = /** @type {boolean | null} */ (true),
) {
  const glows = (/** @type {THREE.Mesh} */ o) =>
    /** @type {THREE.Material} */ (o.material).userData.glows;
  const of = (/** @type {THREE.Material} */ m) =>
    meshes.filter((o) => o.material === m);
  const shining = meshes.filter(glows);
  const [leaves, flames, fires] = [leafMat, flameMat, fireMat].map(of),
    solids = meshes.filter(
      (o) =>
        !glows(o) &&
        ![leafMat, flameMat, fireMat].includes(/** @type {any} */ (o.material)),
    );
  const baked = [];
  if (solids.length) baked.push(merge(solids, bakedMat, light, indoors));
  if (leaves.length)
    baked.push(merge(leaves, indoors ? potMat : leafMat, light, indoors));
  if (flames.length) baked.push(merge(flames, flameMat));
  if (shining.length) baked.push(merge(shining, glowMat, DARK, null));
  if (fires.length) baked.push(mergeFire(fires));
  return baked;
}
