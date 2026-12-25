// @ts-check
// The ground of the planets: a ball of grass and rock for each, and a map of it
// for the blades of grass (grass/blades.js).
import * as THREE from "three";
import {
  PLANETS,
  cubeDir,
  groundR,
  cutBy,
  noise,
  planAt,
  onTrack,
} from "../core/planets.js";
import { FIT } from "./grain.js";
import { DARK, shine } from "./lamps.js";
import { GROUND, bakedMat } from "./materials.js";
import { fromPath } from "./paths.js";
import { outside, worlds } from "./place.js";

/** @typedef {import("../core/planets.js").Planet} Planet */
/** @typedef {import("../core/planets.js").Vec} Vec */
export const CELLS = 96; // to a side of the cube
const N = CELLS + 1,
  LAND = 7 / 8, // which grain (grain.js): 7 is land, 8 is cliff
  CLIFF = 1;

const grass = new THREE.Color(GROUND),
  dry = new THREE.Color(0xa9ba68),
  stone = new THREE.Color(0x978d7e),
  tint = new THREE.Color();

/** the ground of one side of the cube, with a border one cell wide so that the
 * sides meet without a seam in the light
 * @param {Planet} p @param {number} face */
function heights(p, face) {
  const W = N + 2,
    at = new Float32Array(W * W * 3),
    far = new Float32Array(W * W);
  for (let j = 0; j < W; j++)
    for (let i = 0; i < W; i++) {
      const d = cubeDir(
          face,
          ((i - 1) / CELLS) * 2 - 1,
          ((j - 1) / CELLS) * 2 - 1,
        ),
        r = groundR(p, ...d),
        k = j * W + i;
      far[k] = r;
      at.set([d[0] * r, d[1] * r, d[2] * r], k * 3);
    }
  return { W, at, far };
}
const [a, b, n] = [0, 0, 0].map(() => new THREE.Vector3());
/** which way the ground faces at corner k of a side */
function facing(
  /** @type {Float32Array} */ at,
  /** @type {number} */ k,
  /** @type {number} */ W,
) {
  a.fromArray(at, (k + 1) * 3).sub(b.fromArray(at, (k - 1) * 3));
  const east = a.clone();
  a.fromArray(at, (k + W) * 3).sub(b.fromArray(at, (k - W) * 3));
  n.crossVectors(east, a).normalize();
  return n.dot(b.fromArray(at, k * 3)) < 0 ? n.negate() : n;
}
/** how much grass grows here, 0 to 1: rock shows where it is steep and in patches */
function green(
  /** @type {Planet} */ p,
  /** @type {Vec} */ [x, y, z],
  /** @type {number} */ up,
) {
  const s = THREE.MathUtils.smoothstep;
  const patch = noise(x * 0.09 + 7, y * 0.09 + 7, z * 0.09 + 7);
  const far = Math.hypot(x, y, z),
    [, side] = onTrack(p, x / far, y / far, z / far);
  const top =
    (y > 0 && Math.hypot(x, z) < p.r * 0.72) || // the side people arrive on
    Math.abs(side) < 38;
  return s(up, 0.86, 0.95) * (top ? 1 : 1 - s(patch, 0.68, 0.76));
}

/** how much of that is under water: no blades grow there */
function wet(/** @type {Planet} */ p, /** @type {Vec} */ [x, y, z]) {
  const far = Math.hypot(x, y, z),
    [s, side] = onTrack(p, x / far, y / far, z / far);
  if (Math.abs(side) > 40) return 0;
  return THREE.MathUtils.smoothstep(cutBy(p, s, side), 0.2, 0.5);
}

/** the numbers of the blades' map: height, grass and lamplight, six sides in a
 * row @type {Map<number, THREE.DataTexture>} */
const maps = new Map();
/** the map of planet p's ground, or nothing until it is made */
export const landMap = (/** @type {Planet} */ p) => maps.get(p.i);

const index = (() => {
  const list = [];
  for (let j = 0; j < CELLS; j++)
    for (let i = 0; i < CELLS; i++) {
      const k = j * N + i;
      list.push(k, k + 1, k + N, k + 1, k + N + 1, k + N);
    }
  return new THREE.BufferAttribute(new Uint16Array(list), 1);
})();
/** lay one side of a planet, and fill in its part of the map
 * @param {Planet} p @param {number} face @param {Uint16Array} map */
function laySide(p, face, map) {
  const { W, at, far } = heights(p, face);
  const { lamps } = outside[p.i],
    light = lamps.length ? shine(lamps) : DARK;
  const position = new Float32Array(N * N * 3),
    normal = new Float32Array(N * N * 3),
    color = new Float32Array(N * N * 3),
    lamp = new Float32Array(N * N),
    grain = new Int16Array(N * N * 4);
  const half = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const v = j * N + i,
        k = (j + 1) * W + i + 1;
      const [x, y, z] = /** @type {Vec} */ (
        Array.from(at.subarray(k * 3, k * 3 + 3))
      );
      const way = facing(at, k, W),
        up = (way.x * x + way.y * y + way.z * z) / far[k];
      const grows = green(p, [x, y, z], up),
        path =
          y > 0
            ? fromPath(p.i, ...planAt(p, [x / far[k], y / far[k], z / far[k]]))
            : 9;
      position.set([x, y, z], v * 3);
      way.toArray(normal, v * 3);
      const blue = noise(x * 0.04 + 90, y * 0.04, z * 0.04);
      tint
        .copy(grass)
        .lerp(dry, THREE.MathUtils.smoothstep(blue, 0.45, 0.8) * 0.55)
        .lerp(stone, 1 - grows);
      if (path < 0.6) tint.multiplyScalar(0.72);
      tint.toArray(color, v * 3);
      lamp[v] = light(x + p.x, y + p.y, z + p.z, way.x, way.y, way.z);
      const pack = 32767 / FIT / 3;
      grain.set(
        [x * pack, y * pack, z * pack, 32767 * (grows > 0.4 ? LAND : CLIFF)],
        v * 4,
      );
      map.set(
        [half(far[k]), half(grows * (1 - wet(p, [x, y, z]))), half(lamp[v]), 0],
        (j * N * 6 + face * N + i) * 4,
      );
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(color, 3));
  geo.setAttribute("lamp", new THREE.BufferAttribute(lamp, 1));
  geo.setAttribute("grain", new THREE.BufferAttribute(grain, 4, true));
  geo.setIndex(index);
  const ground = new THREE.Mesh(geo, bakedMat);
  ground.position.set(p.x, p.y, p.z);
  ground.receiveShadow = true;
  ground.renderOrder = 2; // after the grass, which hides much of it
  worlds[p.i].add(ground);
}
/** the jobs that lay the ground of planet i, one for each side; its lamps must be known */
export function layLand(/** @type {number} */ i) {
  const p = PLANETS[i],
    map = new Uint16Array(N * 6 * N * 4);
  const jobs = [2, 4, 0, 1, 5, 3].map((face) => () => laySide(p, face, map));
  jobs.push(() => {
    const made = new THREE.DataTexture(
      ...[map, N * 6, N, THREE.RGBAFormat, THREE.HalfFloatType],
    );
    made.magFilter = made.minFilter = THREE.LinearFilter;
    made.needsUpdate = true;
    maps.set(i, made);
  });
  return jobs;
}
