// @ts-check
// The platform, the halls and the items in them.
import {
  BUILDINGS,
  FLOOR_HEIGHT,
  HALL_HALF,
  HALL_HEIGHT,
  HALL_SPACING,
  PLATFORM_NORTH,
  PLATFORM_SOUTH,
  PLATFORM_WIDTH,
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
  pageMat,
  woodMat,
} from "./materials.js";
import { scene } from "../core/renderer.js";
import { MODULES, ROOMS } from "../../data.js";
import { PALETTE, hex } from "../../modules.js";
import { beam, limitBeams, settleBeams, shaftMat } from "./shafts.js";
import * as THREE from "three";
import { dark, makeObj } from "./items.js";
import { byMaterial, merge } from "./merge.js";
import { shareCloud, std } from "./clouds.js";
import { signsFor } from "./signs.js";
import { decorate } from "./decor.js";

// ---- the playground ------------------------------------------------------------------
// One flat platform in the sea. Each module is a building in a row along the north edge, one floor (a plain hall
// with windows) per week, joined by stairs. South of them is a test course (jump blocks, stairs, pillars, corners,
// a low tunnel) for movement.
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
export const HALL_COUNT = BUILDINGS,
  hallX = (/** @type {number} */ i) =>
    (i - (HALL_COUNT - 1) / 2) * HALL_SPACING;
/** how many floors building b has (an empty module still gets one) */
export const storeys = (/** @type {number} */ b) =>
  Math.max(1, MODULES[b]?.weeks.length ?? 0);
