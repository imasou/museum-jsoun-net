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
import { gravityAt } from "../core/orbit.js";
import { indoors, toSpace, turnBack } from "../core/planets.js";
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
import { fly, soar, turnFlight } from "./flight.js";

let sinceTrail = 0;
/** how hard you are pulled down where you are, in m/s^2: every planet has a say in
 * it, so you are a little lighter on the side that faces another one */
let pull = 0;
/** how hard you came down in the last step, in m/s */
let impact = 0;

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
    // up, turns you, stops you, and brakes you after somebody's blow. The harder
    // you land, the harder they grip at that moment.
    const go = forward || strafe ? SPEED * gait : 0,
      [x, z] = [wx * go - player.vx, wz * go - player.vz],
      need = Math.hypot(x, z),
      k = Math.min(1, (GRIP * (pull * dt + impact)) / (need || 1));
    impact = 0;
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
  let rise = player.vy * h - (pull * h * h) / 2;
  player.vy -= pull * h;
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
    impact = state.wasGrounded ? 0 : Math.max(0, -player.vy);
    player.vy = 0;
  }
  // too steep to stand on: no footing, only a slide downhill
  if (landed && down) {
    player.vx += down[0] * pull * h;
    player.vz += down[1] * pull * h;
  }
  state.wasGrounded = landed && !down;
}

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
  const { gap, slide: down } = support();
  const grounded = gap <= 0.01 && !down;
  feelPull(grounded, dt);
  if (state.sitting) {
    // a push of any key gets you up again
    if (input.forward || input.strafe || keys[" "]) standUp();
    else return;
  }
  if (keys[" "] && grounded) player.vy = JUMP_SPEED;
  if (!grounded) impact = 0;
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
  if (!state.wasGrounded) soar(support().gap);
}
/** What pulls sideways, the other planets, moves you only in the air: on the ground
 * your shoes hold. A castle has its own floors, and in there you fall straight down.
 * @param {boolean} grounded @param {number} dt */
function feelPull(grounded, dt) {
  const { p, q } = stance,
    { x, y, z } = player;
  const g = turnBack(q, turnBack(p.q, gravityAt(...toSpace(p, x, y, z))));
  pull = -g[1];
  if (grounded || state.tween || indoors(p, x - p.x, y - p.y, z - p.z)) return;
  player.vx += g[0] * dt;
  player.vz += g[2] * dt;
}
let blownAt = 0;
/** An impulse: it changes your speed by so much, whatever you were doing.
 * @param {{ vx: number, vz: number, vy: number }} push along the axes of someone upright */
export function shove({ vx, vy, vz }) {
  if (state.sitting) {
    if (vy <= 0) return; // the seat holds you, unless it is a blow
    standUp();
  }
  state.tween = null;
  if (vy > 0) {
    // Blows are half a second apart. If the page was frozen and gets several at
    // once, each still takes its course before the next, so they don't add up.
    const now = performance.now(),
      late = now - blownAt < 200;
    blownAt = now;
    for (let i = 0; late && i < 10; i++) movePlayer(still, 0.05);
  }
  if (state.flight) return turnFlight(state.flight, [vx, vy, vz]);
  player.vx += vx;
  player.vz += vz;
  // the ground takes a push downwards
  if (vy < 0 && state.wasGrounded) return;
  player.vy += vy;
  if (vy > 0) state.wasGrounded = false;
}
const still = { forward: 0, strafe: 0, turn: 0, tilt: 0 };
function standUp() {
  const seat = state.sitting;
  state.sitting = null;
  if (seat) put({ ...player, ...seat.before, pitch: player.pitch });
}
