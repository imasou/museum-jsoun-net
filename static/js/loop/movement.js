// @ts-check
// Moves the player: travel to an item, walking, jumping and collision.
import {
  AIR_CAP,
  GRIP,
  JUMP_SPEED,
  MAX_PITCH,
  SPEED,
  START,
  STEP_HEIGHT,
} from "../core/config.js";
import { fall, gravityAt, TICK } from "../core/orbit.js";
import {
  both,
  fromSpace,
  nearest,
  toSpace,
  turnAt,
  turnBack,
} from "../core/planets.js";
import { state } from "../core/state.js";
import { keys } from "../player/keyboard.js";
import {
  free,
  headroom,
  lean,
  player,
  put,
  shift,
  stance,
  support,
  trail,
  unembed,
} from "../player/physics.js";
import { stick } from "../player/touch.js";
import * as THREE from "three";

let sinceTrail = 0;
/** how hard you are pulled down where you are, in m/s^2: every planet has a say in
 * it, so you are a little lighter on the side that faces another one */
let pull = 0;

/**
 * @param {{ tilt: number; }} input
 * @param {number} dt
 */
function look(input, dt) {
  if (input.tilt) {
    const pitch = player.pitch + input.tilt * 1.6 * dt;
    player.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, pitch));
  }
  if (keys.End) player.pitch *= Math.exp(-10 * dt);
}

/**
 * @param {number} dt
 */
function travel(dt) {
  const tween = state.tween;
  if (!tween) return;
  tween.t = Math.min(1, tween.t + dt / tween.time);
  // an even push for the first half of the way, and an even brake for the rest
  const { t } = tween,
    e = t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2;
  player.x = tween.x + (tween.b.sx - tween.x) * e;
  player.z = tween.z + (tween.b.sz - tween.z) * e;
  player.yaw = tween.yaw + tween.dy * e;
  player.pitch = tween.pitch + (tween.tp - tween.pitch) * e;
  player.vx = player.vz = 0;
  stance.at = [player.x, player.y, player.z];
  if (tween.t === 1) state.tween = null;
}

/**
 * @param {{ forward: any; strafe: any; turn: any; }} input
 * @param {boolean} grounded
 * @param {number} dt
 */
function walk(input, grounded, dt) {
  const { forward, strafe, turn } = input;
  player.yaw += turn * 2.6 * dt;
  let wx = -Math.sin(player.yaw) * forward + Math.cos(player.yaw) * strafe;
  let wz = -Math.cos(player.yaw) * forward - Math.sin(player.yaw) * strafe;
  const length = Math.hypot(wx, wz) || 1;
  wx /= length;
  wz /= length;
  // a half-pushed stick walks slower
  const gait = stick.id === null ? 1 : Math.min(1, Math.hypot(forward, strafe));
  if (grounded && player.vy <= 0) {
    // Your shoes push the ground back and it pushes you on, at most as hard as
    // friction allows (Coulomb's law: grip x weight). The same force speeds you
    // up, turns you, stops you, and brakes you after somebody's blow.
    const go = forward || strafe ? SPEED * gait : 0,
      [x, z] = [wx * go - player.vx, wz * go - player.vz],
      need = Math.hypot(x, z),
      k = Math.min(1, (GRIP * pull * dt) / (need || 1));
    player.vx += x * k;
    player.vz += z * k;
    return;
  }
  // in the air there is nothing to push against: you can only throw your weight about
  const wanted = Math.max(AIR_CAP - (player.vx * wx + player.vz * wz), 0);
  const add = forward || strafe ? Math.min(wanted, GRIP * pull * dt) : 0;
  player.vx += wx * add;
  player.vz += wz * add;
}

// slide along whatever you touch, losing only the speed that went into it
/**
 * @param {number} h
 */
function slide(h) {
  shift(player.vx * h, 0, player.vz * h);
  lean();
  const push = unembed();
  if (!push) return;
  const length = Math.hypot(push[0], push[1]) || 1;
  const nx = push[0] / length;
  const nz = push[1] / length;
  const into = player.vx * nx + player.vz * nz;
  if (into < 0) {
    player.vx -= into * nx;
    player.vz -= into * nz;
  }
}

// step up and down, fall, and bump your head
/**
 * @param {number} h
 */
function settleHeight(h) {
  let { gap, slide: down } = support();
  const step = state.wasGrounded && player.vy <= 0 && gap > 0;
  // down a step or kerb: stay on the floor instead of dropping
  if (step && gap <= STEP_HEIGHT && !down) {
    state.stepOff += gap;
    shift(0, -gap, 0);
    gap = 0;
  }
  if (gap < 0) {
    // stepped up: let the eye catch up smoothly
    if (gap < -0.02 && player.vy <= 0) state.stepOff += gap;
    shift(0, -gap, 0);
    gap = 0;
  }
  player.vy -= pull * h;
  let rise = player.vy * h;
  if (rise > 0) {
    const room = headroom();
    if (rise > room) {
      rise = Math.max(0, room);
      player.vy = 0;
    }
  }
  const landed = rise <= -gap;
  shift(0, landed ? -gap : rise, 0);
  if (landed) {
    if (player.vy < -4) state.knees.v += player.vy;
    player.vy = 0;
  }
  // too steep to stand on: no footing, only a slide downhill
  if (landed && down) {
    player.vx += down[0] * pull * h;
    player.vz += down[1] * pull * h;
  }
  state.wasGrounded = landed && !down;
}

const [from, to] = [new THREE.Quaternion(), new THREE.Quaternion()];
/** your knees give way when you land and push you up again: a spring with just
 * enough damping not to bounce @param {number} dt */
