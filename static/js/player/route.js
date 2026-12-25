// @ts-check
// The shortest way across a room to stand by an item, round whatever is in between.
import { BODY_HEIGHT, BODY_RADIUS, STEP_HEIGHT } from "../core/config.js";
import { beside, castles } from "../world/bumps.js";
import { rooms } from "../world/halls.js";
import { player, stance } from "./physics.js";

const CELL = 0.3, // metres between the spots that are tried
  BESIDE = 1.35; // where you end up: this far from the middle of the table
/** @typedef {[x: number, z: number]} Spot */

/** says whether you can stand at a spot in a room, by what is there at your height */
function clearIn(/** @type {number} */ index) {
  const { x0, x1, z0, z1 } = rooms[index],
    y = player.y;
  const things = castles[stance.p.i].filter(
    (o) =>
      o.on &&
      o.y1 > y + STEP_HEIGHT &&
      o.y0 < y + BODY_HEIGHT &&
      o.x1 > x0 - 1 &&
      o.x0 < x1 + 1 &&
      o.z1 > z0 - 1 &&
      o.z0 < z1 + 1,
  );
  return (/** @type {number} */ x, /** @type {number} */ z) =>
    x > x0 &&
    x < x1 &&
    z > z0 &&
    z < z1 &&
    !things.some((o) => beside(o, x, z) < BODY_RADIUS + 0.03);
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
 * The corners of the way from where you are to the item (the first is where you
 * are) and its length in metres; null if there is none, or you are there already.
 * @param {{ px: number, pz: number, roomIndex: number }} item
 */
export function routeTo({ px, pz, roomIndex }) {
  const clear = clearIn(roomIndex),
    { x, z } = player;
  const left = (/** @type {number} */ i, /** @type {number} */ j) =>
    Math.max(0, Math.hypot(x + i * CELL - px, z + j * CELL - pz) - BESIDE);
  if (left(0, 0) < 0.4) return null;
  /** @typedef {{ i: number, j: number, far: number, all: number, from: Node | null }} Node */
  /** @type {Node[]} */
  const open = [{ i: 0, j: 0, far: 0, all: left(0, 0), from: null }],
    done = new Set();
  while (open.length) {
    let least = 0;
    for (let k = 1; k < open.length; k++)
      if (open[k].all < open[least].all) least = k;
    const [at] = open.splice(least, 1),
      key = `${at.i} ${at.j}`;
    if (done.has(key)) continue;
    done.add(key);
    if (!left(at.i, at.j)) return finish(at, clear);
    for (const [a, b] of AROUND) {
      const [i, j] = [at.i + a, at.j + b];
      if (done.has(`${i} ${j}`)) continue;
      if (!clear(x + i * CELL, z + j * CELL)) continue;
      const far = at.far + Math.hypot(a, b) * CELL;
      open.push({ i, j, far, all: far + left(i, j), from: at });
    }
  }
  return null;

  /** @param {Node} last @param {(x: number, z: number) => boolean} clear */
  function finish(last, clear) {
    /** @type {Spot[]} */
    const way = [];
    for (let n = /** @type {Node | null} */ (last); n; n = n.from)
      way.unshift([x + n.i * CELL, z + n.j * CELL]);
    const corners = shorten(clear, way);
    let long = 0;
    for (let k = 1; k < corners.length; k++)
      long += Math.hypot(
        corners[k][0] - corners[k - 1][0],
        corners[k][1] - corners[k - 1][1],
      );
    return { corners, long };
  }
}
