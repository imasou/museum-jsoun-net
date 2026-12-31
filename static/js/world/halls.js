// @ts-check
// The castles, one for each module, and the items in them. A castle is a hall
// of stairs with three wings; each week has a room of its own in one of them,
// three weeks to a storey. Each part is made as if it stood upright at (0, 0),
// and is then turned and put on top of its planet.
import {
  BUILDINGS,
  FLOOR_HEIGHT,
  HALL_HALF,
  HALL_HEIGHT,
  TABLE_HEIGHT,
  WALL_THICKNESS,
} from "../core/config.js";
import {
  bakedMat,
  blockMat,
  box,
  floorMat,
  stoneMat,
  timberMat,
  wallMat,
  woodMat,
} from "./materials.js";
import { later } from "../core/later.js";
import { planetOf } from "../core/planets.js";
import { MODULES, ROOMS } from "../../data.js";
import { PALETTE, hex } from "../../modules.js";
import * as THREE from "three";
import { cone, turned } from "./solids.js";
import { makeObj } from "./items.js";
import { bake, merge } from "./merge.js";
import { banner, dressHub, dressWing, gateLamps } from "./castle.js";
import { boxSolid, castles, covered, roundSolid } from "./bumps.js";
import { buildingLight } from "./lamps.js";
import { openings, windowParts } from "./windows.js";
import { signsFor } from "./signs.js";
import {
  HUB_SCONCES,
  decorate,
  besideCarpet,
  decorateHub,
  dice,
  lampsOn,
  paintsFor,
  planked,
} from "./decor.js";
import { lifts } from "./lifts.js";
import { worlds } from "./place.js";
import { roofTile } from "./roof.js";
import { LIGHTS, STANDS, buildCistern, waterWheel } from "./cistern.js";
import { isCistern, standsOf } from "./plans.js";

/** @typedef {import("./bumps.js").Solid} Solid */
/**
 * every item, in the order of the rooms
 * @type {any[]}
 */
export const loci = [];
/** the items of each room as they are made @type {any[][]} */
const found = ROOMS.map(() => []);
/** where each room is, in the order of ROOMS, its door, what is drawn with its
 * items and the lamplight there
 * @type {{ x0: number, x1: number, z0: number, z1: number, y: number, door: { x: number, y: number, z: number, yaw: number }, group: THREE.Group, light: import("./lamps.js").LampLight, uneven: boolean }[]} */
export const rooms = [];
/** the floor (index into ROOMS) of building b, week w, or -1 */
export const floorIndex = (/** @type {number} */ b, /** @type {number} */ w) =>
  ROOMS.findIndex((f) => f.module === b && f.week === w);

/** the solids, blocks and stairs of the part being made @type {Solid[]} */
let mine = [];
/** @type {THREE.Mesh[]} */
const still = [];
/** @type {THREE.Object3D[]} */
let made = [];
/**
 * @param {number} x0
 * @param {number} z0
 * @param {number} x1
 * @param {number} z1
 * @param {number} y0
 * @param {number} y1
 */
function solid(x0, z0, x1, z1, y0, y1) {
  const o = boxSolid(x0, z0, x1, z1, y0, y1);
  mine.push(o);
  return o;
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
  if (w < 0.01 || d < 0.01) return;
  // cut into pieces, so that lamplight can fall off along a wall
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d, pieces(w), pieces(h), pieces(d)),
    mat,
  );
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  still.push(m);
  solid(x0, z0, x1, z1, y0, y1);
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
// clockwise from the door, clear of the way in.
const ISLAND_SIZE = 5,
  ISLAND_RADIUS = 1.65, // middle of the island to a table's centre
  READ_AT = 1.2; // where you stand: this far from the table, towards the middle
