// @ts-check
// Sheets over the objects, for studying with nothing but the place to go by.
// The sheets of a room are one mesh. Each of them has the same number of corners,
// so one can be moved or left out without touching the others.
import * as THREE from "three";
import { REDUCED_MOTION } from "../core/config.js";
import { roomOf } from "../player/physics.js";
import { loci, rooms } from "./halls.js";
import { bakedMat, paint } from "./materials.js";
import { merge } from "./merge.js";

const linen = paint(0xd0c6b2, "cloth"),
  ROUND = 48, // corners round a sheet
  LIFT = 0.5, // seconds
  HIGH = 0.9; // metres a sheet rises as it is pulled off

/** the rows of a sheet from its top outwards and down: how far out, from 0 to 1, how
 * high over the top in metres, and how far down the sides, from 0 to 1 */
const ROWS = [
  [0.02, 0.05, 0],
  [0.45, 0.045, 0],
  [0.85, 0.035, 0],
  [0.97, 0.022, 0],
  [1, 0, 0.04],
  [1, 0, 0.25],
  [1, 0, 0.5],
  [1, 0, 0.75],
  [1, 0, 1],
];
/** a sheet that hides a box of this size, its hem at height 0
 * @param {number} wide @param {number} high @param {number} deep
 * @param {number} turn where its folds are */
