// @ts-check
// Free fall away from the ground, whatever threw you: a launcher, somebody's blow
// or a jump. It is worked out in space, where nothing acts on you but the pull of
// the planets (core/orbit.js), and it ends when you touch something.
import * as THREE from "three";
import { START } from "../core/config.js";
import { escaping, fall, gravityAt, TICK } from "../core/orbit.js";
import {
  above,
  both,
  frameAt,
  fromSpace,
  groundSpeed,
  nearest,
  toSpace,
  turnBack,
  turnBy,
} from "../core/planets.js";
import { state } from "../core/state.js";
import { lean, player, put, stance, touching } from "../player/physics.js";

/** @typedef {import("../core/planets.js").Vec} Vec */
/** @typedef {import("../core/planets.js").Quat} Quat */
/** @typedef {NonNullable<typeof state.flight>} Flight */

const HIGH = 6; // m over the ground: from here on you fall in space
const NEAR = 60; // m: nothing on a planet is higher than this
const FINE = 0.15; // m: how closely the way is searched for things to touch
const plus = (/** @type {Vec} */ a, /** @type {Vec} */ b, by = 1) =>
  /** @type {Vec} */ ([a[0] + b[0] * by, a[1] + b[1] * by, a[2] + b[2] * by]);
const back = (/** @type {Quat} */ [x, y, z, w]) =>
  /** @type {Quat} */ ([-x, -y, -z, w]);

/** leave with speed v, as space has it; for the first `free` seconds what you
 * stand on or beside does not stop you */
export function takeOff(/** @type {Vec} */ v, free = 0) {
  const { p, q } = stance,
    at = toSpace(p, player.x, player.y, player.z);
  Object.assign(state, { tween: null, sitting: null, stepOff: 0 });
  state.flight = {
    ...{ t: 0, step: 0, free, at, was: [...at], v: [...v] },
    ...{ q: both(p.q, q), spin: [0, 0, 0] },
  };
}
/** high enough over the ground you go on in space, just as fast */
export function soar(/** @type {number} */ gap) {
  if (gap < HIGH || state.tween || state.sitting || stance.level) return;
  const { p, q } = stance,
    { x, y, z, vx, vy, vz } = player;
  const v = turnBy(p.q, turnBy(q, [vx, vy, vz]));
  takeOff(plus(v, groundSpeed(p, toSpace(p, x, y, z))));
}
/** a push in flight changes its course @param {Vec} push as someone upright has it */
export function turnFlight(/** @type {Flight} */ f, push) {
  const { p } = stance,
    { x, y, z } = player;
  f.v = plus(f.v, turnBy(p.q, turnBy(frameAt(x, y, z, p).q, push)));
}

/** @param {number} dt */
export function fly(dt) {
  const f = state.flight;
  if (!f) return;
  f.t += dt;
  while (f.step * TICK < f.t) {
    f.was = [...f.at];
    fall(f);
    f.step++;
    const hit = contact(f);
    if (hit) return land(f, hit);
  }
  // you are between the last two steps
  const at = plus(f.at, plus(f.was, f.at, -1), f.step - f.t / TICK);
  turnWithPull(f, at, dt);
  stand(f, at);
  Object.assign(player, { vx: 0, vy: 0, vz: 0 });
  state.wasGrounded = false;
  if (escaping(f)) put(START); // gone for good
}
/** if you touch something in the last step: the last place where you did not
 * @returns {Vec | null} */
function contact(/** @type {Flight} */ f) {
  const p = nearest(...f.at),
    far = Math.hypot(f.at[0] - p.x, f.at[1] - p.y, f.at[2] - p.z);
  if (f.step * TICK < f.free || far > p.r + NEAR) return null;
  const way = plus(f.at, f.was, -1),
    n = Math.ceil(Math.hypot(...way) / FINE);
  for (let i = 1; i <= n; i++)
    if (touching(p, fromSpace(p, ...plus(f.was, way, i / n))))
      return plus(f.was, way, (i - 1) / n);
  return null;
}
/** be at a place in space, as the planet nearest to it has it */
function stand(/** @type {Flight} */ f, /** @type {Vec} */ at) {
  const p = nearest(...at),
    [x, y, z] = fromSpace(p, ...at);
  Object.assign(player, { x, y, z });
  Object.assign(stance, { p, q: both(back(p.q), f.q), level: false });
  // a hair off, so that your heading is carried over to the ground
  stance.at = [x + 1e-4, y, z];
}
/** from here on you move as on foot, with the speed you came in with */
function land(/** @type {Flight} */ f, /** @type {Vec} */ at) {
  stand(f, at);
  state.flight = null;
  state.wasGrounded = false;
  lean();
  const { p, q } = stance,
    v = plus(f.v, groundSpeed(p, at), -1);
  [player.vx, player.vy, player.vz] = turnBack(q, turnBack(p.q, v));
}

const [from, by] = [new THREE.Quaternion(), new THREE.Quaternion()];
const [now, up, axis, spin] = Array.from(
  { length: 4 },
  () => new THREE.Vector3(),
);
const EASY = 1.1,
  QUICK = 4; // radians a second
/** how fast to turn by `angle` to have your feet down before you meet the ground */
function haste(
  /** @type {Flight} */ f,
  /** @type {Vec} */ [x, y, z],
  /** @type {number} */ angle,
) {
  const p = nearest(x, y, z),
    d = [x - p.x, y - p.y, z - p.z],
    far = Math.hypot(...d);
  const down = -(f.v[0] * d[0] + f.v[1] * d[1] + f.v[2] * d[2]) / far,
    left = (far - p.r) / Math.max(down, 0.1);
  return Math.min(QUICK, Math.max(EASY, (1.6 * angle) / Math.max(left, 0.1)));
}
/** Your feet turn towards the pull of gravity (in a castle, to its floors) at an
 * easy pace. Where hardly anything pulls, between two planets, hardly anything
 * turns you either. Where you look is left to you.
 * @param {Flight} f @param {Vec} at @param {number} dt */
function turnWithPull(f, at, dt) {
  const p = nearest(...at),
    pull = up.fromArray(gravityAt(...at)).length();
  if (frameAt(...fromSpace(p, ...at), p).level)
    up.fromArray(turnBy(p.q, [0, 1, 0]));
  else up.divideScalar(-pull || 1);
  now.set(0, 1, 0).applyQuaternion(from.fromArray(f.q));
  const angle = now.angleTo(up);
  spin.fromArray(f.spin);
  axis.crossVectors(now, up);
  // upside down any way round will do: go on the way you are turning, or head first
  if (angle > 2.8) {
    if (spin.lengthSq() > 1e-3)
      axis.copy(spin).addScaledVector(now, -spin.dot(now));
    else axis.set(1, 0, 0).applyQuaternion(from);
  }
  if (axis.lengthSq() > 1e-12) axis.normalize();
  axis.multiplyScalar(
    Math.min(3 * angle, haste(f, at, angle)) * Math.min(1, pull / 3),
  );
  spin.lerp(axis, 1 - Math.exp(-4 * dt));
  f.spin = spin.toArray();
  const turn = spin.length() * dt;
  if (turn > 1e-9)
    from.premultiply(by.setFromAxisAngle(spin.normalize(), turn));
  f.q = from.normalize().toArray();
}
/** are you off the ground of your planet, out in space? */
export const away = () =>
  state.flight !== null && above(stance.p, player.x, player.y, player.z) > 25;
