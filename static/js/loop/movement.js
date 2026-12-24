// @ts-check
// Moves the player: travel to an item, walking, jumping and collision.
import {
  ACCEL,
  AIR_CAP,
  FRICTION,
  GRAVITY,
  JUMP_SPEED,
  MAX_PITCH,
  SPEED,
  START,
  STEP_HEIGHT,
} from "../core/config.js";
import { frameAt } from "../core/planets.js";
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
  tween.t = Math.min(1, tween.t + dt / 0.9);
  const e = tween.t * tween.t * (3 - 2 * tween.t);
  player.x = tween.x + (tween.b.sx - tween.x) * e;
  player.z = tween.z + (tween.b.sz - tween.z) * e;
  player.yaw = tween.yaw + tween.dy * e;
  player.pitch = tween.pitch + (tween.tp - tween.pitch) * e;
  player.vx = player.vz = 0;
  stance.at = [player.x, player.y, player.z];
  if (tween.t === 1) state.tween = null;
}

/**
 * @param {number} dt
 */
function applyFriction(dt) {
  const speed = Math.hypot(player.vx, player.vz);
  if (!speed) return;
  const lost = Math.max(speed, 1.5) * FRICTION * dt;
  const kept = Math.max(speed - lost, 0) / speed;
  player.vx *= kept;
  player.vz *= kept;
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
  const onGround = grounded && player.vy <= 0;
  if (onGround) applyFriction(dt);
  const cap = onGround ? SPEED * gait : AIR_CAP;
  const wanted = Math.max(cap - (player.vx * wx + player.vz * wz), 0);
  const add = Math.min(wanted, ACCEL * SPEED * dt);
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
  player.vy -= GRAVITY * h;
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
  if (landed) player.vy = 0;
  // too steep to stand on: no footing, only a slide downhill
  if (landed && down) {
    player.vx += down[0] * GRAVITY * h;
    player.vz += down[1] * GRAVITY * h;
  }
  state.wasGrounded = landed && !down;
}

const [from, to] = [new THREE.Quaternion(), new THREE.Quaternion()];
/** fly from one place to another in an arc (world/launch.js) @param {number} dt */
function fly(dt) {
  const f = state.flight;
  if (!f) return;
  f.t = Math.min(1, f.t + dt / f.time);
  const e = f.t * f.t * (3 - 2 * f.t),
    [a, b, c] = [(1 - e) ** 2, 2 * e * (1 - e), e * e];
  const at = (/** @type {number} */ k) =>
    a * f.from[k] + b * f.over[k] + c * f.to[k];
  Object.assign(player, { x: at(0), y: at(1), z: at(2) });
  Object.assign(player, { vx: 0, vy: 0, vz: 0 });
  player.yaw = f.yaw + f.turn * e;
  player.pitch += (0 - player.pitch) * Math.min(1, dt * 1.5);
  from.fromArray(f.q);
  to.fromArray(frameAt(f.to[0], f.to[1], f.to[2]).q);
  stance.q = /** @type {any} */ (from.slerp(to, e).toArray());
  stance.level = false;
  stance.at = [player.x, player.y, player.z];
  state.wasGrounded = false;
  if (f.t < 1) return;
  state.flight = null;
  put({ ...player, pitch: 0 });
}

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
  if (state.flight) return fly(dt);
  look(input, dt);
  lean();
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
