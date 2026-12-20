// @ts-check
// The platform, the halls and the items in them.
import {
  HALL_HALF,
  HALL_HEIGHT,
  HALL_SPACING,
  PALETTE,
  PLATFORM_NORTH,
  PLATFORM_SOUTH,
  PLATFORM_WIDTH,
  ROOM_TOTAL,
  TABLE_HEIGHT,
  U_RAYCOL,
  U_RAYK,
  WALL_THICKNESS,
} from "../core/config.js";
import {
  blockMat,
  box,
  cliffMat,
  floorMat,
  groundMat,
  wallMat,
  woodMat,
} from "./materials.js";
import { scene } from "../core/renderer.js";
import { ROOMS } from "../../data.js";
import { shareCloud } from "./clouds.js";
import { beam, shaftMat } from "./shafts.js";
import * as THREE from "three";
import { makeObj } from "./items.js";

// ---- the playground ------------------------------------------------------------------
// One flat platform in the sea. Each ROOMS entry is a plain hall (walls, windows, flat roof) in a row along the
// north edge. South of the halls is a test course (jump blocks, stairs, pillars, corners, a low tunnel) for movement.
/**
 * A box (x0, z0, x1, z1) or a circle (cx, cz, r); both have a height range y0..y1.
 * @typedef {{ x0: number, z0: number, x1: number, z1: number, y0: number, y1: number,
 *   on: boolean, cx?: number, cz?: number, r?: number }} Solid
 */
/** @type {Solid[]} */
export const solids = [];
/**
 * @param {Solid} o
 * @returns {o is Solid & { cx: number, cz: number, r: number }}
 */
export const isCircle = (o) => o.cx !== undefined; // boxes { x0, z0, x1, z1, y0, y1 } and circles { cx, cz, r, y0, y1 }: they stop you, and their tops are floors
/**
 * @type {any[]}
 */
export const loci = [];
export const HALL_COUNT = ROOM_TOTAL,
  hallX = (/** @type {number} */ i) =>
    (i - (HALL_COUNT - 1) / 2) * HALL_SPACING;
export const baseAt = (/** @type {number} */ x, /** @type {number} */ z) =>
  Math.abs(x) <= PLATFORM_WIDTH / 2 &&
  z >= PLATFORM_NORTH &&
  z <= PLATFORM_SOUTH
    ? 0
    : -Infinity;

/**
 * @param {number} x0
 * @param {number} z0
 * @param {number} x1
 * @param {number} z1
 * @param {number} y0
 * @param {number} y1
 */
export function solid(x0, z0, x1, z1, y0, y1) {
  /** @type {Solid} */
  const o = { x0, z0, x1, z1, y0, y1, on: true };
  solids.push(o);
  return o;
}
/**
 * @param {number} x0
 * @param {number} z0
 * @param {number} x1
 * @param {number} z1
 * @param {number} y0
 * @param {number} y1
 */
export function block(x0, z0, x1, z1, y0, y1, mat = wallMat) {
  scene.add(
    box(
      x1 - x0,
      y1 - y0,
      z1 - z0,
      mat,
      (x0 + x1) / 2,
      (y0 + y1) / 2,
      (z0 + z1) / 2,
    ),
  );
  return solid(x0, z0, x1, z1, y0, y1);
}
// a wall along x (axis "x", z = f) or along z, thickness t, with openings [{ a, b, y0, y1 }] measured along it
/**
 * @param {string} axis
 * @param {number} f
 * @param {number} a0
 * @param {number} a1
 * @param {number} y0
 * @param {number} y1
 * @param {number} t
 * @param {any[]} [ops]
 */
function wall(axis, f, a0, a1, y0, y1, t, ops = []) {
  const put = (
    /** @type {number} */ s0,
    /** @type {number} */ s1,
    /** @type {number} */ ya,
    /** @type {number} */ yb,
  ) => {
    if (s1 - s0 < 0.01 || yb - ya < 0.01) return;
    s0 -= 0.01;
    s1 += 0.01; // pieces overlap a hair, so no light or shadow gets through the seams
    if (axis === "x") block(s0, f - t / 2, s1, f + t / 2, ya, yb);
    else block(f - t / 2, s0, f + t / 2, s1, ya, yb);
  };
  let cur = a0;
  [...ops]
    .sort((p, q) => p.a - q.a)
    .forEach((o) => {
      put(cur, o.a, y0, y1);
      put(o.a, o.b, y0, o.y0); // under the opening
      put(o.a, o.b, o.y1, y1); // over it
      cur = o.b;
    });
  put(cur, a1, y0, y1);
}

