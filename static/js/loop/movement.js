// @ts-check
// Moves the player: travel to an item, walking, jumping and collision.
import {
  ACCEL,
  AIR_CAP,
  BODY_HEIGHT,
  FRICTION,
  GRAVITY,
  JUMP_SPEED,
  MAX_PITCH,
  OCEAN_Y,
  SPEED,
  START,
  STEP_HEIGHT,
} from "../core/config.js";
import { state } from "../core/state.js";
import { keys } from "../player/keyboard.js";
import {
  ceilingAt,
  free,
  groundAt,
  player,
  trail,
  unembed,
} from "../player/physics.js";
import { stick } from "../player/touch.js";
import { baseAt } from "../world/halls.js";
import { TOO_STEEP, uphill } from "../world/island.js";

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
  const [x, z] = [player.x, player.z];
  player.x += player.vx * h;
  player.z += player.vz * h;
  // a cliff is felt an arm's length ahead, so the view stays out of the rock
  const fast = Math.hypot(player.vx, player.vz) || 1,
    ahead = 0.55 / fast;
  const wallAhead =
    baseAt(player.x + player.vx * ahead, player.z + player.vz * ahead) >
    player.y + STEP_HEIGHT + 0.4;
  if (wallAhead || baseAt(player.x, player.z) > player.y + 0.01) {
    const [dx, dz] = uphill(player.x, player.z),
      steep = Math.hypot(dx, dz);
    if (steep > TOO_STEEP) {
      // a cliff: go along it, not up it
      const into = (player.vx * dx + player.vz * dz) / steep;
      Object.assign(player, { x, z });
      if (into > 0) {
        player.vx -= (into * dx) / steep;
        player.vz -= (into * dz) / steep;
      }
    }
  }
  const push = unembed();
  if (!push) return;
  const length = Math.hypot(push[0], push[1]);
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
  const floor = groundAt(player.x, player.z, player.y);
  const drop = player.y - floor;
  // down a step or kerb: stay on the floor instead of dropping
  if (state.wasGrounded && player.vy <= 0 && drop > 0 && drop <= STEP_HEIGHT) {
    state.stepOff += drop;
    player.y = floor;
  }
  const rise = floor - player.y;
  // stepped up: let the eye catch up smoothly
  if (rise > 0.02 && player.vy <= 0) state.stepOff -= rise;
  player.vy -= GRAVITY * h;
  const previous = player.y;
  player.y = Math.max(floor, player.y + player.vy * h);
  if (player.vy > 0) {
    const ceiling = ceilingAt(previous);
    if (player.y + BODY_HEIGHT > ceiling) {
      player.y = ceiling - BODY_HEIGHT;
      player.vy = 0;
    }
  }
  if (player.y === floor) player.vy = 0;
  state.wasGrounded = player.y <= floor + 0.01 && player.vy <= 0;
}

// remember free standing spots, at least 1.5 m apart, for "unstuck"
/**
 * @param {boolean} grounded
 * @param {number} dt
 */
function rememberSpot(grounded, dt) {
  sinceTrail += dt;
  if (sinceTrail <= 0.25 || state.tween || !grounded) return;
  if (!free(player.x, player.z)) return;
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
  look(input, dt);
  const ground = groundAt(player.x, player.z, player.y);
  const grounded = player.y <= ground + 0.01;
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
  if (player.y < OCEAN_Y - 4) Object.assign(player, START); // fell in the sea
  rememberSpot(grounded, dt);
}