export const floorY = (/** @type {number} */ w) => w * FLOOR_HEIGHT;
/** the floor (index into ROOMS) of building b, week w, or -1 */
export const floorIndex = (/** @type {number} */ b, /** @type {number} */ w) =>
  ROOMS.findIndex((f) => f.module === b && f.week === w);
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
/** blocks and stairs waiting for settle() @type {THREE.Mesh[]} */
const still = [];
/** put the blocks and stairs made so far in the scene, one mesh per material */
export function settle() {
  for (const [mat, meshes] of byMaterial(still)) scene.add(merge(meshes, mat));
  still.length = 0;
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
  still.push(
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

const platform = box(
  PLATFORM_WIDTH,
  16,
  PLATFORM_SOUTH - PLATFORM_NORTH,
  [cliffMat, cliffMat, groundMat, cliffMat, cliffMat, cliffMat],
  0,
  -8,
  (PLATFORM_NORTH + PLATFORM_SOUTH) / 2,
); // the platform: green on top (y = 0), pale stone down the sides
platform.renderOrder = 2; // after the lawn, which hides most of it
scene.add(platform);

// -- the halls
const win = (/** @type {number} */ c, base = 0) => ({
  a: c - 1.2,
  b: c + 1.2,
  y0: base + 1.0,
  y1: base + 3.7,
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

// Items stand in islands: small rings of up to five tables, each ring facing
// its own middle, where you stand to read them. The islands go round the floor
// clockwise from the south door, clear of the door's path and of the stairs
// along the east wall.
const ISLAND_SIZE = 5,
  ISLAND_RADIUS = 1.65, // middle of the island to a table's centre
  READ_AT = 1.2; // where you stand: this far from the table, towards the middle
/** island middles in route order, relative to the floor's centre */
const ISLANDS = [
  [-5.2, 5.3],
  [-5.8, 0],
  [-5.2, -5.4],
  [3.4, -5.4],
  [3.4, 0],
  [3.4, 5.3],
];
/** the middle of ring g of `groups` */
const ringAt = (/** @type {number} */ g, /** @type {number} */ groups) =>
  ISLANDS[Math.round((g * (ISLANDS.length - 1)) / Math.max(1, groups - 1))];
/** the middles of the rings that n items stand in */
const ringsFor = (/** @type {number} */ n) => {
  const groups = Math.ceil(n / ISLAND_SIZE);
  return Array.from({ length: groups }, (_, g) => ringAt(g, groups));
};
/**
 * Item k of n: its table's spot and the middle of its island, relative to the
 * floor's centre.
 * @returns {[number, number, number, number]}
 */
function spot(/** @type {number} */ k, /** @type {number} */ n) {
  const groups = Math.ceil(n / ISLAND_SIZE),
    g = Math.floor((k * groups) / n), // balanced groups, in order
    first = Math.ceil((g * n) / groups),
    size = Math.ceil(((g + 1) * n) / groups) - first;
  const [cx, cz] = ringAt(g, groups);
  const turn = Math.atan2(cx, cz) + Math.PI, // the first table faces back along the route
    a = turn - ((k - first + 0.5) / size) * Math.PI * 2;
  return [
    cx + Math.sin(a) * ISLAND_RADIUS,
    cz + Math.cos(a) * ISLAND_RADIUS,
    cx,
    cz,
  ];
}

// each floor's items are drawn only while you are on that floor or next to it
/** @type {Map<number, THREE.Group>} */
const floorItems = new Map();
function itemsOn(/** @type {number} */ base) {
  let group = floorItems.get(base);
  if (!group) {
    group = new THREE.Group();
    floorItems.set(base, group);
    scene.add(group);
  }
  return group;
}
// every item's own colour, on one material
const coverMat = std(0xffffff, 0.45);
coverMat.vertexColors = true;
/**
 * Draw each floor's tables and items as three meshes: white, dark and
 * coloured. What stays of an item is two unseen boxes to aim at, one round its
 * table and one round the object, so a click beside the object passes by. The
 * boxes stay out of the scene, which would place all of them again every frame.
 */
function mergeItems() {
  for (const group of floorItems.values()) {
    /** @type {Record<"white" | "black" | "covers", THREE.Mesh[]>} */
    const { white, black, covers } = { white: [], black: [], covers: [] };
    group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const m = o.material;
      (m === woodMat || m === pageMat
        ? white
        : m === dark
          ? black
          : covers
      ).push(o);
    });
    const taps = group.children.map((g) => {
      const turn = g.rotation.y,
        at = g.position.clone();
      g.rotation.y = 0; // measured square to the table, so the boxes fit it
      g.position.set(0, 0, 0);
      const object = g.children[g.children.length - 1];
      const table = new THREE.Box3();
      for (const o of g.children) if (o !== object) table.expandByObject(o);
      const boxes = [table, new THREE.Box3().setFromObject(object)].map((b) => {
        const size = b.getSize(new THREE.Vector3());
        const tap = box(size.x, size.y, size.z, woodMat);
        b.getCenter(tap.position);
        tap.visible = false;
        return tap;
      });
      g.rotation.y = turn;
      g.position.copy(at);
      return boxes;
    });
    const drawn = [merge(white, woodMat), merge(covers, coverMat, true)];
    if (black.length) drawn.push(merge(black, dark));
    const items = [...group.children];
    group.clear();
    items.forEach((g, i) => {
      g.clear();
      g.add(...taps[i]);
      g.updateMatrixWorld(true);
      taps[i][1].getWorldPosition(g.userData.locus.middle);
    });
    group.add(...drawn);
  }
}
/**
 * show the items of the floors near height y, and indoors only their beams
 * @param {number} y
 * @param {boolean} indoors
 */
export function showFloors(y, indoors) {
  const near = FLOOR_HEIGHT * 1.5;
  if (indoors) limitBeams(y - near, y + near);
  else limitBeams(-Infinity, Infinity);
  for (const [base, group] of floorItems)
    group.visible = Math.abs(base - y) < FLOOR_HEIGHT * 1.5;
}

/**
 * @param {any} l
 * @param {number} k
 * @param {{ room: any, i: number, hx: number, base: number }} where
 */
function placeLocus(l, k, { room, i, hx, base }) {
  const [ox, oz, cx, cz] = spot(k, room.loci.length);
  const px = hx + ox,
    pz = oz;
  const dx = hx + cx - px,
    dz = cz - pz,
    len = Math.hypot(dx, dz);
  const sx = px + (dx / len) * READ_AT,
    sz = pz + (dz / len) * READ_AT,
    yaw = Math.atan2(sx - px, sz - pz);
  const g = makeTable();
  g.position.set(px, base, pz);
  g.rotation.y = yaw + (((k * 53 + i * 29) % 9) - 4) * 0.04; // tables a little askew
  const color = hex(l.color ?? PALETTE[loci.length % PALETTE.length]);
  const obj = makeObj(l.shape, color);
  obj.position.y = TABLE_HEIGHT;
  obj.rotation.y = (((k * 37 + i * 17) % 11) - 5) * 0.05; // the item faces the reader (the table already does), a little askew
  g.add(obj);
  const tall = new THREE.Box3()
      .setFromObject(obj)
      .getSize(new THREE.Vector3()).y,
    eye = Math.max(1.15, tall + 0.55);
  itemsOn(base).add(g);
  solid(px - 0.5, pz - 0.5, px + 0.5, pz + 0.5, base, base + TABLE_HEIGHT);
  const rec = {
    ...l,
    color,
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
    lvl: base,
    vx: sx,
    vz: sz,
    // eye above the table, higher for a tall object, looking at its middle
    vy: base + TABLE_HEIGHT + eye,
    vp: -Math.atan2(eye - tall / 2, READ_AT),
    middle: new THREE.Vector3(), // of the object; mergeItems measures it
  };
  g.userData.locus = rec;
  rec.source = l; // the saved item, for the editor
  loci.push(rec);
}

// a straight flight of stairs as ONE mesh (a stepped profile pulled along x), so no seams leak light; the
// per-step boxes are only for collision. tops[k] is step k's height above y0; step k runs from
// zStart + dir*k*run to zStart + dir*(k+1)*run: dir is -1 to climb north, 1 to climb south
/**
 * @param {number} x0
 * @param {number} x1
 * @param {number} zStart
 * @param {number[]} tops
 * @param {number} run
 */
export function flight(x0, x1, zStart, tops, run, y0 = 0, dir = -1) {
  const u0 = dir * zStart,
    shape = new THREE.Shape(); // profile in (u = dir * z, height); it sinks 5 cm below the floor so nothing is coplanar with it
  shape.moveTo(u0, -0.05);
  tops.forEach((t, k) => {
    shape.lineTo(u0 + k * run, t);
    shape.lineTo(u0 + (k + 1) * run, t);
  });
  shape.lineTo(u0 + tops.length * run, -0.05);
  const m = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: x1 - x0, bevelEnabled: false }),
    blockMat,
  );
  m.rotation.y = (-dir * Math.PI) / 2;
  m.position.set(dir < 0 ? x0 : x1, y0, 0);
  still.push(m);
  tops.forEach((t, k) => {
    const [a, b] = [zStart + dir * k * run, zStart + dir * (k + 1) * run];
    solid(x0, Math.min(a, b), x1, Math.max(a, b), y0, y0 + t);
  });
}

