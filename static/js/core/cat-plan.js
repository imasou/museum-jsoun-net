// @ts-check
// Where people and the cat are on the flat plan of its planet, which is the
// world as the cat has it. Plain numbers only: the server needs the same answers.
import { CAT_GARDEN, CAT_PLANET } from "./cat-garden.js";
import { PLANETS, above, indoors, planAt, turnBy } from "./planets.js";

/** @typedef {import("./planets.js").Vec} Vec */
/** @typedef {import("./planets.js").Quat} Quat */
/** @typedef {[number, number]} Spot a place on the plan */

const { outline, things } = CAT_GARDEN;
export const PLANET = PLANETS[CAT_PLANET];
export const PUSH_REACH = 1.9, // metres
  FEED_GAP = 10000; // ms between two pieces of food from one person
const FRONT = Math.cos(1), // a push reaches what is within an angle of 1 to where you look
  HAND = 1, // how far in front of you food lands, in metres
  CLEAR = 0.15; // and how far from anything that stands there

/** a point in the axes of the planet, on its plan @returns {Spot} */
export function onPlan(/** @type {Vec} */ [x, y, z]) {
  const d = [x - PLANET.x, y - PLANET.y, z - PLANET.z],
    far = Math.hypot(...d) || 1;
  return planAt(PLANET, /** @type {Vec} */ (d.map((v) => v / far)));
}
/** is someone on the ground out of doors, where the cat could meet them? */
export const outOfDoors = (/** @type {Vec} */ [x, y, z]) =>
  !indoors(PLANET, x - PLANET.x, y - PLANET.y, z - PLANET.z) &&
  above(PLANET, x, y, z) < 2.5;

/** the place on the plan `far` metres ahead of someone at `at`, who stands turned
 * by `q` and looks along `yaw` @returns {Spot} */
export function ahead(
  /** @type {Vec} */ at,
  /** @type {Quat} */ q,
  /** @type {number} */ yaw,
  /** @type {number} */ far,
) {
  const d = turnBy(q, [-Math.sin(yaw) * far, 0, -Math.cos(yaw) * far]);
  return onPlan([at[0] + d[0], at[1] + d[1], at[2] + d[2]]);
}
/** the way to push the cat at `cat`, or null if it is out of reach or not in front
 * @returns {Spot | null} */
export function pushWay(
  /** @type {Vec} */ at,
  /** @type {Quat} */ q,
  /** @type {number} */ yaw,
  /** @type {Spot} */ cat,
) {
  const here = onPlan(at),
    to = [cat[0] - here[0], cat[1] - here[1]],
    far = Math.hypot(to[0], to[1]);
  if (far > PUSH_REACH || !outOfDoors(at)) return null;
  const look = ahead(at, q, yaw, 1),
    way = [look[0] - here[0], look[1] - here[1]];
  if (far < 0.1) return [way[0], way[1]];
  if ((to[0] * way[0] + to[1] * way[1]) / far < FRONT) return null;
  return [to[0] / far, to[1] / far];
}

function inGarden(/** @type {Spot} */ [x, z]) {
  let inside = false;
  outline.forEach(([bx, bz], i) => {
    const [ax, az] = outline[(i || outline.length) - 1];
    if (az > z !== bz > z && x < ax + ((bx - ax) * (z - az)) / (bz - az))
      inside = !inside;
  });
  return inside;
}
function stands(/** @type {Spot} */ [x, z]) {
  return things.some((o) => {
    const high = o.size[1] ?? 2 * o.size[0];
    if (o.y - high / 2 > 0.3) return false; // it hangs above the ground
    const [dx, dz] = [x - o.x, z - o.z],
      [s, c] = [Math.sin(o.turn), Math.cos(o.turn)];
    if (o.shape !== "box") return Math.hypot(dx, dz) < o.size[0] + CLEAR;
    return (
      Math.abs(dx * c - dz * s) < o.size[0] / 2 + CLEAR &&
      Math.abs(dx * s + dz * c) < o.size[2] / 2 + CLEAR
    );
  });
}
/** where food lands that someone puts down, or null if they can't here
 * @returns {Spot | null} */
export function mealSpot(
  /** @type {Vec} */ at,
  /** @type {Quat} */ q,
  /** @type {number} */ yaw,
) {
  if (!outOfDoors(at)) return null;
  const spot = ahead(at, q, yaw, HAND);
  return inGarden(spot) && !stands(spot) ? spot : null;
}