scene.add(
  box(
    PLATFORM_WIDTH,
    16,
    PLATFORM_SOUTH - PLATFORM_NORTH,
    [cliffMat, cliffMat, groundMat, cliffMat, cliffMat, cliffMat],
    0,
    -8,
    (PLATFORM_NORTH + PLATFORM_SOUTH) / 2,
  ),
); // the platform: green on top (y = 0), pale stone down the sides

// -- the halls
const win = (/** @type {number} */ c) => ({
  a: c - 1.2,
  b: c + 1.2,
  y0: 1.0,
  y1: 3.7,
});
const doorway = (/** @type {number} */ c) => ({
  a: c - 1.6,
  b: c + 1.6,
  y0: 0,
  y1: 3.8,
});
export const HALL_INNER = HALL_HALF - WALL_THICKNESS / 2; // distance from a hall's centre to its inner wall faces
// a small table for the thing to rest on
function makeTable() {
  const table = new THREE.Group();
  table.add(box(0.95, 0.05, 0.95, woodMat, 0, TABLE_HEIGHT - 0.025, 0));
  const legHeight = TABLE_HEIGHT - 0.05;
  for (const x of [-0.4, 0.4])
    for (const z of [-0.4, 0.4])
      table.add(box(0.07, legHeight, 0.07, woodMat, x, legHeight / 2, z));
  return table;
}

/**
 * @param {any} l
 * @param {number} k
 * @param {{ room: any, i: number, hx: number }} where
 */
function placeLocus(l, k, { room, i, hx }) {
  // two clockwise arcs around the hall that skip the south door (angle 0 = south, 180 = north)
  const s = ((k + 0.5) / room.loci.length) * 240;
  const a = ((s <= 120 ? 40 + s : 80 + s) * Math.PI) / 180;
  const px = hx - Math.sin(a) * 5.6,
    pz = Math.cos(a) * 5.6;
  const dx = hx - px,
    dz = -pz,
    len = Math.hypot(dx, dz);
  const sx = px + (dx / len) * 2.6,
    sz = pz + (dz / len) * 2.6,
    yaw = Math.atan2(sx - px, sz - pz);
  const g = makeTable();
  g.position.set(px, 0, pz);
  const obj = makeObj(
    l.shape,
    l.color ?? PALETTE[loci.length % PALETTE.length],
  );
  obj.position.y = TABLE_HEIGHT;
  obj.rotation.y = yaw + (((k * 37 + i * 17) % 11) - 5) * 0.05; // the item faces the viewer, a little askew
  g.add(obj);
  scene.add(g);
  solid(px - 0.5, pz - 0.5, px + 0.5, pz + 0.5, 0, TABLE_HEIGHT);
  const rec = {
    ...l,
    room: room.name,
    roomIndex: i,
    k: k + 1,
    of: room.loci.length,
    px,
    pz,
    sx,
    sz,
    yaw,
    g,
    lvl: 0,
    vx: px + ((sx - px) / 2.6) * 1.9,
    vz: pz + ((sz - pz) / 2.6) * 1.9,
    vy: TABLE_HEIGHT + 1.45,
    vp: -Math.atan2(1.35, 1.9),
  };
  g.userData.locus = rec;
  rec.source = l; // the saved item, for the editor
  loci.push(rec);
}