// ---- the buildings: one per module, one floor per week ----------------------------------
// The stairs stand back to back along the east wall: from even floors they climb north against the wall, from odd
// ones south beside that. Each flight comes up through a hole in the floor above, and the next one starts right
// there, behind you. 18 steps of 0.3 m.
const STEPS = 18,
  RUN = 0.4,
  STAIR_START = (STEPS * RUN) / 2, // how far from the middle a flight starts and ends
  STAIR_WIDTH = 1.5,
  SPINE = 0.1; // the rail between the two flights
/** the stairs from floor w up: x range relative to the building's centre, and which way they climb */
function stairBand(/** @type {number} */ w) {
  const wall = HALL_INNER - 0.05,
    x1 = w % 2 === 0 ? wall : wall - STAIR_WIDTH - SPINE;
  return { x0: x1 - STAIR_WIDTH, x1, dir: w % 2 === 0 ? -1 : 1 };
}

/**
 * The four walls of a floor; only the ground floor has a door.
 * @param {number} hx
 * @param {number} base
 */
function floorWalls(hx, base) {
  const [y0, y1, t] = [base, base + HALL_HEIGHT, WALL_THICKNESS];
  const along = [-HALL_HALF - t / 2, HALL_HALF + t / 2];
  const across = [hx - HALL_HALF + t / 2, hx + HALL_HALF - t / 2];
  const sides = [win(-6, base), win(0, base), win(6, base)];
  wall("z", hx - HALL_HALF, along[0], along[1], y0, y1, t, sides); // west
  wall("z", hx + HALL_HALF, along[0], along[1], y0, y1, t, sides); // east
  const north = [win(hx - 5.5, base), win(hx + 5.5, base)];
  wall("x", -HALL_HALF, across[0], across[1], y0, y1, t, north);
  const middle = base === 0 ? doorway(hx) : win(hx, base);
  const south = [win(hx - 6.5, base), middle, win(hx + 6.5, base)];
  wall("x", HALL_HALF, across[0], across[1], y0, y1, t, south);
}