function bendKnees(dt) {
  const k = state.knees,
    stiff = 11;
  k.v = Math.max(k.v, -18);
  for (let i = 0, h = dt / 4; i < 4; i++) {
    k.v -= (stiff * stiff * k.y + 2 * stiff * k.v) * h;
    k.y += k.v * h;
  }
}
/** free fall between take-off and landing (world/launch.js), in even steps so that
 * it ends exactly where it was aimed @param {number} dt */
function fly(dt) {
  const f = state.flight;
  if (!f) return;
  f.t += dt;
  while (f.step < f.n && f.step * TICK < f.t) {
    f.was = [...f.at];
    fall(f);
    f.step++;
  }
  // between the last two steps
  const part = f.step < f.n ? 1 - (f.step * TICK - f.t) / TICK : 1;
  const [u, v, w] = f.was.map((o, k) => o + (f.at[k] - o) * part);
  // where the planet is by the time of the flight, which is what it was aimed by
  const p = f.step < f.n ? nearest(u, v, w) : f.over,
    turn = turnAt(p, f.since + Math.min(f.t, f.time)),
    [x, y, z] = fromSpace(p, u, v, w, turn);
  Object.assign(player, { x, y, z, vx: 0, vy: 0, vz: 0 });
  turnWithPull(f, [u, v, w], dt);
  const [a, b, c, d] = turn;
  stance.p = p;
  stance.q = both([-a, -b, -c, d], /** @type {any} */ (f.q));
  stance.level = false;
  // a hair off, so that on landing your heading is carried over to the ground
  stance.at = [player.x + 1e-4, player.y, player.z];
  state.wasGrounded = false;
  if (f.step < f.n) return;
  state.flight = null;
  state.knees.v -= Math.hypot(...f.v);
  lean();
}
/** In flight "up" is away from the pull of gravity, and follows it at an easy
 * pace; in the last moments it goes over to the way up where you land, and gets
 * there just as you do. Where you look is left to you.
 * @param {NonNullable<typeof state.flight>} f @param {import("../core/planets.js").Vec} at @param {number} dt */
function turnWithPull(f, at, dt) {
  const left = Math.max(0, f.time - f.t);
  from.fromArray(f.q);
  landing.set(0, 1, 0).applyQuaternion(to.fromArray(f.to));
  above
    .fromArray(gravityAt(...at))
    .normalize()
    .negate();
  // up a tower you stay upright; on a longer way the ground takes over near the end
  const near = f.time < 4 ? 1 : THREE.MathUtils.smoothstep(3 - left, 0, 2.5);
  above.lerp(landing, near).normalize();
  now.set(0, 1, 0).applyQuaternion(from);
  const angle = now.angleTo(above);
  if (angle > 1e-5) {
    const share = Math.max(
      Math.min(1 - Math.exp(-2 * dt), (1.1 * dt) / angle),
      left < 1.5 ? Math.min(1, (2.5 * dt) / Math.max(left, dt)) : 0,
    );
    axis.crossVectors(now, above);
    if (axis.lengthSq() < 1e-8) axis.set(1, 0, 0).applyQuaternion(from);
    from.premultiply(to.setFromAxisAngle(axis.normalize(), angle * share));
  }
  f.q = from.normalize().toArray();
}
const [now, above, landing, axis] = Array.from(
  { length: 4 },
  () => new THREE.Vector3(),
);

// remember free standing spots, at least 1.5 m apart, for "unstuck"
/**
 * @param {boolean} grounded
 * @param {number} dt
 */
function rememberSpot(grounded, dt) {
  sinceTrail += dt;
  if (sinceTrail <= 0.25 || state.tween || !grounded) return;
  if (!free()) return;
  sinceTrail = 0;
  const last = trail[trail.length - 1];
  const moved =
    !last ||
    Math.hypot(last.x - player.x, last.z - player.z) > 1.5 ||
    Math.abs(last.y - player.y) > 1;
  if (moved) {
    trail.push({ x: player.x, y: player.y, z: player.z });
    if (trail.length > 24) trail.shift();
  }
}

/**
 * @param {any} input
 * @param {number} dt
 */
export function movePlayer(input, dt) {
  bendKnees(dt);
  look(input, dt);
  if (state.flight) {
    player.yaw += input.turn * 2.6 * dt;
    return fly(dt);
  }
  lean();
  const { p, q } = stance,
    g = gravityAt(...toSpace(p, player.x, player.y, player.z));
  pull = -turnBack(q, turnBack(p.q, g))[1];
  const { gap, slide: down } = support();
  const grounded = gap <= 0.01 && !down;
  if (state.sitting) {
    // a push of any key gets you up again
    if (input.forward || input.strafe || keys[" "]) standUp();
    else return;
  }
  if (keys[" "] && grounded) player.vy = JUMP_SPEED;
  if (state.tween) travel(dt);
  else walk(input, grounded, dt);
  // move in small sub-steps so fast movement cannot pass through things
  const distance = Math.hypot(player.vx, player.vz) * dt;
  const steps = state.tween
    ? 1
    : Math.min(8, Math.max(1, Math.ceil(distance / 0.15)));
  for (let i = 0; i < steps; i++) {
    const h = dt / steps;
    if (!state.tween) slide(h);
    settleHeight(h);
  }
  state.stepOff *= Math.exp(-10 * dt);
  // lost in space or under the ground: back to the start
  if (support().gap > 400 || !Number.isFinite(player.y)) put(START);
  rememberSpot(grounded, dt);
}
function standUp() {
  const seat = state.sitting;
  state.sitting = null;
  if (seat) put({ ...player, ...seat.before, pitch: player.pitch });
}
