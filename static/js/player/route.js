// @ts-check
// The shortest way to stand by an item, round whatever is in between: across a
// room, or through the castle by its doors and stairs.
import { MODULES } from "../../data.js";
import {
  BODY_HEIGHT,
  BODY_RADIUS,
  FLOOR_HEIGHT,
  STEP_HEIGHT,
} from "../core/config.js";
import { beside, castles } from "../world/bumps.js";
import { hallOf, rooms, stairsOf } from "../world/halls.js";
import { player, roomOf, stance } from "./physics.js";

const CELLS = [0.3, 0.1], // metres between the spots that are tried; closer if there is no way
  BESIDE = 1.35; // where you end up: this far from the middle of the table
/** @typedef {[x: number, z: number]} Spot */

/** `uneven`: with floors at several heights, from `y` up
 * @typedef {{ x0: number, x1: number, z0: number, z1: number, y?: number, uneven?: boolean }} Area */

/** says whether you can stand at a spot in an area, by what is there at your height */
function clearIn(
  /** @type {number} */ planet,
  /** @type {Area} */ { x0, x1, z0, z1, uneven, y: floor = 0 },
  /** @type {number} */ y,
) {
  const things = castles[planet].filter(
    (o) =>
      o.on &&
      (uneven ? o.y1 > floor : o.y1 > y + STEP_HEIGHT) &&
      o.y0 < y + BODY_HEIGHT &&
      o.x1 > x0 - 1 &&
      o.x0 < x1 + 1 &&
      o.z1 > z0 - 1 &&
      o.z0 < z1 + 1,
  );
  /** how high you stand there: on the highest thing under your feet */
  const ground = (/** @type {number} */ x, /** @type {number} */ z) =>
    things.reduce(
      (top, o) =>
        o.y1 > top && o.y0 < top + STEP_HEIGHT && !beside(o, x, z) ? o.y1 : top,
      floor,
    );
  /** nothing in the way there. Beside a drop or a high step there is always
   * something, so a way only goes up and down by steps you can take. */
  const free = (
    /** @type {number} */ x,
    /** @type {number} */ z,
    /** @type {number} */ room,
  ) => {
    const high = ground(x, z);
    return !things.some(
      (o) =>
        o.y1 > high + STEP_HEIGHT &&
        o.y0 < high + BODY_HEIGHT &&
        beside(o, x, z) < BODY_RADIUS + room,
    );
  };
  return (/** @type {number} */ x, /** @type {number} */ z, room = 0.03) =>
    x > x0 &&
    x < x1 &&
    z > z0 &&
    z < z1 &&
    (uneven
      ? free(x, z, room)
      : !things.some((o) => beside(o, x, z) < BODY_RADIUS + room));
}
/** can you walk straight from one spot to another? */
function straight(
  /** @type {(x: number, z: number) => boolean} */ clear,
  /** @type {Spot} */ [ax, az],
  /** @type {Spot} */ [bx, bz],
) {
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.12);
  for (let i = 1; i < n; i++)
    if (!clear(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n))
      return false;
  return true;
}
/** leave out the spots you need not pass @param {(x: number, z: number) => boolean} clear @param {Spot[]} way */
function shorten(clear, way) {
  const out = [way[0]];
  for (let i = 0; i < way.length - 1; ) {
    let j = way.length - 1;
    while (j > i + 1 && !straight(clear, way[i], way[j])) j--;
    out.push(way[j]);
    i = j;
  }
  return out;
}

const AROUND = [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => [i, j]));
/**
 * The corners of the shortest way over one floor, from a spot (the first corner)
 * to within `reach` of another; null if there is none.
 * @param {(x: number, z: number, room?: number) => boolean} clear @param {Spot} from @param {Spot} to @param {number} reach
 */
function across(clear, from, to, reach) {
  for (const cell of CELLS) {
    // the second time touching things will do: you slide along them
    const fits =
      cell === CELLS[0]
        ? clear
        : (/** @type {number} */ x, /** @type {number} */ z) =>
            clear(x, z, -0.01);
    const way = search(fits, from, to, reach, cell);
    if (way) return way;
  }
  return null;
}
/** @param {(x: number, z: number) => boolean} clear @param {Spot} from @param {Spot} to @param {number} reach @param {number} CELL */
function search(clear, [x, z], [u, v], reach, CELL) {
  const left = (/** @type {number} */ i, /** @type {number} */ j) =>
    Math.max(0, Math.hypot(x + i * CELL - u, z + j * CELL - v) - reach);
  /** @typedef {{ i: number, j: number, far: number, all: number, from: Node | null }} Node */
  /** @type {Node[]} */
  const open = [{ i: 0, j: 0, far: 0, all: left(0, 0), from: null }],
    /** the shortest way found to each spot @type {Map<string, number>} */
    known = new Map(),
    done = new Set();
  while (open.length) {
    let least = 0;
    for (let k = 1; k < open.length; k++)
      if (open[k].all < open[least].all) least = k;
    const [at] = open.splice(least, 1),
      key = `${at.i} ${at.j}`;
    if (done.has(key)) continue;
    done.add(key);
    if (!left(at.i, at.j)) {
      /** @type {Spot[]} */
      const way = [];
      for (let n = /** @type {Node | null} */ (at); n; n = n.from)
        way.unshift([x + n.i * CELL, z + n.j * CELL]);
      return shorten(clear, way);
    }
    for (const [a, b] of AROUND) {
      const [i, j] = [at.i + a, at.j + b];
      const far = at.far + Math.hypot(a, b) * CELL,
        name = `${i} ${j}`;
      if (far >= (known.get(name) ?? Infinity)) continue;
      // what is blocked is remembered as never worth it
      const fits = clear(x + i * CELL, z + j * CELL);
      known.set(name, fits ? far : -1);
      if (!fits) continue;
      open.push({ i, j, far, all: far + left(i, j), from: at });
    }
  }
  return null;
}
/** the corners, and how long the way is in metres */
function measure(/** @type {Spot[]} */ corners) {
  let long = 0;
  for (let k = 1; k < corners.length; k++)
    long += Math.hypot(
      corners[k][0] - corners[k - 1][0],
      corners[k][1] - corners[k - 1][1],
    );
  return { corners, long };
}
/** @typedef {{ px: number, pz: number, roomIndex: number }} Item */
const far = (/** @type {Item} */ { px, pz }) =>
  Math.hypot(px - player.x, pz - player.z);