/**
 * Sun or moon through whichever openings face it, only inside this floor.
 * @param {number} hx
 * @param {number} base
 */
function floorBeams(hx, base) {
  const sm = shareCloud(shaftMat.clone());
  sm.uniforms.k = U_RAYK;
  sm.uniforms.col = U_RAYCOL;
  sm.uniforms.lo.value.set(hx - HALL_INNER, base, -HALL_INNER);
  sm.uniforms.hi.value.set(hx + HALL_INNER, base + HALL_HEIGHT, HALL_INNER);
  const y = base + 1.0;
  for (const c of [-6, 0, 6]) {
    beam(hx - HALL_INNER, y, c - 1.2, 0, 2.4, 2.7, 1, 0, sm); // west windows
    beam(hx + HALL_INNER, y, c - 1.2, 0, 2.4, 2.7, -1, 0, sm); // east windows
  }
  for (const c of [hx - 5.5, hx + 5.5])
    beam(c - 1.2, y, -HALL_INNER, 2.4, 0, 2.7, 0, 1, sm); // north windows
  for (const c of [hx - 6.5, hx + 6.5])
    beam(c - 1.2, y, HALL_INNER, 2.4, 0, 2.7, 0, -1, sm); // south windows
  if (base === 0) beam(hx - 1.6, 0, HALL_INNER, 3.2, 0, 3.8, 0, -1, sm);
  else beam(hx - 1.2, y, HALL_INNER, 2.4, 0, 2.7, 0, -1, sm); // the middle south window
}

/**
 * The ceiling of floor w: the next floor, or on the top floor the roof, with
 * a hole for the stairs from w and a rail round the hole; the roof also has
 * railings round its edge.
 * @param {number} hx
 * @param {number} w
 * @param {boolean} top
 */
function ceiling(hx, w, top) {
  const t = WALL_THICKNESS;
  const [x0, x1, z0, z1] = [
    hx - HALL_HALF - t / 2,
    hx + HALL_HALF + t / 2,
    -HALL_HALF - t / 2,
    HALL_HALF + t / 2,
  ];
  const y0 = floorY(w) + HALL_HEIGHT,
    y1 = floorY(w + 1);
  const band = stairBand(w);
  const [h0, h1] = [hx + band.x0, hx + band.x1];
  // a little longer at the foot of the stairs, for headroom
  const [hz0, hz1] =
    band.dir < 0
      ? [-STAIR_START - 0.05, STAIR_START + 0.3]
      : [-STAIR_START - 0.3, STAIR_START + 0.05];
  block(x0, z0, x1, hz0, y0, y1, floorMat); // north of the hole
  block(x0, hz1, x1, z1, y0, y1, floorMat); // south of it
  block(x0, hz0, h0, hz1, y0, y1, floorMat); // beside it
  block(h1, hz0, x1, hz1, y0, y1, floorMat);
  // rails along the hole, clear of the top step, and across its far end
  const [r0, r1] = band.dir < 0 ? [hz0 + 0.6, hz1] : [hz0, hz1 - 0.6];
  block(h0 - SPINE, r0, h0, r1, y1, y1 + 1, blockMat);
  if (band.dir > 0) block(h1, r0, h1 + SPINE, r1, y1, y1 + 1, blockMat);
  const end = band.dir < 0 ? hz1 - 0.1 : hz0;
  block(h0, end, h1, end + 0.1, y1, y1 + 1, blockMat);
  if (top) roofRails(x0, z0, x1, z1, y1);
}

