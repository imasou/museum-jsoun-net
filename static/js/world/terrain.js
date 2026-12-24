// @ts-check
// The ground itself: soft earth where it is gentle, bare rock where it is steep.
import * as THREE from "three";
import { OCEAN_Y } from "../core/config.js";
import {
  HEIGHTS,
  LAND,
  fromTrail,
  inland,
  noise,
  coveAt,
  sandAt,
  uphill,
} from "./island.js";
import { paint } from "./materials.js";
import { mesh } from "./solids.js";

const { smoothstep } = THREE.MathUtils;
const [GRASS, DRY, SAND, WET, TRAIL, ROCK, DARK, PALE] = [
  0x4a6a34, 0x6d7a3c, 0xcbb78e, 0x96845f, 0x93805f, 0x958a78, 0x5f5850,
  0xb9ab90,
].map((c) => new THREE.Color(c));

const rockAt = new THREE.Color();
/** bare rock, in layers, darker and wetter near the sea */
function rockColor(
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
) {
  const layer = 0.5 + 0.5 * Math.sin(y * 2.3 + 5 * noise(x * 0.08, z * 0.08));
  return rockAt
    .copy(ROCK)
    .lerp(PALE, 0.7 * noise(x * 0.06 + 7, z * 0.06 + y * 0.2))
    .lerp(DARK, 0.5 * layer * noise(x * 0.2, z * 0.2 + y * 0.3))
    .lerp(DARK, 0.8 * (1 - smoothstep(y, OCEAN_Y + 0.4, OCEAN_Y + 2.2)));
}
/** the corners of the ground, a metre apart, less even where it is steep, and
 * darker under the trees @param {number[][]} trees x, z and how wide */
function corners(trees) {
  const { nx, nz, x0, z0 } = LAND,
    position = new Float32Array(nx * nz * 3),
    color = new Float32Array(nx * nz * 3),
    c = new THREE.Color();
  for (let j = 0, p = 0; j < nz; j++)
    for (let i = 0; i < nx; i++, p++) {
      const [x, z] = [x0 + i, z0 + j],
        [dx, dz] = uphill(x, z),
        y = HEIGHTS[p],
        steep = smoothstep(Math.hypot(dx, dz), 0.85, 1.25);
      const own = 1.5 * (noise(x * 0.7, z * 0.7 + y * 0.9) - 0.5),
        other = 1.5 * (noise(x * 0.7 + 40, z * 0.7 - y * 0.9) - 0.5);
      position.set([x + own * steep, HEIGHTS[p], z + other * steep], p * 3);
      c.copy(GRASS)
        .lerp(DRY, noise(x * 0.05, z * 0.05) * 0.8)
        .lerp(TRAIL, 1 - smoothstep(fromTrail(x, z), -0.3, 0.9))
        .lerp(SAND, sandAt(x, z))
        .lerp(WET, 1 - smoothstep(inland(x, z), 0.5, 3.5));
      const low = 1 - smoothstep(y, OCEAN_Y + 2, OCEAN_Y + 4);
      c.lerp(
        rockColor(x, y, z),
        Math.max(steep, low * (1 - smoothstep(coveAt(x, z), 0.2, 0.6))),
      );
      c.toArray(color, p * 3);
    }
  shadeUnder(trees, color);
  return { position, color };
}
/** soft shade on the ground under each tree */
function shadeUnder(
  /** @type {number[][]} */ trees,
  /** @type {Float32Array} */ color,
) {
  for (const [x, z, r] of trees)
    for (let j = Math.ceil(z - r); j <= z + r; j++)
      for (let i = Math.ceil(x - r); i <= x + r; i++) {
        const p = ((j - LAND.z0) * LAND.nx + i - LAND.x0) * 3,
          k = 0.5 + 0.5 * smoothstep(Math.hypot(i - x, j - z), 0, r);
        for (let c = p; c < p + 3; c++) color[c] *= k;
      }
}

/** the triangles of the ground, gentle ones and steep ones apart */
function triangles(/** @type {Float32Array} */ position) {
  const { nx, nz } = LAND;
  /** @type {number[]} */ const gentle = [];
  /** @type {number[]} */ const steep = [];
  const [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3());
  const add = (/** @type {number[]} */ three) => {
    three.forEach((p, i) => [a, b, c][i].fromArray(position, p * 3));
    if (Math.max(a.y, b.y, c.y) < OCEAN_Y - 3) return; // out of sight in the sea
    const up = b.sub(a).cross(c.sub(a)).normalize().y;
    (up < 0.7 ? steep : gentle).push(...three);
  };
  for (let j = 0; j + 1 < nz; j++)
    for (let i = 0; i + 1 < nx; i++) {
      const p = j * nx + i;
      add([p, p + nx, p + 1]);
      add([p + 1, p + nx, p + nx + 1]);
    }
  return { gentle, steep };
}

