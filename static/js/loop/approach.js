// @ts-check
// Keep looking at an item and you walk over to it, so that you are there three
// seconds after you began to look. A far one you set off for earlier. Any key, a
// jump or looking away stops it. The item you are reading you walk to at once.
import {
  EYE_HEIGHT,
  GRIP,
  IS_TOUCH,
  REDUCED_MOTION,
  SPEED,
  settings,
} from "../core/config.js";
import { gravityAt } from "../core/orbit.js";
import { toSpace } from "../core/planets.js";
import { state } from "../core/state.js";
import { keys } from "../player/keyboard.js";
import { locked } from "../player/mouse.js";
import { player, put, roomOf, stance, wrap } from "../player/physics.js";
import { insideCastle, routeThrough, routeTo } from "../player/route.js";
import { watched } from "../ui/aim.js";
import { ROOMS } from "../../data.js";
import { rooms } from "../world/halls.js";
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
 * @type {{ corners: [number, number][], next: number, grip: number, left: number, pull: number, yaw: number, was: { yaw: number, pitch: number } } | null} */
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
  start(corners, needs, PULL);
  gaze.route = null; // and walked once
}
/** @param {[number, number][]} corners @param {number} needs seconds @param {number} pull */
function start(corners, needs, pull) {
  // as hard as your shoes can brake here (movement.js)
  const { x, y, z } = player,
    grip = GRIP * Math.hypot(...gravityAt(...toSpace(stance.p, x, y, z)));
  const was = bearing(gaze.item);
  walk = {
    corners,
    grip,
    next: 1,
    left: needs + 1.5,
    pull,
    yaw: player.yaw,
    was,
  };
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
/** turn to where you are going @param {{ yaw: number, pitch: number }} was
 * @param {number} dx @param {number} dz @param {number} dt */
function faceAhead(was, dx, dz, dt) {
  const k = 1 - Math.exp(-6 * dt);
  if (dx || dz) player.yaw += wrap(Math.atan2(-dx, -dz) - player.yaw) * k;
  player.pitch -= player.pitch * k;
  Object.assign(was, bearing(gaze.item));
  return 0;
}
const TURN = 2; // m/s: how fast you take a corner
/** how fast to be at a corner that lies (dx, dz) away */
function paceAt(
  /** @type {[number, number][]} */ corners,
  k = 0,
  dx = 0,
  dz = 0,
) {
  if (k + 1 >= corners.length) return 0;
  const [u, v] = [
      corners[k + 1][0] - corners[k][0],
      corners[k + 1][1] - corners[k][1],
    ],
    along = (u * dx + v * dz) / (Math.hypot(u, v) * Math.hypot(dx, dz) || 1);
  return along > 0.92 ? SPEED : TURN;
}
/** the push that takes you along the way @param {Input} input @param {number} dt */
function follow(input, dt) {
  if (!walk) return input;
  const { corners } = walk,
    speed = Math.hypot(player.vx, player.vz);
  let [dx, dz] = [0, 0];
  for (; walk.next < corners.length; walk.next++) {
    const [x, z] = corners[walk.next];
    [dx, dz] = [x - player.x, z - player.z];
    if (Math.hypot(dx, dz) > 0.2) break;
  }
  // let yourself be braked for the next corner, or the end
  const pace = paceAt(corners, walk.next, dx, dz),
    brake = (speed * speed - pace * pace) / (2 * walk.grip),
    slow = speed > pace && brake > Math.hypot(dx, dz) - 0.12;
  walk.left -= dt;
  const there = walk.next === corners.length,
    // on the way there from another room you look where you go
    off =
      gaze.item.roomIndex === roomOf()
        ? face(walk.was, dt)
        : faceAhead(walk.was, dx, dz, dt);
  walk.yaw = player.yaw;
  // you turned away, or stand still in front of it and look at it
  if (
    off > walk.pull ||
    walk.left < 0 ||
    (there && speed < 0.05 && off < 0.004)
  ) {
    walk = null;
    return input;
  }
  if (there || slow) return input;
  const [s, c] = [Math.sin(player.yaw), Math.cos(player.yaw)];
  return { ...input, forward: -dx * s - dz * c, strafe: dx * c - dz * s };
}

/** the item you were last on your way to while reading @type {any} */
let read = null,
  tries = 0; // how often the way was looked for again
/** find the way to an item and set off @param {any} item */
function plan(item) {
  read = item;
  Object.assign(gaze, { item, time: 0, away: 0, route: null });
  const near = item.roomIndex === roomOf(),
    find = near ? routeTo : routeThrough,
    route = REDUCED_MOTION ? null : find(item);
  const { corners, long } = route ?? { corners: [], long: 0 };
  if (
    !route &&
    (!near || Math.hypot(item.px - player.x, item.pz - player.z) > 2)
  ) {
    // shut in: start from the door, or if even that fails be there at once
    const again = !REDUCED_MOTION && tries++ < 2;
    put(
      again
        ? rooms[item.roomIndex].door
        : { x: item.sx, z: item.sz, y: item.lvl, yaw: item.yaw },
    );
    if (again) read = null;
  }
  start(corners, (long / SPEED) * 1.6 + PICK_UP, Infinity);
}
/** walk to what you are reading, wherever in this castle it is; from outside it
 * ui/card.js first brings you in @param {Input} input @param {number} dt */
function goAndRead(input, dt) {
  const item = state.current;
  if (!item || state.flight || !insideCastle(ROOMS[item.roomIndex].module)) {
    walk = read = null;
    return input;
  }
  if (state.sitting) return { ...input, forward: 1 }; // get up first
  if (item !== gaze.item) tries = 0;
  if (item !== read && state.wasGrounded) plan(item);
  // carried off the way, by somebody's blow say: look for it again
  if (!walk && item === read && item.roomIndex !== roomOf() && tries++ < 3)
    read = null;
  return follow(input, dt);
}
/** the card is closed while you are still on the way: go on, unless the view is moved */
const goingOn = () =>
  read && walk && Math.abs(wrap(player.yaw - walk.yaw)) < 0.01;

/** what you ask for this frame, or what looking at an item does if that is nothing
 * @param {Input} input @param {boolean} reading @param {number} dt */
export function approach(input, reading, dt) {
  const { forward, strafe, turn, tilt } = input;
  const asked = forward || strafe || turn || tilt || keys[" "];
  if (reading && !asked) return goAndRead(input, dt);
  if (goingOn() && !asked && !state.flight) return follow(input, dt);
  if (read) walk = null;
  read = null;
  const busy = asked || carrying();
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