/** railings round the edge of the roof */
function roofRails(
  /** @type {number} */ x0,
  /** @type {number} */ z0,
  /** @type {number} */ x1,
  /** @type {number} */ z1,
  /** @type {number} */ y,
) {
  const t = 0.1;
  block(x0, z0, x1, z0 + t, y, y + 1, blockMat);
  block(x0, z1 - t, x1, z1, y, y + 1, blockMat);
  block(x0, z0, x0 + t, z1, y, y + 1, blockMat);
  block(x1 - t, z0, x1, z1, y, y + 1, blockMat);
}

/**
 * A floor's extra blocks and its items.
 * @param {number} b
 * @param {number} w
 * @param {number} hx
 */
function furnish(b, w, hx) {
  const i = floorIndex(b, w),
    room = ROOMS[i],
    base = floorY(w);
  if (!room) return;
  for (const k of room.blocks ?? []) {
    // optional extra steps and platforms, measured from the floor's centre
    const [bx, bz] = [hx + k.x, k.z];
    block(
      bx - k.w / 2,
      bz - k.d / 2,
      bx + k.w / 2,
      bz + k.d / 2,
      base,
      base + k.h,
      blockMat,
    );
  }
  room.loci.forEach((l, k) => placeLocus(l, k, { room, i, hx, base }));
}

for (let b = 0; b < HALL_COUNT; b++) {
  const hx = hallX(b),
    n = storeys(b);
  for (let w = 0; w < n; w++) {
    floorWalls(hx, floorY(w));
    floorBeams(hx, floorY(w));
    ceiling(hx, w, w === n - 1);
    {
      // stairs up to the next floor, or from the top floor onto the roof
      const band = stairBand(w);
      const tops = Array.from(
        { length: STEPS },
        (_, k) => ((k + 1) * FLOOR_HEIGHT) / STEPS,
      );
      const start = -band.dir * STAIR_START;
      flight(hx + band.x0, hx + band.x1, start, tops, RUN, floorY(w), band.dir);
    }
    furnish(b, w, hx);
  }
  settle(); // one building at a time, so those out of view are skipped
  const span = 2 * HALL_HALF + WALL_THICKNESS;
  scene.add(box(span, 0.02, span, floorMat, hx, 0, 0)); // a white ground floor, 1 cm proud of the lawn (visual only)
}
settleBeams();
loci.forEach((l, i) => {
  l.i = i;
});
mergeItems();

// -- the boards: the module over each door, and its weeks on the north walls
MODULES.forEach((module, b) => {
  const sign = signsFor(module),
    hx = hallX(b);
  scene.add(sign(0, 12, hx, 5.0, HALL_HALF + WALL_THICKNESS / 2));
  // drawn with the floor's items, so only on the floors next to you
  module.weeks.forEach((week, w) => {
    const base = floorY(w),
      group = itemsOn(base);
    group.add(sign(w + 1, 7.6, hx, base + 3, -HALL_INNER));
    const rings = ringsFor(week.loci.length),
      east = stairBand(1).x0 - SPINE;
    decorate(
      group,
      {
        hue: module.hue,
        b,
        w,
        hx,
        base,
        height: HALL_HEIGHT,
        rings,
        half: HALL_INNER,
        east,
      },
      solid,
    );
  });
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