const LONG = 2.3; // metres: longer edges of a cliff are cut in half
const far = (/** @type {THREE.Vector4} */ p, /** @type {THREE.Vector4} */ q) =>
  (p.x - q.x) ** 2 + (p.y - q.y) ** 2 + (p.z - q.z) ** 2;
/** cut a cliff's triangles small, so that it can have ledges. Two triangles
 * agree on whether to cut the edge they share, so no gap opens between them.
 * @param {THREE.Vector4[]} three @param {THREE.Vector4[]} out */
function cut(three, out, times = 5) {
  const half = three.map((p, i) => {
    const q = three[(i + 1) % 3];
    return far(p, q) > LONG * LONG ? p.clone().lerp(q, 0.5) : null;
  });
  const first = half.findIndex((m) => m);
  if (first < 0 || !times) return void out.push(...three);
  const [a, b, c] = [0, 1, 2].map((i) => three[(first + i) % 3]),
    [ab, bc, ca] = [0, 1, 2].map((i) => half[(first + i) % 3]);
  /** @type {(THREE.Vector4 | null)[]} the corners left when a's side is cut off */
  const round = [ab, b, bc, c, ca, a];
  const rest = /** @type {THREE.Vector4[]} */ (round.filter((p) => p));
  for (let i = 1; i + 1 < rest.length; i++)
    cut([rest[0], rest[i], rest[i + 1]], out, times - 1);
}
/** push a point of a cliff in or out: ledges of harder rock, and blocks.
 * Its w is 1 where it meets the gentle ground, which stays where it is. */
function carve(/** @type {THREE.Vector4} */ p) {
  const { x, y, z } = p,
    [dx, dz] = uphill(x, z),
    steep = Math.hypot(dx, dz);
  const layer = (y + 7 * noise(x * 0.035, z * 0.035)) / 4.3,
    ledge = layer - Math.floor(layer),
    hard = smoothstep(noise(x * 0.09 + 5, z * 0.09 + y * 0.12), 0.3, 0.75);
  // only inwards: what you bump into is the uncarved shape
  const deep =
    Math.max(
      0,
      1.9 * hard * (1 - smoothstep(ledge, 0, 0.2) + ledge) +
        4 * noise(x * 0.09, z * 0.09 + 60) +
        1.5 * noise(x * 0.5 + y * 0.4, z * 0.5 + y * 0.6) -
        1.3,
    ) *
    smoothstep(steep, 1, 2.2) *
    (1 - p.w);
  if (steep && deep)
    p.set(x + (dx / steep) * deep, y, z + (dz / steep) * deep, p.w);
}

/** bare rock in flat faces */
function rockFace(
  /** @type {Float32Array} */ position,
  /** @type {Float32Array} */ shades,
  /** @type {number[]} */ index,
  /** @type {Set<number>} */ held,
) {
  /** @type {THREE.Vector4[]} */ const points = [];
  const corner = (/** @type {number} */ p) =>
    new THREE.Vector4(
      ...position.subarray(p * 3, p * 3 + 3),
      held.has(p) ? 1 : 0,
    );
  for (let i = 0; i < index.length; i += 3)
    cut(index.slice(i, i + 3).map(corner), points);
  const at = new Float32Array(points.length * 3),
    color = new Float32Array(points.length * 3),
    c = new THREE.Color();
  points.forEach((shared, i) => {
    const p = shared.clone(),
      [dx, dz] = uphill(p.x, p.z);
    const near =
      ((Math.round(p.z) - LAND.z0) * LAND.nx + Math.round(p.x) - LAND.x0) * 3;
    carve(p);
    at.set([p.x, p.y, p.z], i * 3);
    c.fromArray(shades, near)
      .lerp(rockColor(p.x, p.y, p.z), smoothstep(Math.hypot(dx, dz), 0.8, 1.4))
      .toArray(color, i * 3);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(at, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(color, 3));
  geo.computeVertexNormals(); // no corner is shared, so every face is flat
  return mesh(geo, paint(0xffffff, "cliff"));
}

/** @param {number[][]} trees */
export function layLand(trees) {
  const { position, color } = corners(trees),
    { gentle, steep } = triangles(position);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(color, 3));
  geo.setIndex(gentle);
  geo.computeVertexNormals();
  return [
    mesh(geo, paint(0xffffff, "land")),
    rockFace(position, color, steep, new Set(gentle)),
  ];
}