/** the way to an item in the room you are in; null if there is none, or you are
 * there already */
export function routeTo(/** @type {Item} */ item) {
  if (far(item) < BESIDE + 0.4) return null;
  const clear = clearIn(stance.p.i, rooms[item.roomIndex], player.y);
  /** @type {Spot} */
  const at = [player.x, player.z];
  const way = across(clear, at, [item.px, item.pz], BESIDE);
  return way && measure(way);
}

// ---- from room to room --------------------------------------------------------------
/** where you go through the door of room i: inside it, and in the hall of stairs
 * @returns {{ inside: Spot, outside: Spot }} */
function doorOf(/** @type {number} */ i) {
  const { door } = rooms[i],
    out = 3.2; // through both walls and clear of them
  return {
    inside: [door.x, door.z],
    outside: [
      door.x + Math.sin(door.yaw) * out,
      door.z + Math.cos(door.yaw) * out,
    ],
  };
}
/** the way on the stairs you are on, to the end that is on the way
 * @param {number} b @param {number} w the floor they start from @param {number} goal floor */
function offStairs(b, w, goal) {
  const { foot, top } = stairsOf(b, w),
    up = goal > w;
  return { w: up ? w + 1 : w, spot: up ? top : foot };
}
/** which floor of castle b you are on, and whether on the stairs above it */
function floorOf(/** @type {number} */ b) {
  const hall = hallOf(b),
    high = (player.y - hall.y) / FLOOR_HEIGHT,
    w = Math.floor(high + 0.03);
  return { hall, w, climbing: (high - w) * FLOOR_HEIGHT > 0.2 };
}
/** whether you are inside castle b, in a room or the hall of stairs, or in a doorway */
export function insideCastle(/** @type {number} */ b) {
  if (stance.p.i !== b + 1) return false;
  if (roomOf() >= 0) return true;
  const { hall } = floorOf(b),
    { x, y, z } = player;
  return (
    y > hall.y - 0.6 &&
    x > hall.x0 - 1.5 &&
    x < hall.x1 + 1.5 &&
    z > hall.z0 - 1.5 &&
    z < hall.z1 &&
    y < hall.y + FLOOR_HEIGHT * Math.ceil(MODULES[b].weeks.length / 3) - 0.6
  );
}
/** the way to an item in another room of the castle you are in, by the doors and
 * the stairs; null if there is none */
export function routeThrough(/** @type {Item} */ item) {
  const b = stance.p.i - 1,
    here = roomOf(),
    { hall, w: from, climbing } = floorOf(b),
    goal = Math.round((rooms[item.roomIndex].y - hall.y) / FLOOR_HEIGHT);
  /** @type {Spot[]} */
  const way = [[player.x, player.z]];
  let w = from;
  /** go on over the floor to a spot */
  const walk = (
    /** @type {Area} */ area,
    /** @type {Spot} */ to,
    reach = 0.25,
  ) => {
    const clear = clearIn(stance.p.i, area, hall.y + w * FLOOR_HEIGHT),
      part = across(clear, way[way.length - 1], to, reach);
    if (part) way.push(...part.slice(1));
    return Boolean(part);
  };
  if (here >= 0) {
    const { inside, outside } = doorOf(here);
    if (!walk(rooms[here], inside)) return null;
    way.push(outside);
  } else if (climbing) {
    const off = offStairs(b, w, goal);
    w = off.w;
    way.push(off.spot);
  }
  while (w !== goal) {
    const up = goal > w,
      { foot, top } = stairsOf(b, up ? w : w - 1);
    if (!walk(hall, up ? foot : top)) return null;
    way.push(up ? foot : top, up ? top : foot);
    w += up ? 1 : -1;
  }
  const { inside, outside } = doorOf(item.roomIndex);
  if (!walk(hall, outside)) return null;
  way.push(outside, inside);
  if (!walk(rooms[item.roomIndex], [item.px, item.pz], BESIDE)) return null;
  return measure(way);
}
