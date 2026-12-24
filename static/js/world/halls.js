// @ts-check
// The platform, the halls and the items in them.
import {
  BUILDINGS,
  FLOOR_HEIGHT,
  HALL_HALF,
  HALL_HEIGHT,
  OCEAN_Y,
  TABLE_HEIGHT,
  U_RAYCOL,
  U_RAYK,
  WALL_THICKNESS,
} from "../core/config.js";
import {
  bakedMat,
  blockMat,
  box,
  floorMat,
  paint,
  stoneMat,
  timberMat,
  wallMat,
  woodMat,
} from "./materials.js";
import { later } from "../core/later.js";
import { scene } from "../core/renderer.js";
import { MODULES, ROOMS } from "../../data.js";
import { PALETTE, hex } from "../../modules.js";
import { beam, limitBeams, settleBeams, shaftMat } from "./shafts.js";
import * as THREE from "three";
import { cone, turned } from "./solids.js";
import { makeObj } from "./items.js";
import { bake, merge } from "./merge.js";
import { shareCloud } from "./clouds.js";
import { dressUp, doorLamps } from "./castle.js";
import { GROUND_LAMPS } from "./grounds.js";
import { buildingLight } from "./lamps.js";
import { openings, windowParts } from "./windows.js";
import { groundHeight } from "./island.js";
import { SITES } from "./sites.js";
import { signsFor } from "./signs.js";
import { decorate, dice, lampsOn, paintsFor } from "./decor.js";

// ---- the playground ------------------------------------------------------------------
// An island in the sea (island.js), level in the middle. Each module is a building (sites.js), one floor (a plain hall
// with windows) per week, joined by stairs. Round them are the grounds (garden.js). A building is made as if
// it stood at z = 0 on ground at y = 0, and then moved to its site.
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
/** how many floors building b has (an empty module still gets one) */
export const storeys = (/** @type {number} */ b) =>
  Math.max(1, MODULES[b]?.weeks.length ?? 0);
export const floorY = (/** @type {number} */ w) => w * FLOOR_HEIGHT;
/** the floor (index into ROOMS) of building b, week w, or -1 */
export const floorIndex = (/** @type {number} */ b, /** @type {number} */ w) =>
  ROOMS.findIndex((f) => f.module === b && f.week === w);
export const baseAt = (/** @type {number} */ x, /** @type {number} */ z) => {
  const y = groundHeight(x, z);
  return y > OCEAN_Y - 1.3 ? y : -Infinity; // as far out as you can wade
};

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
/** put the blocks and stairs made so far in the scene as one mesh, and any flames as another
 * @param {import("./lamps.js").LampLight} light */
function settle(light) {
  scene.add(...bake(still, light));
  still.length = 0;
}
const pieces = (/** @type {number} */ metres) =>
  Math.min(16, Math.max(1, Math.ceil(metres / 1.4)));
/**
 * @param {number} x0
 * @param {number} z0
 * @param {number} x1
 * @param {number} z1
 * @param {number} y0
 * @param {number} y1
 */