for (let i = 0; i < HALL_COUNT; i++) {
  const hx = hallX(i),
    room = ROOMS[i];
  wall(
    "z",
    hx - HALL_HALF,
    -HALL_HALF - WALL_THICKNESS / 2,
    HALL_HALF + WALL_THICKNESS / 2,
    0,
    HALL_HEIGHT,
    WALL_THICKNESS,
    [win(-6), win(0), win(6)],
  ); // west
  wall(
    "z",
    hx + HALL_HALF,
    -HALL_HALF - WALL_THICKNESS / 2,
    HALL_HALF + WALL_THICKNESS / 2,
    0,
    HALL_HEIGHT,
    WALL_THICKNESS,
    [win(-6), win(0), win(6)],
  ); // east
  wall(
    "x",
    -HALL_HALF,
    hx - HALL_HALF + WALL_THICKNESS / 2,
    hx + HALL_HALF - WALL_THICKNESS / 2,
    0,
    HALL_HEIGHT,
    WALL_THICKNESS,
    [win(hx - 5.5), win(hx + 5.5)],
  ); // north
  wall(
    "x",
    HALL_HALF,
    hx - HALL_HALF + WALL_THICKNESS / 2,
    hx + HALL_HALF - WALL_THICKNESS / 2,
    0,
    HALL_HEIGHT,
    WALL_THICKNESS,
    [win(hx - 6.5), doorway(hx), win(hx + 6.5)],
  ); // south, with the door
  block(
    hx - HALL_HALF - WALL_THICKNESS / 2,
    -HALL_HALF - WALL_THICKNESS / 2,
    hx + HALL_HALF + WALL_THICKNESS / 2,
    HALL_HALF + WALL_THICKNESS / 2,
    HALL_HEIGHT,
    HALL_HEIGHT + 0.4,
    floorMat,
  ); // roof
  scene.add(
    box(
      2 * HALL_HALF + WALL_THICKNESS,
      0.02,
      2 * HALL_HALF + WALL_THICKNESS,
      floorMat,
      hx,
      0,
      0,
    ),
  ); // a white floor, 1 cm proud of the lawn (visual only; you still stand on y = 0)

  // sun or moon through whichever openings face it, only inside this hall
  const sm = shareCloud(/** @type {any} */ (shaftMat).clone());
  sm.uniforms.k = U_RAYK;
  sm.uniforms.col = U_RAYCOL;
  sm.uniforms.lo.value.set(hx - HALL_INNER, 0, -HALL_INNER);
  sm.uniforms.hi.value.set(hx + HALL_INNER, HALL_HEIGHT, HALL_INNER);
  for (const c of [-6, 0, 6]) {
    beam(hx - HALL_INNER, 1.0, c - 1.2, 0, 2.4, 2.7, 1, 0, sm); // west windows
    beam(hx + HALL_INNER, 1.0, c - 1.2, 0, 2.4, 2.7, -1, 0, sm); // east windows
  }
  for (const c of [hx - 5.5, hx + 5.5])
    beam(c - 1.2, 1.0, -HALL_INNER, 2.4, 0, 2.7, 0, 1, sm); // north windows
  for (const c of [hx - 6.5, hx + 6.5])
    beam(c - 1.2, 1.0, HALL_INNER, 2.4, 0, 2.7, 0, -1, sm); // south windows
  beam(hx - 1.6, 0, HALL_INNER, 3.2, 0, 3.8, 0, -1, sm); // the doorway

  if (!room) continue;
  (room.blocks || []).forEach(
    (
      /** @type {{ x: number; w: number; z: number; d: number; h: any; }} */ b,
    ) => {
      // optional extra steps and platforms, measured from the hall centre
      block(
        hx + b.x - b.w / 2,
        b.z - b.d / 2,
        hx + b.x + b.w / 2,
        b.z + b.d / 2,
        0,
        b.h,
        blockMat,
      );
    },
  );
  room.loci.forEach((/** @type {any} */ l, /** @type {any} */ k) =>
    placeLocus(l, k, { room, i, hx }),
  );
}
loci.forEach((l, i) => {
  l.i = i;
});

// -- the test course, south of the halls. Add or move anything here.
export const slab = (
  /** @type {number} */ x,
  /** @type {number} */ z,
  /** @type {number} */ w,
  /** @type {number} */ d,
  /** @type {number} */ h,
  y0 = 0,
) => block(x - w / 2, z - d / 2, x + w / 2, z + d / 2, y0, y0 + h, blockMat);
