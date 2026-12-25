// @ts-check
// Putting things on a planet: each stands on the ground there, leaning with it.
import * as THREE from "three";
import {
  PLANETS,
  frameAt,
  planAt,
  surface,
  toSpace,
  turnBy,
  turnPlanets,
} from "../core/planets.js";
import { scene } from "../core/renderer.js";
import { props } from "./bumps.js";

/** @typedef {import("../core/planets.js").Planet} Planet */
/** @typedef {import("./bumps.js").Solid} Solid */
/** @typedef {import("./lamps.js").Lamp} Lamp */

/** put a group where the axes of planet p are, so that what is in it can be
 * placed as the planet has it @template {THREE.Object3D} T @param {T} group @param {Planet} p */
export function settle(group, p) {
  group.position.fromArray(toSpace(p, 0, 0, 0));
  group.quaternion.fromArray(p.q);
  return group;
}
/** a group for everything on each planet, and one for what goes where you go */
export const worlds = PLANETS.map((p) => settle(new THREE.Group(), p));
/** turn the planets, and what is on them, to where they are at a time in seconds */
export function turnWorlds(/** @type {number} */ time) {
  turnPlanets(time);
  PLANETS.forEach((p, i) => settle(worlds[i], p));
}
export const withYou = new THREE.Group();
scene.add(...worlds, withYou);

/** everything that stands on a planet, to be baked (world/garden.js), and its lamps
 * @type {{ things: THREE.Mesh[], lamps: Lamp[] }[]} */
export const outside = PLANETS.map(() => ({ things: [], lamps: [] }));

const lean = new THREE.Quaternion(),
  spin = new THREE.Quaternion(),
  UP = new THREE.Vector3(0, 1, 0);
/** the point at (x, z) on the plan of a planet, and the turn of a thing there,
 * itself turned `round` on the spot */
export function footing(
  /** @type {Planet} */ p,
  /** @type {number} */ x,
  /** @type {number} */ z,
  round = 0,
  sunk = 0,
) {
  const at = surface(p, x, z),
    { q } = frameAt(...at, p);
  lean.fromArray(q).multiply(spin.setFromAxisAngle(UP, round));
  const up = turnBy(q, [0, 1, 0]);
  for (let k = 0; k < 3; k++) at[k] -= up[k] * sunk;
  return { at, up, q: /** @type {any} */ (lean.toArray()) };
}
/**
 * Stand some parts at (x, z) of a planet's plan.
 * @param {Planet} p @param {THREE.Object3D[]} parts
 * @param {{ x: number, z: number, round?: number, size?: number, sunk?: number,
 *   solids?: Solid[], reach?: number, seat?: import("./bumps.js").Seat, light?: number }} o
 *   solids: what to bump into, as if it stood upright at 0; light: a lamp this high
 */
export function place(p, parts, o) {
  const { x, z, round = 0, size = 1, sunk = 0.04, solids, light } = o;
  const { at, up, q } = footing(p, x, z, round, sunk);
  const { things, lamps } = outside[p.i];
  const g = new THREE.Group();
  g.add(...parts);
  g.position.fromArray(at);
  g.quaternion.fromArray(q);
  g.scale.setScalar(size);
  g.updateMatrixWorld(true);
  g.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return;
    m.userData.foot = { at, up };
    things.push(m);
  });
  if (solids)
    props[p.i].push({ at, q, solids, reach: o.reach ?? 2.5, seat: o.seat });
  if (light) {
    const [a, b, c] = [0, 1, 2].map((k) => at[k] + up[k] * light);
    lamps.push({ x: a, y: b, z: c, power: 2.6 });
  }
}
/** a place on the plan, as far round the planet as you like: `a` clockwise from
 * the south, `far` metres from the top @returns {[number, number]} */
export const polar = (/** @type {number} */ a, /** @type {number} */ far) => [
  -Math.sin(a) * far,
  Math.cos(a) * far,
];
/** a place anywhere on the ball @returns {[number, number]} */
export function anywhere(
  /** @type {Planet} */ p,
  /** @type {() => number} */ roll,
) {
  const y = 1 - 2 * roll(),
    a = roll() * Math.PI * 2,
    s = Math.sqrt(1 - y * y);
  return planAt(p, [s * Math.sin(a), y, s * Math.cos(a)]);
}