function block(x0, z0, x1, z1, y0, y1, mat = wallMat) {
  const [w, h, d] = [x1 - x0, y1 - y0, z1 - z0];
  // cut into pieces, so that lamplight can fall off along a wall
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d, pieces(w), pieces(h), pieces(d)),
    mat,
  );
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  still.push(m);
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
function wall(axis, f, a0, a1, y0, y1, t, ops = [], mat = wallMat) {
  const put = (
    /** @type {number} */ s0,
    /** @type {number} */ s1,
    /** @type {number} */ ya,
    /** @type {number} */ yb,
  ) => {
    if (s1 - s0 < 0.01 || yb - ya < 0.01) return;
    s0 -= 0.01;
    s1 += 0.01; // pieces overlap a hair, so no light or shadow gets through the seams
    if (axis === "x") block(s0, f - t / 2, s1, f + t / 2, ya, yb, mat);
    else block(f - t / 2, s0, f + t / 2, s1, ya, yb, mat);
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

// -- the halls
export const HALL_INNER = HALL_HALF - WALL_THICKNESS / 2; // distance from a hall's centre to its inner wall faces
// a small table for the thing to rest on
function makeTable() {
  const table = new THREE.Group(),
    tall = TABLE_HEIGHT - 0.05;
  table.add(box(0.95, 0.05, 0.95, woodMat, 0, TABLE_HEIGHT - 0.025, 0));
  for (const s of [-1, 1]) {
    table.add(
      box(0.76, 0.1, 0.03, timberMat, 0, tall - 0.05, s * 0.39),
      box(0.03, 0.1, 0.76, timberMat, s * 0.39, tall - 0.05, 0),
    );
    for (const z of [-0.39, 0.39])
      table.add(turned(0.05, tall, woodMat, s * 0.39, 0, z, 6));
  }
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
/** @type {{ base: number, group: THREE.Group }[]} */
const floorItems = [];
/** those of the building being made @type {Map<number, THREE.Group>} */
const ownItems = new Map();
function itemsOn(/** @type {number} */ base) {
  let group = ownItems.get(base);
  if (!group) {
    group = new THREE.Group();
    ownItems.set(base, group);
    scene.add(group);
  }
  return group;
}
/**
 * Draw each floor's tables and items as one mesh. What stays of an item is two
 * unseen boxes to aim at, one round its table and one round the object, so a
 * click beside the object passes by. The boxes stay out of the scene, which
 * would place all of them again every frame.
 * @param {import("./lamps.js").LampLight} light
 */
function mergeItems(light) {
  for (const group of ownItems.values()) {
    const mine = group.children.filter((g) => g.userData.locus);
    if (!mine.length) continue;
    /** @type {THREE.Mesh[]} */
    const parts = [];
    for (const g of mine)
      g.traverse((o) => {
        if (o instanceof THREE.Mesh) parts.push(o);
      });
    const taps = mine.map((g) => {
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
    const drawn = merge(parts, bakedMat, light);
    group.remove(...mine);
    mine.forEach((g, i) => {
      g.clear();
      g.add(...taps[i]);
    });
    group.add(drawn);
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
  for (const { base, group } of floorItems)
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
function flight(x0, x1, zStart, tops, run, y0 = 0, dir = -1) {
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
  panelStairs(x0, x1, zStart, tops, run, y0, dir);
  tops.forEach((t, k) => {
    const [a, b] = [zStart + dir * k * run, zStart + dir * (k + 1) * run];
    // a board on each step, its nose over the one below
    const mid = (a + b) / 2 - dir * 0.03;
    still.push(
      box(
        x1 - x0 + 0.04,
        0.05,
        run + 0.06,
        woodMat,
        (x0 + x1) / 2,
        y0 + t - 0.015,
        mid,
      ),
    );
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

/** a sloping board, a skirting and posts on the sides of a flight @type {(x0: number, x1: number, zStart: number, tops: number[], run: number, y0: number, dir: number) => void} */
function panelStairs(x0, x1, zStart, tops, run, y0, dir) {
  const long = tops.length * run,
    high = tops[tops.length - 1],
    slope = Math.atan2(high, long);
  for (const x of [x0, x1]) {
    const board = box(0.05, 0.24, Math.hypot(long, high) - 0.5, timberMat);
    board.position.set(x, y0 + high / 2 - 0.22, zStart + (dir * long) / 2);
    board.rotation.x = -dir * slope;
    still.push(board);
    still.push(
      box(0.05, 0.16, long, timberMat, x, y0 + 0.09, zStart + (dir * long) / 2),
    );
    for (let d = 1.4; d < long; d += 1.1) {
      const tall = (d / long) * high - 0.3;
      still.push(
        box(0.05, tall, 0.12, timberMat, x, y0 + tall / 2, zStart + dir * d),
      );
    }
  }
}

/** each side of a floor: the wall it is in, which way is out, and how to turn its windows */
const SIDES = /** @type {const} */ ([
  ["south", 0, 1],
  ["north", 0, -1],
  ["east", 1, 0],
  ["west", -1, 0],
]);
/**
 * The four walls of a floor with their windows; only the ground floor has a
 * door. Sun or moon shines in through whichever openings face it, only inside
 * this floor.
 * @param {number} b
 * @param {number} w
 * @param {{ main: THREE.Material, cloth: THREE.Material }} paints
 */
function floorWalls(b, w, paints) {
  const site = SITES[b],
    hx = site.x,
    base = floorY(w),
    t = WALL_THICKNESS;
  const sm = shareCloud(shaftMat.clone());
  sm.uniforms.k = U_RAYK;
  sm.uniforms.col = U_RAYCOL;
  sm.uniforms.lo.value.set(hx - HALL_INNER, site.y + base, site.z - HALL_INNER);
  sm.uniforms.hi.value.set(
    hx + HALL_INNER,
    site.y + base + HALL_HEIGHT,
    site.z + HALL_INNER,
  );
  for (const [side, nx, nz] of SIDES) {
    const list = openings(side, b, w),
      along = nx ? 0 : hx; // where the wall's middle is, along itself
    const holes = list.map((o) => ({
      a: along + o.c - o.w / 2,
      b: along + o.c + o.w / 2,
      y0: base + o.y,
      y1: base + o.y + o.h,
    }));
    // the side walls run past the ends of the others
    const end = HALL_HALF + (nx ? t / 2 : -t / 2),
      at = (nx ? hx : 0) + (nx || nz) * HALL_HALF,
      mat = w === 0 ? stoneMat : wallMat;
    const [y0, y1] = [base, base + HALL_HEIGHT];
    wall(nx ? "z" : "x", at, along - end, along + end, y0, y1, t, holes, mat);
    const inner = (nx ? hx : 0) + (nx || nz) * HALL_INNER;
    list.forEach((o, i) => {
      const a = holes[i].a,
        y = base + o.y;
      if (nx) beam(inner, site.y + y, site.z + a, 0, o.w, o.h, -nx, 0, sm);
      else beam(a, site.y + y, site.z + inner, o.w, 0, o.h, 0, -nz, sm);
      const g = new THREE.Group();
      g.add(...windowParts(o, paints, (w + i) % 2 === 0));
      g.position.set(nx ? at : along + o.c, y, nx ? o.c : at);
      g.rotation.y = Math.atan2(nx, nz);
      g.updateMatrixWorld(true);
      still.push(.../** @type {THREE.Mesh[]} */ (g.children));
    });
  }
}

/**
 * The ceiling of floor w: the next floor, or on the top floor the roof, with
 * a hole for the stairs from w and a rail round the hole.
 * @param {number} hx
 * @param {number} w
 */
function ceiling(hx, w) {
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
  railing(h0 - SPINE, r0, h0, r1, y1);
  if (band.dir > 0) railing(h1, r0, h1 + SPINE, r1, y1);
  const end = band.dir < 0 ? hz1 - 0.1 : hz0;
  railing(h0, end, h1, end + 0.1, y1);
}

/** a handrail on turned posts, a metre high @type {(x0: number, z0: number, x1: number, z1: number, y: number) => void} */
function railing(x0, z0, x1, z1, y) {
  solid(x0, z0, x1, z1, y, y + 1);
  const [w, d] = [x1 - x0, z1 - z0],
    [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  still.push(
    box(w + 0.05, 0.08, d + 0.05, woodMat, cx, y + 0.96, cz),
    box(w, 0.07, d, timberMat, cx, y + 0.1, cz),
  );
  const long = Math.max(w, d),
    n = Math.round(long / 0.24);
  for (let i = 0; i <= n; i++) {
    const t = (i / n - 0.5) * (long - 0.1),
      [x, z] = w > d ? [cx + t, cz] : [cx, cz + t];
    if (i && i < n)
      still.push(turned(0.035, 0.82, timberMat, x, y + 0.12, z, 6));
    else
      still.push(
        box(0.13, 1.06, 0.13, timberMat, x, y + 0.53, z),
        cone(0.09, 0.14, woodMat, x, y + 1.13, z, 4),
      );
  }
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

/** stairs up to the next floor, or from the top floor onto the roof */
function stairs(/** @type {number} */ hx, /** @type {number} */ w) {
  const { x0, x1, dir } = stairBand(w);
  const tops = Array.from(
    { length: STEPS },
    (_, k) => ((k + 1) * FLOOR_HEIGHT) / STEPS,
  );
  flight(hx + x0, hx + x1, -dir * STAIR_START, tops, RUN, floorY(w), dir);
}

/** a whole building: walls, floors, what is in them, and the outside */
function build(/** @type {number} */ b) {
  const site = SITES[b],
    hx = site.x,
    first = [solids.length, loci.length, scene.children.length],
    n = storeys(b),
    module = MODULES[b],
    hue = module?.hue ?? 0,
    { main, pale } = paintsFor(hue),
    tile = new THREE.Color(main.color).lerp(new THREE.Color(0xc9a27a), 0.12);
  /** @type {import("./decor.js").Floor[]} */
  const floors = Array.from({ length: n }, (_, w) => ({
    ...{ hue, b, w, hx, base: floorY(w), height: HALL_HEIGHT },
    rings: ringsFor(module?.weeks[w]?.loci.length ?? 0),
    half: HALL_INNER,
    east: stairBand(1).x0 - SPINE,
  }));
  const roofLamp = { x: hx - 1.8, y: floorY(n) + 2.8, z: 0, power: 3 };
  const lamps = [...floors.map(lampsOn), [roofLamp]];
  const light = buildingLight(hx, HALL_INNER, lamps, [
    ...doorLamps(hx),
    ...GROUND_LAMPS.map((l) => ({ ...l, y: l.y - site.y, z: l.z - site.z })),
  ]);
  for (let w = 0; w < n; w++) {
    floorWalls(b, w, { main, cloth: pale });
    ceiling(hx, w);
    stairs(hx, w);
    furnish(b, w, hx);
  }
  const span = 2 * HALL_HALF + WALL_THICKNESS;
  still.push(box(span, 0.02, span, floorMat, hx, 0, 0)); // the ground floor, 1 cm proud of the lawn (visual only)
  dressUp({
    ...{ b, hx, floors: n, tile: paint(tile, "wood"), roll: dice(b + 7) },
    put: (...parts) => still.push(...parts),
    solid: (o) => solid(o.x0, o.z0, o.x1, o.z1, o.y0, o.y1),
    pillar: (cx, cz, r, y0, y1) => {
      const [x0, x1, z0, z1] = [cx - r, cx + r, cz - r, cz + r];
      solids.push({ x0, x1, z0, z1, y0, y1, on: true, cx, cz, r });
    },
  });
  settle(light); // one building at a time, so those out of view are skipped
  mergeItems(light);
  if (module) hangSigns(module, floors, light);
  move(site, first);
}

/** @type {(module: typeof MODULES[number], floors: import("./decor.js").Floor[], light: import("./lamps.js").LampLight) => void} */
function hangSigns(module, floors, light) {
  const site = SITES[floors[0].b],
    { hx } = floors[0];
  // the boards: the module over the door, and each week on its north wall,
  // drawn with the floor's items, so only on the floors next to you
  const sign = signsFor(module);
  scene.add(sign(0, 12, hx, 5.0, HALL_HALF + WALL_THICKNESS / 2 + 0.1));
  for (const floor of floors) {
    const group = itemsOn(floor.base);
    group.add(sign(floor.w + 1, 7.6, hx, floor.base + 3, -HALL_INNER));
    // furnished after the first frame, and then moved to where the building is
    later(() => {
      const first = solids.length;
      const made = decorate(floor, solid, light);
      group.add(...made);
      shift(solids.slice(first), site);
    });
  }
}
/** @param {Solid[]} some @param {{ y: number, z: number }} by */
function shift(some, { y, z }) {
  for (const o of some) {
    o.y0 += y;
    o.y1 += y;
    o.z0 += z;
    o.z1 += z;
    if (o.cz !== undefined) o.cz += z;
  }
}
/** move what was made for a building to its site
 * @param {{ y: number, z: number }} site
 * @param {number[]} first where its solids, items and meshes start */
function move({ y, z }, [solid0, locus0, mesh0]) {
  shift(solids.slice(solid0), { y, z });
  for (const o of scene.children.slice(mesh0)) {
    o.position.y += y;
    o.position.z += z;
    o.updateMatrixWorld(true);
  }
  for (const l of loci.slice(locus0)) {
    for (const k of ["pz", "sz", "vz"]) l[k] += z;
    for (const k of ["lvl", "vy"]) l[k] += y;
    l.g.position.y += y;
    l.g.position.z += z;
    l.g.updateMatrixWorld(true);
    l.g.children[1].getWorldPosition(l.middle);
  }
  for (const [base, group] of ownItems)
    floorItems.push({ base: base + y, group });
  ownItems.clear();
}
for (let b = 0; b < BUILDINGS; b++) build(b);
settleBeams();
loci.forEach((l, i) => {
  l.i = i;
});