function drape(wide, high, deep, turn) {
  const position = [],
    index = [];
  for (const [out, up, down] of ROWS)
    for (let k = 0; k < ROUND; k++) {
      const a = (k / ROUND) * 2 * Math.PI,
        [c, s] = [Math.cos(a), Math.sin(a)];
      // nearly a rectangle, a little larger so that the corners of the box fit in
      const r = (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** -0.2 * out,
        fold = Math.cos(9 * a + turn) + 0.6 * Math.cos(14 * a + 2.3 * turn),
        flare = down * (0.055 + 0.028 * fold);
      position.push(
        c * (r * (wide * 0.58 + 0.03) + flare),
        Math.max(0.008, high * (1 - down) + up),
        s * (r * (deep * 0.58 + 0.03) + flare),
      );
    }
  const ring = (/** @type {number} */ row, /** @type {number} */ k) =>
    row * ROUND + (k % ROUND);
  for (let k = 1; k + 1 < ROUND; k++) index.push(0, k + 1, k); // the middle of the top
  for (let row = 0; row + 1 < ROWS.length; row++)
    for (let k = 0; k < ROUND; k++) {
      const [a, b] = [ring(row, k), ring(row, k + 1)],
        [c, d] = [ring(row + 1, k), ring(row + 1, k + 1)];
      index.push(a, b, d, a, d, c);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

/** `flat`: the corners of all the sheets as they lie, `all`: the triangles
 * @typedef {{ mesh: THREE.Mesh, items: any[], tops: THREE.Vector3[], flat: Float32Array, all: Uint32Array }} Sheets */
/** @type {Map<number, Sheets>} */
const sets = new Map();
let on = false;
/** the items without their sheet @type {Set<any>} */
const bare = new Set();
/** the sheets on the move: how far each is lifted, 0 to 1, and which way it goes
 * @type {Map<any, { up: number, way: number }>} */
const moving = new Map();

/** the sheets of room i @param {number} i @returns {Sheets | null} */
function make(i) {
  const items = loci.filter((l) => l.roomIndex === i),
    { group, light } = rooms[i];
  if (!items.length || !group.parent) return null;
  // the items are kept as their planet has them, and the room is drawn as its wing has it
  const home = group.parent.matrix.clone().invert(),
    size = new THREE.Vector3();
  const parts = items.map((l, k) => {
    const object = l.g.children[1]; // the box round it (halls.js)
    new THREE.Box3()
      .setFromBufferAttribute(object.geometry.attributes.position)
      .getSize(size);
    const sheet = new THREE.Mesh(
      drape(Math.max(size.x, 0.4), size.y, Math.max(size.z, 0.4), k * 1.7),
      linen,
    );
    sheet.applyMatrix4(object.matrix);
    sheet.position.y -= size.y / 2;
    sheet.applyMatrix4(l.g.matrix);
    sheet.applyMatrix4(home);
    return {
      sheet,
      top: sheet.position.clone().setY(sheet.position.y + size.y),
    };
  });
  const mesh = merge(
    parts.map((p) => p.sheet),
    bakedMat,
    light,
  );
  parts.forEach((p) => p.sheet.geometry.dispose());
  mesh.userData.moves = true; // not still, so cull.js leaves it alone
  group.add(mesh);
  const { position } = mesh.geometry.attributes,
    { index } = mesh.geometry;
  return {
    ...{ mesh, items, tops: parts.map((p) => p.top) },
    flat: Float32Array.from(position.array),
    all: Uint32Array.from(/** @type {THREE.BufferAttribute} */ (index).array),
  };
}

/** draw item l's sheet lifted so far; at 1 it is gone @param {any} l @param {number} up */
function show(l, up) {
  const set = sets.get(l.roomIndex),
    k = set?.items.indexOf(l) ?? -1;
  if (!set || k < 0) return;
  const { mesh, items, tops, flat, all } = set,
    position = /** @type {THREE.BufferAttribute} */ (
      mesh.geometry.attributes.position
    ),
    index = /** @type {THREE.BufferAttribute} */ (mesh.geometry.index);
  const n = all.length / items.length,
    drawn = all.subarray(k * n, (k + 1) * n);
  if (up < 1) index.array.set(drawn, k * n);
  else index.array.fill(0, k * n, (k + 1) * n);
  index.needsUpdate = true;
  // gathered towards its top, and up
  const { x, y, z } = tops[k],
    m = flat.length / items.length,
    thin = 1 - 0.8 * up * up;
  for (let c = k * m; c < (k + 1) * m; c += 3) {
    position.array[c] = x + (flat[c] - x) * thin;
    position.array[c + 1] =
      y + (flat[c + 1] - y) * (1 - 0.3 * up) + HIGH * up * up;
    position.array[c + 2] = z + (flat[c + 2] - z) * thin;
  }
  position.needsUpdate = true;
}

/** are the objects covered at all? */
export const covering = () => on;
export const isCovered = (/** @type {any} */ l) => on && !bare.has(l);
/** put a sheet over every object, or take them all away @param {boolean} yes */
export function coverAll(yes) {
  on = yes;
  moving.clear();
  for (const l of bare) show(l, 0);
  bare.clear();
  for (const { mesh } of sets.values()) mesh.visible = on;
}
const move = (/** @type {any} */ l, /** @type {number} */ way) => {
  const up = moving.get(l)?.up ?? (way > 0 ? 0 : 1);
  moving.set(l, { up, way });
};
/** pull the sheet off an item */
export function lift(/** @type {any} */ l) {
  if (bare.has(l)) return;
  bare.add(l);
  move(l, 1);
}
/** and put it back */
export function drop(/** @type {any} */ l) {
  if (bare.delete(l)) move(l, -1);
}

/** once a frame: the sheets of a room that has come into sight, and those on the move
 * @param {number} dt */
export function moveSheets(dt) {
  if (!on) return;
  const here = roomOf(),
    bald = (/** @type {number} */ i) =>
      !sets.has(i) && rooms[i]?.group.visible && loci.length > 0;
  const next =
    here >= 0 && bald(here) ? here : rooms.findIndex((_, i) => bald(i));
  if (next >= 0) {
    const set = make(next);
    if (set) sets.set(next, set);
    for (const l of bare) if (l.roomIndex === next) show(l, 1);
  }
  for (const [l, m] of moving) {
    m.up = REDUCED_MOTION ? Math.max(0, m.way) : m.up + (m.way * dt) / LIFT;
    m.up = Math.min(1, Math.max(0, m.up));
    show(l, m.up);
    if (m.up === (m.way > 0 ? 1 : 0)) moving.delete(l);
  }
}
