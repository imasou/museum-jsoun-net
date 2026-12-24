// @ts-check
// Launchers: a carved stone with a shaft of warm light over it. Step on one and it
// throws you to another planet, or up a tower of a castle. It gives you a speed
// and nothing else: from there on you fall freely (core/orbit.js).
import * as THREE from "three";
import { state } from "../core/state.js";
import { BODY_HEIGHT, BODY_RADIUS } from "../core/config.js";
import { aim, fall, gravityAt, TICK } from "../core/orbit.js";
import {
  PLANETS,
  above,
  both,
  frameAt,
  fromSpace,
  nearest,
  toSpace,
  turnBack,
} from "../core/planets.js";
import { player, stance } from "../player/physics.js";
import { beside, castles, props } from "./bumps.js";
import { beamOfLight } from "./fire.js";
import { glowPaint, ironMat, paleStoneMat, stoneMat } from "./materials.js";
import { finial, lathe, round } from "./ornament.js";
import { cyl, mesh, ring, turn } from "./solids.js";

/** @typedef {import("../core/planets.js").Vec} Vec */
/** @typedef {import("./bumps.js").Solid} Solid */
/** `to` is where you land, and on which planet; `or`
 * other spots that will do if the way there is not clear; `plan` the flight there,
 * worked out the first time
 * @typedef {{ planet: number, x: number, y: number, z: number }} Landing
 * @typedef {{ planet: number, at: Vec, name: string, plan?: { v: Vec, n: number, clear: boolean },
 *   to: Landing, or?: Landing[] }} Pad */
/** @type {Pad[]} */
export const pads = [];
export const PAD_R = 1.05;

/** what a launcher looks like, `s` times the usual size @returns {THREE.Mesh[]} */
export function padParts(s = 1, high = 9) {
  const light = glowPaint(0xffdc8c),
    soft = glowPaint(0x8c5a24);
  return [
    lathe(
      [
        [1.75 * s, -0.4],
        [1.75 * s, 0.06],
        [1.6 * s, 0.13],
        [1.42 * s, 0.14],
        [1.36 * s, 0.09],
        [0, 0.09],
      ],
      ...[stoneMat, 0, 0, 0, 40],
    ),
    cyl(1.08 * s, 0.02, soft, 0, 0.1, 0, 1.08 * s, 40),
    turn(ring(1.2 * s, 0.035, light, 0, 0.12, 0), Math.PI / 2),
    // a star of eight points
    ...round(8, (i) => {
      const long = (i % 2 ? 0.55 : 0.95) * s,
        shape = new THREE.Shape();
      shape
        .moveTo(-0.13 * s, 0)
        .lineTo(0.13 * s, 0)
        .lineTo(0, long);
      const ray = mesh(new THREE.ShapeGeometry(shape), light, 0, 0.118, 0);
      return [turn(ray, -Math.PI / 2, 0, 0)];
    }),
    turn(ring(0.62 * s, 0.025, light, 0, 0.12, 0), Math.PI / 2),
    ...round(5, () => [
      cyl(0.09 * s, 0.34, paleStoneMat, 0, 0.2, 1.62 * s, 0.14 * s, 8),
      finial(0.3 * s, ironMat, 0, 0.37, 1.62 * s),
    ]),
    ...beamOfLight(1.0 * s, high),
  ];
}

/** does a flight touch anything on its way at this point in space? */
function blocked(/** @type {Vec} */ at) {
  const p = nearest(...at),
    [x, y, z] = fromSpace(p, ...at);
  if (Math.hypot(x - p.x, y - p.y, z - p.z) > p.r + 60) return false;
  if (above(p, x, y, z) < 0.3) return true;
  const inWay = (/** @type {Solid[]} */ list, /** @type {Vec} */ [u, v, w]) =>
    list.some(
      (o) =>
        o.on &&
        o.y1 > v - 0.2 &&
        o.y0 < v + BODY_HEIGHT + 0.2 &&
        beside(o, u, w) < BODY_RADIUS + 0.2,
    );
  if (inWay(castles[p.i], [x, y, z])) return true;
  return props[p.i].some((o) => {
    const d = /** @type {Vec} */ ([x - o.at[0], y - o.at[1], z - o.at[2]]);
    return Math.hypot(...d) < o.reach + 3 && inWay(o.solids, turnBack(o.q, d));
  });
}
/** is the way clear, but for its first and last moments? */
function clear(
  /** @type {Vec} */ from,
  /** @type {Vec} */ v,
  /** @type {number} */ n,
) {
  const one = {
    at: /** @type {Vec} */ ([...from]),
    v: /** @type {Vec} */ ([...v]),
  };
  const ends = 0.15 / TICK;
  for (let i = 0; i < n; i++) {
    fall(one);
    if (i % 2 === 0 && i > ends && i < n - ends && blocked(one.at))
      return false;
  }
  return true;
}
/**
 * How to throw you from a pad: of all the flights that reach the landing place
 * without touching anything, the one that needs the least speed, as a rocket's
 * transfer would. Slower flights go higher, faster ones go flatter.
 * @returns {{ v: Vec, n: number, clear: boolean }} */
function plan(/** @type {Vec} */ from, /** @type {Vec} */ to) {
  const far = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const [least, most, by] = far > 100 ? [5, 12, 0.5] : [1.2, 5, 0.1];
  let best = null,
    cost = Infinity,
    last = null;
  for (let time = least; time <= most; time += by) {
    const n = Math.round(time / TICK),
      g = gravityAt(...from);
    /** @type {any} */
    const straight = from.map((a, k) => (to[k] - a) / time - (g[k] * time) / 2);
    last = aim(from, to, n, last ?? straight);
    if (!last) continue;
    const open = clear(from, last, n),
      speed = Math.hypot(...last) + (open ? 0 : 1000);
    if (speed < cost) [best, cost] = [{ v: last, n, clear: open }, speed];
  }
  if (!best) throw new Error("no way there");
  return best;
}
/** throw the player to where a pad leads */
export function launch(/** @type {Pad} */ pad) {
  // a flight is worked out in space, not as either planet has it
  const { p, q } = stance,
    from = toSpace(p, player.x, player.y, player.z);
  const spot = (/** @type {Landing} */ { planet, x, y, z }) =>
    toSpace(PLANETS[planet], x, y, z);
  if (!pad.plan)
    for (const to of [pad.to, ...(pad.or ?? [])]) {
      const way = plan(from, spot(to));
      if (pad.plan && !way.clear) continue;
      Object.assign(pad, { plan: way, to });
      if (way.clear) break;
    }
  const { to } = pad,
    over = PLANETS[to.planet],
    end = spot(to);
  if (!pad.plan) return;
  const { n } = pad.plan;
  // you never stand on quite the same spot, so correct the speed for it
  const v = aim(from, end, n, pad.plan.v) ?? pad.plan.v;
  Object.assign(state, { tween: null, sitting: null, stepOff: 0 });
  state.flight = {
    ...{ t: 0, step: 0, n, time: n * TICK, over, end },
    to: both(over.q, frameAt(to.x, to.y, to.z, over).q),
    ...{ at: from, v: [...v], was: [...from] },
    q: both(p.q, q),
  };
}
/** the launcher under your feet, if any */
export function stepOn() {
  if (state.flight || state.tween || !state.wasGrounded) return;
  const pad = pads.find(
    (o) =>
      o.planet === stance.p.i &&
      Math.hypot(player.x - o.at[0], player.y - o.at[1], player.z - o.at[2]) <
        PAD_R,
  );
  if (pad) launch(pad);
}