/** island middles in route order, relative to the floor's centre */
const ISLANDS = [
  [-5.2, 5.3],
  [-5.8, 0],
  [-5.2, -5.4],
  [5.2, -5.4],
  [5.8, 0],
  [5.2, 5.3],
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

/** the items on each floor of the part being made @type {Map<number, THREE.Group>} */
const ownItems = new Map();
function itemsOn(/** @type {number} */ base) {
  let group = ownItems.get(base);
  if (!group) {
    group = new THREE.Group();
    ownItems.set(base, group);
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
        tap.userData.moves = true; // never drawn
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
// Each floor's items and furniture are drawn only while you are on that floor
// or next to it.
/** @type {{ b: number, base: number, group: THREE.Group }[]} */
const floorItems = [];
/** show what is on the floors near height y of castle b (-1: of none) */
export function showFloors(/** @type {number} */ y, /** @type {number} */ b) {
  for (const o of floorItems)
    o.group.visible = o.b === b && Math.abs(o.base - y) < FLOOR_HEIGHT * 1.5;
}

/**
 * @param {any} l
 * @param {number} k
 * @param {{ room: any, i: number, base: number, stand?: import("./cistern.js").Stand }} where
 */
function placeLocus(l, k, { room, i, base, stand }) {
  const [px, pz, cx, cz] = stand
    ? [stand.x, stand.z, ...stand.to]
    : spot(k, room.loci.length);
  const dx = cx - px,
    dz = cz - pz,
    len = Math.hypot(dx, dz);
  const sx = px + (dx / len) * READ_AT,
    sz = pz + (dz / len) * READ_AT,
    yaw = Math.atan2(sx - px, sz - pz),
    lvl = base + (stand?.up ?? 0),
    high = stand?.high ?? TABLE_HEIGHT;
  const g = stand ? new THREE.Group().add(...stand.parts()) : makeTable();
  g.position.set(px, lvl, pz);
  g.rotation.y = yaw + (stand ? 0 : (((k * 53 + i * 29) % 9) - 4) * 0.04); // tables a little askew
  const color = hex(l.color ?? PALETTE[(i * 7 + k) % PALETTE.length]);
  const obj = makeObj(l.shape, color);
  obj.position.y = high;
  obj.rotation.y = (((k * 37 + i * 17) % 11) - 5) * 0.05; // the item faces the reader (the table already does), a little askew
  g.add(obj);
  const tall = new THREE.Box3()
      .setFromObject(obj)
      .getSize(new THREE.Vector3()).y,
    eye = Math.max(1.15, tall + 0.55);
  itemsOn(base).add(g);
  solid(px - 0.5, pz - 0.5, px + 0.5, pz + 0.5, base, lvl + high);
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
    lvl,
    vx: sx,
    vz: sz,
    // eye above the table, higher for a tall object, looking at its middle
    vy: lvl + high + eye,
    vp: -Math.atan2(eye - tall / 2, READ_AT),
    middle: new THREE.Vector3(), // of the object; mergeItems measures it
  };
  g.userData.locus = rec;
  rec.source = l; // the saved item, for the editor
  found[i].push(rec);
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

/** the four sides of a hall: which way is out */
const SIDES = /** @type {const} */ ([
  ["south", 0, 1],
  ["north", 0, -1],
  ["east", 1, 0],
  ["west", -1, 0],
]);
/** @typedef {import("./windows.js").Opening} Opening */
/**
 * One wall of a floor with its windows and doors: along x at z = `at`, or along
 * z at x = `at`, from `from` to `to`.
 * @param {{ nx: number, nz: number, at: number, from: number, to: number, base: number, list: Opening[],
 *   paints: { main: THREE.Material, cloth: THREE.Material }, mat: THREE.MeshBasicMaterial }} o */
function openWall({ nx, nz, at, from, to, base, list, paints, mat }) {
  const holes = list.map((o) => ({
    a: o.c - o.w / 2,
    b: o.c + o.w / 2,
    y0: base + o.y,
    y1: base + o.y + o.h,
  }));
  const top = base + HALL_HEIGHT,
    t = WALL_THICKNESS;
  wall(nx ? "z" : "x", at, from, to, base, top, t, holes, mat);
  for (const o of list) {
    if (o.bare) continue;
    const g = new THREE.Group();
    g.add(...windowParts(o, paints));
    g.position.set(nx ? at : o.c, base + o.y, nx ? o.c : at);
    g.rotation.y = Math.atan2(nx, nz);
    g.updateMatrixWorld(true);
    still.push(.../** @type {THREE.Mesh[]} */ (g.children));
  }
}

/** make the part made so far ready to stand on its planet at (x, y, z), turned a number of quarter turns
 * @param {{ b: number, x: number, y: number, z: number, quarter: number }} spot
 * @param {import("./lamps.js").LampLight} light
 * @returns {{ group: THREE.Group, turn: (x: number, z: number) => [number, number] }} */
function finish(spot, light) {
  const { b, x, y, z, quarter } = spot,
    group = new THREE.Group(),
    c = Math.round(Math.cos((quarter * Math.PI) / 2)),
    s = Math.round(Math.sin((quarter * Math.PI) / 2));
  const turn = (/** @type {number} */ u, /** @type {number} */ v) =>
    /** @type {[number, number]} */ ([x + u * c + v * s, z - u * s + v * c]);
  group.add(...bake(still, light), ...made);
  still.length = 0;
  made = [];
  mergeItems(light);
  for (const [base, items] of ownItems) {
    group.add(items);
    items.userData.floor = true;
    floorItems.push({ b, base: base + y, group: items });
  }
  ownItems.clear();
  group.position.set(x, y, z);
  group.rotation.y = (quarter * Math.PI) / 2;
  group.updateMatrixWorld(true);
  keep(mine, spot, turn);
  mine = [];
  return { group, turn };
}
/** turn some solids and add them to the castle (or to `to`)
 * @type {(list: Solid[], spot: { b: number, y: number, quarter: number }, turn: (x: number, z: number) => [number, number], to?: Solid[]) => void} */
function keep(list, { b, y, quarter }, turn, to = castles[b + 1]) {
  for (const o of list) {
    const [x0, z0] = turn(o.x0, o.z0),
      [x1, z1] = turn(o.x1, o.z1);
    Object.assign(o, { x0: Math.min(x0, x1), x1: Math.max(x0, x1) });
    Object.assign(o, { z0: Math.min(z0, z1), z1: Math.max(z0, z1) });
    o.y0 += y;
    o.y1 += y;
    if (o.seat !== undefined) o.seat += (quarter * Math.PI) / 2;
    if (o.cx !== undefined && o.cz !== undefined)
      [o.cx, o.cz] = turn(o.cx, o.cz);
  }
  to.push(...list);
}
/** the items of a room, now that it stands where it belongs */
function settleItems(
  /** @type {any[]} */ list,
  /** @type {{ y: number, quarter: number }} */ { y, quarter },
  /** @type {(x: number, z: number) => [number, number]} */ turn,
) {
  for (const l of list) {
    [l.px, l.pz] = turn(l.px, l.pz);
    [l.sx, l.sz] = turn(l.sx, l.sz);
    [l.vx, l.vz] = [l.sx, l.sz];
    l.yaw += (quarter * Math.PI) / 2;
    l.lvl += y;
    l.vy += y;
    // its two boxes to aim at are not part of the castle, so they are moved here
    l.g.position.set(l.px, l.lvl, l.pz);
    l.g.rotation.y += (quarter * Math.PI) / 2;
    l.g.updateMatrixWorld(true);
    l.g.children[1].getWorldPosition(l.middle);
  }
}

// ---- wings --------------------------------------------------------------------------
const HUB = 7, // from the middle of the hall of stairs to its side walls
  WING = HUB + HALL_HALF + WALL_THICKNESS, // and to the middle of a side wing
  DOORS_AT = 4; // the side wings are further forward than the hall
/** the wings: where each stands, and how far it is turned, its door being to
 * the south before that */
const WINGS = [
  { x: -WING, z: DOORS_AT, quarter: 1 },
  { x: WING, z: DOORS_AT, quarter: -1 },
  { x: 0, z: -2 * HALL_HALF - WALL_THICKNESS, quarter: 0 },
];
/** how many storeys wing k of building b has */
const storeysOf = (/** @type {number} */ b, /** @type {number} */ k) => {
  const weeks = MODULES[b]?.weeks.length ?? 0;
  return Math.max(0, Math.ceil((weeks - k) / WINGS.length));
};

/** @typedef {{ hue: number, paints: { main: THREE.Material, cloth: THREE.Material }, tile: THREE.MeshBasicMaterial, sign: ReturnType<typeof signsFor> | null }} Look */
/** a wing: a stack of rooms, one for every third week
 * @param {number} b @param {number} k @param {Look} look */
function wing(b, k, look) {
  const n = storeysOf(b, k);
  if (!n) return;
  const top = planetOf(b),
    spot = {
      ...{ b, y: top.y + top.h, quarter: WINGS[k].quarter },
      ...{ x: top.x + WINGS[k].x, z: top.z + WINGS[k].z },
    };
  const weeks = Array.from({ length: n }, (_, f) => k + f * WINGS.length);
  /** @type {import("./decor.js").Floor[]} */
  const floors = weeks.map((w, f) => ({
    ...{ hue: look.hue, b, w, base: f * FLOOR_HEIGHT, height: HALL_HEIGHT },
    rings: isCistern(b, w)
      ? LIGHTS
      : ringsFor(MODULES[b]?.weeks[w]?.loci.length ?? 0),
    half: HALL_INNER,
  }));
  const roofLamp = { x: 0, y: n * FLOOR_HEIGHT + 2.8, z: 0, power: 3 };
  const lamps = [...floors.map(lampsOn), [roofLamp]];
  const light = buildingLight(0, HALL_INNER, lamps, []);
  const roll = dice(b * 5 + k + 7);
  for (const floor of floors) wingFloor(floor, look);
  dressWing({ ...site(look, roll), b, k, floors: n, weeks });
  const { group, turn } = finish(spot, light);
  floors.forEach((floor, f) => {
    const i = floorIndex(b, floor.w);
    if (i < 0) return;
    settleItems(found[i], spot, turn);
    const [ax, az] = turn(-HALL_INNER, -HALL_INNER),
      [bx, bz] = turn(HALL_INNER, HALL_INNER),
      [dx, dz] = turn(0, HALL_INNER - 1.2);
    const y = spot.y + floor.base,
      at = floorItems.length - n + f;
    rooms[i] = {
      ...{ x0: Math.min(ax, bx), x1: Math.max(ax, bx) },
      ...{ z0: Math.min(az, bz), z1: Math.max(az, bz), y },
      door: { x: dx, y, z: dz, yaw: (spot.quarter * Math.PI) / 2 },
      ...{ group: floorItems[at].group, light, uneven: isCistern(b, floor.w) },
    };
    furnishLater(floor, spot, turn, light, at);
  });
  const out = HALL_HALF + WALL_THICKNESS / 2 + 1.1;
  keep([boxSolid(-out, -out, out, out, -1, 1)], spot, turn, covered[b + 1]);
  lifts({ b, n, turn, y: spot.y, group });
  worlds[b + 1].add(group);
}
/** what stands in a room is made after the first frame */
function furnishLater(
  /** @type {import("./decor.js").Floor} */ floor,
  /** @type {{ b: number, y: number, quarter: number }} */ spot,
  /** @type {(x: number, z: number) => [number, number]} */ turn,
  /** @type {import("./lamps.js").LampLight} */ light,
  /** @type {number} */ at,
) {
  const items = floorItems[at].group;
  later(() => {
    /** @type {Solid[]} */ const list = [];
    const add = (/** @type {import("./bumps.js").Box} */ ...o) => {
      const one = boxSolid(...o);
      list.push(one);
      return one;
    };
    items.add(...decorate(floor, add, light));
    keep(list, spot, turn);
  });
}
const site = (/** @type {Look} */ look, /** @type {() => number} */ roll) => ({
  ...{ roll, tile: look.tile, solid, block },
  put: (/** @type {THREE.Mesh[]} */ ...parts) => still.push(...parts),
  glow: (/** @type {THREE.Object3D[]} */ ...parts) => made.push(...parts),
  pillar: (/** @type {import("./bumps.js").Round} */ ...o) => {
    const p = roundSolid(...o);
    mine.push(p);
    return p;
  },
});
/** the walls, the ceiling and the items of one floor
 * @param {import("./decor.js").Floor} floor @param {Look} look */
function wingFloor({ b, w, base }, look) {
  const span = HALL_HALF + WALL_THICKNESS / 2;
  for (const [side, nx, nz] of SIDES) {
    // the side walls run past the ends of the others
    const end = HALL_HALF + ((nx ? 1 : -1) * WALL_THICKNESS) / 2;
    openWall({
      ...{ nx, nz, at: (nx || nz) * HALL_HALF, from: -end, to: end, base },
      ...{ list: openings(side, b, w), paints: look.paints },
      mat: base ? wallMat : stoneMat,
    });
  }
  const over = base + HALL_HEIGHT;
  block(-span, -span, span, span, over, base + FLOOR_HEIGHT, floorMat);
  if (!base) still.push(box(2 * span, 0.02, 2 * span, floorMat, 0, 0, 0)); // 1 cm proud of the ground
  const i = floorIndex(b, w),
    room = ROOMS[i],
    group = itemsOn(base);
  if (isCistern(b, w)) {
    // the board is over the door, where the window is not
    const board = new THREE.Group();
    if (look.sign) board.add(look.sign(w + 1, 4.4, 0, 4.42, -HALL_INNER));
    board.position.y = base;
    board.rotation.y = Math.PI;
    group.add(board);
    still.push(...buildCistern(base, look.hue, solid));
    if (!base) {
      const { wheel, hold } = waterWheel(solid);
      made.push(wheel);
      still.push(...hold);
    }
    const stands = standsOf(b, w);
    room?.loci.forEach((l, k) =>
      placeLocus(l, k, { room, i, base, stand: STANDS[stands[k]] }),
    );
    return;
  }
  if (look.sign) group.add(look.sign(w + 1, 7.6, 0, base + 3, -HALL_INNER));
  if (!room) return;
  room.loci.forEach((l, k) => placeLocus(l, k, { room, i, base }));
}

// ---- the hall of stairs ---------------------------------------------------------------
// The stairs stand side by side along the west wall: from even floors they climb
// north against the wall, from odd ones south beside that. Each flight comes up
// through a hole in the floor above. 18 steps of 0.3 m.
const STEPS = 18,
  RUN = 0.4,
  HALF_RUN = (STEPS * RUN) / 2,
  STAIRS_Z = -4.8, // their middle
  STAIR_WIDTH = 1.5,
  SPINE = 0.1; // the rail between the two flights
/** the stairs from floor w up: their x range, and which way they climb */
function stairBand(/** @type {number} */ w) {
  const wall = -HUB + WALL_THICKNESS / 2 + 0.05,
    x0 = w % 2 === 0 ? wall : wall + STAIR_WIDTH + SPINE;
  return { x0, x1: x0 + STAIR_WIDTH, dir: w % 2 === 0 ? -1 : 1 };
}
/** the hall of stairs of castle b, inside its walls, and just inside its gate */
export function hallOf(/** @type {number} */ b) {
  const { x, y, z, h } = planetOf(b),
    [wide, deep] = [HUB - WALL_THICKNESS / 2, HALL_INNER];
  return {
    ...{ x0: x - wide, x1: x + wide, z0: z - deep, z1: z + deep, y: y + h },
    gate: { x, y: y + h, z: z + deep - 1.2, yaw: 0 },
  };
}
/** where you stand before the stairs from floor w up, and when you come off them
 * @returns {{ foot: [number, number], top: [number, number] }} */
export function stairsOf(/** @type {number} */ b, /** @type {number} */ w) {
  const { x, z } = planetOf(b),
    { x0, x1, dir } = stairBand(w),
    [at, off] = [x + (x0 + x1) / 2, dir * (HALF_RUN + 0.65)];
  return {
    foot: [at, z + STAIRS_Z - off],
    top: [at, z + STAIRS_Z + off],
  };
}
/** the ceiling over floor w, with a hole for its stairs and a rail round the hole */
function hubCeiling(/** @type {number} */ w) {
  const t = WALL_THICKNESS / 2,
    [x0, x1, z0, z1] = [-HUB - t, HUB + t, -HALL_HALF - t, HALL_HALF + t];
  const y1 = (w + 1) * FLOOR_HEIGHT,
    y0 = y1 - 0.4;
  const { x0: h0, x1: h1, dir } = stairBand(w);
  // a little longer at the foot of the stairs, for headroom
  const [hz0, hz1] = (
    dir < 0
      ? [-HALF_RUN - 0.05, HALF_RUN + 0.3]
      : [-HALF_RUN - 0.3, HALF_RUN + 0.05]
  ).map((v) => v + STAIRS_Z);
  block(x0, z0, x1, hz0, y0, y1, floorMat); // north of the hole
  block(x0, hz1, x1, z1, y0, y1, floorMat); // south of it
  block(x0, hz0, h0, hz1, y0, y1, floorMat); // beside it
  block(h1, hz0, x1, hz1, y0, y1, floorMat);
  // planks on it and under it, inside the walls
  const [wide, deep] = [HUB - t, HALL_INNER];
  for (const [a, b, c, d] of [
    [-wide, -deep, wide, hz0],
    [-wide, hz1, wide, deep],
    [h1, hz0, wide, hz1],
    [-wide, hz0, h0, hz1],
  ]) {
    if (c - a < 0.3 || d - b < 0.3) continue;
    const area = { x0: a, z0: b, x1: c, z1: d };
    for (const part of besideCarpet(area)) still.push(planked(part, y1));
    still.push(planked(area, y0, true));
  }
  // rails along the hole, clear of the top step, and across its far end
  const [r0, r1] = dir < 0 ? [hz0 + 0.6, hz1] : [hz0, hz1 - 0.6];
  railing(h1, r0, h1 + SPINE, r1, y1);
  if (dir > 0) railing(h0 - SPINE, r0, h0, r1, y1);
  const end = dir < 0 ? hz1 - 0.1 : hz0;
  railing(h0, end, h1, end + 0.1, y1);
}
const door = (c = 0, deep = 0) =>
  /** @type {Opening} */ ({ c, w: 3.2, y: 0, h: 3.8, look: "door", deep });
const lancet = (/** @type {number} */ c, w = 1.5, y = 1, h = 3.2) =>
  /** @type {Opening} */ ({ c, w, y, h, look: "arch" });
/** the flight from floor w up */
function stairs(/** @type {number} */ w) {
  const { x0, x1, dir } = stairBand(w);
  const tops = Array.from(
    { length: STEPS },
    (_, k) => ((k + 1) * FLOOR_HEIGHT) / STEPS,
  );
  const from = STAIRS_Z - dir * HALF_RUN;
  flight(x0, x1, from, tops, RUN, w * FLOOR_HEIGHT, dir);
}
/** how much deeper a door on floor w is: into a room it leads through the wall of
 * wing k as well */
const beyond = (
  /** @type {number} */ b,
  /** @type {number} */ k,
  /** @type {number} */ w,
) => (storeysOf(b, k) > w ? WALL_THICKNESS : 0);
/** the walls of floor w of the hall; a wing with a room or a terrace there has a door */
function hubFloor(
  /** @type {number} */ b,
  /** @type {number} */ w,
  /** @type {number} */ n,
  /** @type {Look} */ look,
) {
  const base = w * FLOOR_HEIGHT,
    t = WALL_THICKNESS / 2,
    open = (/** @type {number} */ k) => storeysOf(b, k) >= w && storeysOf(b, k);
  const rest = {
    ...{ base, paints: look.paints, mat: w ? wallMat : stoneMat },
  };
  const side = HALL_HALF + t,
    wide = HUB - t;
  /** @type {[number, number, number, number, Opening[]][]} */
  const walls = [
    [
      0,
      1,
      HALL_HALF,
      wide,
      w
        ? [
            lancet(-4.4),
            { ...lancet(0, 3.4, 0.8, 3.7), look: "wide" },
            lancet(4.4),
          ]
        : [door(), lancet(-4.6), lancet(4.6)],
    ],
    [
      0,
      -1,
      -HALL_HALF,
      wide,
      open(2) ? [door(0, beyond(b, 2, w))] : [lancet(0, 2.4), lancet(4.4)],
    ],
    [
      -1,
      0,
      -HUB,
      side,
      open(0) ? [door(DOORS_AT, beyond(b, 0, w))] : [lancet(DOORS_AT, 2.2)],
    ],
    [
      1,
      0,
      HUB,
      side,
      [
        open(1) ? door(DOORS_AT, beyond(b, 1, w)) : lancet(DOORS_AT, 2.2),
        lancet(-7.6, 1.5),
      ],
    ],
  ];
  for (const [nx, nz, at, end, list] of walls)
    openWall({ nx, nz, at, from: -end, to: end, list, ...rest });
  hubCeiling(w);
  stairs(w);
  if (look.sign) hubSigns(b, w, n, look.sign);
}
/** over each door, the week behind it */
function hubSigns(
  /** @type {number} */ b,
  /** @type {number} */ w,
  /** @type {number} */ n,
  /** @type {ReturnType<typeof signsFor>} */ sign,
) {
  const group = itemsOn(w * FLOOR_HEIGHT),
    y = w * FLOOR_HEIGHT + 4.45;
  WINGS.forEach((_, k) => {
    if (w >= n || storeysOf(b, k) <= w) return;
    const board = sign(k + w * WINGS.length + 1, 3.9, 0, y, 0),
      turn = [1, -1, 0][k],
      hold = new THREE.Group();
    hold.add(board);
    hold.position.set(
      [-HUB + 0.3, HUB - 0.3, 0][k],
      0,
      k < 2 ? DOORS_AT : -HALL_INNER,
    );
    hold.rotation.y = (turn * Math.PI) / 2;
    group.add(hold);
  });
}
/** the hall in the middle, as high as the highest wing
 * @param {number} b @param {Look} look */
function hub(b, look) {
  const n = Math.max(1, ...WINGS.map((_, k) => storeysOf(b, k))),
    top = planetOf(b),
    spot = { b, x: top.x, y: top.y + top.h, z: top.z, quarter: 0 };
  for (let w = 0; w < n; w++) hubFloor(b, w, n, look);
  const span = HALL_HALF + WALL_THICKNESS / 2;
  still.push(box(2 * HUB + 0.6, 0.02, 2 * span, floorMat, 0, 0, 0));
  const [wide, deep] = [HUB - WALL_THICKNESS / 2, HALL_INNER];
  for (const part of besideCarpet({ x0: -wide, z0: -deep, x1: wide, z1: deep }))
    still.push(planked(part, 0.01));
  const lamps = Array.from({ length: n }, (_, w) => [
    { x: 1.6, y: w * FLOOR_HEIGHT + 3.7, z: 3.4, power: 5.4 },
    { x: 1.6, y: w * FLOOR_HEIGHT + 3.7, z: -5, power: 5 },
    ...HUB_SCONCES.map(({ x, z }) => ({
      ...{ x: x * 0.86, z: z * 0.95 },
      ...{ y: w * FLOOR_HEIGHT + 2.7, power: 1.7 },
    })),
  ]);
  const over = n * FLOOR_HEIGHT;
  const light = buildingLight(
    0,
    HALL_INNER,
    [...lamps, [{ x: 0, y: over + 3, z: 0, power: 2.5 }]],
    gateLamps(),
  );
  const roll = dice(b + 70);
  dressHub({
    ...site(look, roll),
    ...{ b, floors: n, half: HUB },
    // the terraces to either side are level with the roof
    ways: [0, 1].map((k) => storeysOf(b, k) === n),
    at: DOORS_AT,
  });
  still.push(...decorateHub(n, look.hue, solid));
  if (look.sign)
    made.push(look.sign(0, 9, 0, 5.15, HALL_HALF + WALL_THICKNESS / 2 + 0.1));
  worlds[b + 1].add(finish(spot, light).group);
  covered[b + 1].push(
    // a little wider, to take in the doorsteps to the wings
    boxSolid(
      ...[top.x - HUB - 1.2, top.z - span - 1, top.x + HUB + 1.2],
      ...[top.z + span + 1.7, -1, 1],
    ),
  );
  banner(b + 1, look.hue, spot.x, spot.y + over, spot.z + 4);
}

/** a whole castle */
export function build(/** @type {number} */ b) {
  const module = MODULES[b],
    hue = module?.hue ?? 0,
    { main, pale } = paintsFor(hue);
  const look = {
    ...{ hue, paints: { main, cloth: pale } },
    ...{ tile: roofTile(hue), sign: module ? signsFor(module) : null },
  };
  hub(b, look);
  WINGS.forEach((_, k) => wing(b, k, look));
}
/** build until room i is there */
export function readyRoom(/** @type {number} */ i) {
  while (!rooms[i] && buildNext());
}
/** which castles are up */
export let done = 0;
/** the next castle; the list of items is ready with the last one */
export function buildNext() {
  if (done >= BUILDINGS) return false;
  build(done++);
  if (done === BUILDINGS) {
    loci.push(...found.flat());
    loci.forEach((l, i) => {
      l.i = i;
    });
  }
  return done < BUILDINGS;
}
