// @ts-check
// Keep looking at an item and you walk over to it, so that you are there three
// seconds after you began to look. A far one you set off for earlier. Any key, a
// jump or looking away stops it.
import { EYE_HEIGHT, GRIP, IS_TOUCH, SPEED, settings } from "../core/config.js";
import { gravityAt } from "../core/orbit.js";
import { toSpace } from "../core/planets.js";
import { state } from "../core/state.js";
import { keys } from "../player/keyboard.js";
import { locked } from "../player/mouse.js";
import { player, stance, wrap } from "../player/physics.js";
import { routeTo } from "../player/route.js";
import { watched } from "../ui/aim.js";
import { carrying } from "../ui/carry.js";

/** @typedef {{ forward: any, strafe: any, turn: any, tilt: any }} Input */
const LOOK = 3, // seconds of looking until you are there
  SURE = 0.6, // at least so long, or a glance would set you off
  AWAY = 0.3, // looking elsewhere for so long is looking away
  PULL = 0.3, // radians: turn so far away from it on the way and you stop
  PICK_UP = 0.3; // seconds lost getting to full speed and braking

/** what you are looking at, for how long, and how long you have been looking away
 * @type {{ item: any, time: number, away: number, route: ReturnType<typeof routeTo> | undefined }} */
const gaze = { item: null, time: 0, away: 0, route: undefined };
/** the way you are walking, up to which corner, and since when
 * @type {{ corners: [number, number][], next: number, grip: number, left: number, was: { yaw: number, pitch: number } } | null} */
let walk = null;

/** where the item is from your eyes */
function bearing(
  /** @type {{ middle: { x: number, y: number, z: number } }} */ { middle },
) {
  const x = middle.x - player.x,
    y = middle.y - player.y - EYE_HEIGHT,
    z = middle.z - player.z;
  return { yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, Math.hypot(x, z)) };
}
/** keep count of what you look at */
function watch(/** @type {number} */ dt) {
  const item = watched();
  if (item && item === gaze.item) {
    gaze.time += dt;
    gaze.away = 0;
    return;
  }
  gaze.away += dt;
  if (gaze.item && gaze.away < AWAY) return;
  Object.assign(gaze, { item, time: 0, away: 0, route: undefined });
}
/** set off, if it is time to */
function setOff() {
  if (walk || gaze.time < SURE || gaze.route === null) return;
  // it is worked out once for every look
  gaze.route ??= routeTo(gaze.item);
  if (!gaze.route) return;
  const { corners, long } = gaze.route,
    needs = long / SPEED + PICK_UP;
  if (gaze.time < LOOK - needs) return;
  // as hard as your shoes can brake here (movement.js)
  const { x, y, z } = player,
    grip = GRIP * Math.hypot(...gravityAt(...toSpace(stance.p, x, y, z)));
  walk = { corners, grip, next: 1, left: needs + 1.5, was: bearing(gaze.item) };
  gaze.route = null; // and walked once
}
/** turn towards the item, and with it as you pass; says how far off you look
 * @param {{ yaw: number, pitch: number }} was @param {number} dt */
function face(was, dt) {
  const now = bearing(gaze.item),
    k = 1 - Math.exp(-4 * dt);
  player.yaw += wrap(now.yaw - was.yaw);
  player.pitch += now.pitch - was.pitch;
  Object.assign(was, now);
  const [yaw, pitch] = [wrap(now.yaw - player.yaw), now.pitch - player.pitch];
  player.yaw += yaw * k;
  player.pitch += pitch * k;
  return Math.hypot(yaw * Math.cos(pitch), pitch);
}
/** the push that takes you along the way @param {Input} input @param {number} dt */
function follow(input, dt) {
  if (!walk) return input;
  const { corners } = walk,
    speed = Math.hypot(player.vx, player.vz),
    brake = (speed * speed) / (2 * walk.grip);
  let [dx, dz] = [0, 0];
  for (; walk.next < corners.length; walk.next++) {
    const [x, z] = corners[walk.next];
    [dx, dz] = [x - player.x, z - player.z];
    const last = walk.next === corners.length - 1;
    if (Math.hypot(dx, dz) > (last ? brake + 0.08 : 0.2)) break;
  }
  walk.left -= dt;
  const off = face(walk.was, dt),
    there = walk.next === corners.length;
  // you turned away, or stand still in front of it and look at it
  if (off > PULL || walk.left < 0 || (there && speed < 0.05 && off < 0.004)) {
    walk = null;
    return input;
  }
  if (there) return input;
  const [s, c] = [Math.sin(player.yaw), Math.cos(player.yaw)];
  return { ...input, forward: -dx * s - dz * c, strafe: dx * c - dz * s };
}

/** what you ask for this frame, or what looking at an item does if that is nothing
 * @param {Input} input @param {boolean} reading @param {number} dt */
export function approach(input, reading, dt) {
  const { forward, strafe, turn, tilt } = input;
  const busy =
    forward || strafe || turn || tilt || keys[" "] || reading || carrying();
  if (
    busy ||
    !settings.approach ||
    !(locked() || IS_TOUCH) ||
    state.tween ||
    state.flight ||
    state.sitting ||
    !state.wasGrounded
  ) {
    walk = null;
    Object.assign(gaze, { item: null, time: 0, away: 0, route: undefined });
    return input;
  }
  // what stands in between on the way doesn't matter
  if (!walk) watch(dt);
  if (gaze.item) setOff();
  return follow(input, dt);
}
