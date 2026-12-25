// @ts-check
// The player's body: which way is up for it, collision, ground and ceiling.
import {
  BODY_HEIGHT,
  BODY_RADIUS,
  EYE_HEIGHT,
  FLOOR_HEIGHT,
  GROUND_RADIUS,
  START,
  STEP_HEIGHT,
} from "../core/config.js";
import * as THREE from "three";
import {
  above,
  frameAt,
  groundNormal,
  turnBack,
  turnBy,
} from "../core/planets.js";
import { beside, castles, edgeOf, isCircle, props } from "../world/bumps.js";
import { rooms } from "../world/halls.js";

import { withYou } from "../world/place.js";
import { state } from "../core/state.js";
/** @typedef {import("../core/planets.js").Vec} Vec */
/** @typedef {import("../core/planets.js").Quat} Quat */
/** @typedef {import("../world/bumps.js").Solid} Solid */

// ---- player --------------------------------------------------------------------------
/** x, y, z: your feet in the world. The angles and speeds are measured from the
 * way up where you stand (`stance.q`), so on level ground they are the world's. */
export const player = { ...START };
/**
 * @type {any[]}
 */
export const trail = []; // recent spots you stood on freely, for unstuck
export let inspect = { x: 0, y: EYE_HEIGHT, z: 0, yaw: 0, pitch: 0 };

/** how you stand: your planet, and the turn from upright to your way up */
export const stance = {
  ...frameAt(player.x, player.y, player.z),
  at: /** @type {Vec} */ ([player.x, player.y, player.z]),
};
export const wrap = (/** @type {number} */ a) =>
  ((((a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
/** lean with the ground. What was straight ahead stays straight ahead, unless
 * you were put somewhere else altogether. In the air you keep your speed as space
 * has it; on the ground your feet turn it along with you. */
export function lean() {
  const { x, y, z } = player,
    was = stance.q,
    [a, b, c] = stance.at;
  const moved = Math.hypot(x - a, y - b, z - c);
  const put = moved > 50;
  Object.assign(stance, frameAt(x, y, z, put ? undefined : stance.p));
  stance.at = [x, y, z];
  if (put || moved === 0) return;
  const ahead = turnBack(
    stance.q,
    turnBy(was, [-Math.sin(player.yaw), 0, -Math.cos(player.yaw)]),
  );
  const turned = wrap(Math.atan2(-ahead[0], -ahead[2]) - player.yaw);
  if (!state.wasGrounded) {
    const v = turnBy(was, [player.vx, player.vy, player.vz]);
    [player.vx, player.vy, player.vz] = turnBack(stance.q, v);
  }
  if (Math.abs(turned) < 1e-7) return;
  player.yaw += turned;
  if (!state.wasGrounded) return;
  const [s, k] = [Math.sin(turned), Math.cos(turned)],
    { vx, vz } = player;
  player.vx = vx * k + vz * s;
  player.vz = vz * k - vx * s;
}
/** move along your own axes */
export function shift(
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
) {
  const [a, b, c] = stance.level ? [x, y, z] : turnBy(stance.q, [x, y, z]);
  player.x += a;
  player.y += b;
  player.z += c;
}

// an invisible capsule that only casts the player's shadow (matches peer capsule)
const CAPSULE_LENGTH = BODY_HEIGHT - 2 * BODY_RADIUS; // 1.3
export const body = new THREE.Mesh(
  new THREE.CapsuleGeometry(BODY_RADIUS, CAPSULE_LENGTH, 6, 16),
  new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  }),
);
body.castShadow = true;
withYou.add(body);

/** everything near you, or near another place: solids, where you are among them,
 * and the way back out
 * @param {(list: Solid[], x: number, y: number, z: number, q: Quat) => void} visit */
function near(visit, { x, y, z } = player, { p } = stance) {
  if (y > p.y && Math.hypot(x - p.x, z - p.z) < p.wide)
    visit(castles[p.i], x, y, z, UPRIGHT);
  for (const o of props[p.i]) {
    const d = /** @type {Vec} */ ([x - o.at[0], y - o.at[1], z - o.at[2]]);
    if (Math.hypot(...d) > o.reach + 3) continue;
    visit(o.solids, ...turnBack(o.q, d), o.q);
  }
}
const UPRIGHT = /** @type {Quat} */ ([0, 0, 0, 1]);

/** would the body overlap anything that is in the way at its height? */
export function free() {
  let clear = true;
  near((list, x, y, z) => {
    clear &&= !list.some(
      (o) =>
        o.on &&
        o.y1 > y + STEP_HEIGHT &&
        o.y0 < y + BODY_HEIGHT - 0.01 &&
        beside(o, x, z) < BODY_RADIUS - 1e-4, // touching is not in the way
    );
  });
  return clear;
}
/** would the body touch the ground or anything on planet p there, or come closer
 * than `room` to it? */
export function touching(
  /** @type {import("../core/planets.js").Planet} */ p,
  /** @type {Vec} */ [x, y, z],
  room = 0,
) {
  if (above(p, x, y, z) < room) return true;
  let hit = false;
  const visit = (
    /** @type {Solid[]} */ list,
    /** @type {number} */ u,
    /** @type {number} */ v,
    /** @type {number} */ w,
  ) => {
    hit ||= list.some(
      (o) =>
        o.on &&
        o.y1 > v - room &&
        o.y0 < v + BODY_HEIGHT + room &&
        beside(o, u, w) < BODY_RADIUS + room,
    );
  };
  near(visit, { ...player, x, y, z }, { ...stance, p });
  return hit;
}
/** the way out of one solid, as a step in x and z @returns {[number, number] | null} */
function wayOut(
  /** @type {Solid} */ o,
  /** @type {number} */ x,
  /** @type {number} */ z,
) {
  if (isCircle(o)) {
    const [dx, dz] = [x - o.cx, z - o.cz],
      d = Math.hypot(dx, dz),
      m = o.r + BODY_RADIUS;
    if (d >= m) return null;
    return d > 1e-4 ? [(dx / d) * (m - d), (dz / d) * (m - d)] : [0, m];
  }
  if (o.ring) {
    if (beside(o, x, z) >= BODY_RADIUS) return null;
    const { far, ex, ez, inside } = edgeOf(o.ring, x, z),
      m = (inside ? far + BODY_RADIUS : BODY_RADIUS - far) / (far || 1),
      s = inside ? -m : m;
    return [(x - ex) * s, (z - ez) * s];
  }
  const dx = x - Math.min(Math.max(x, o.x0), o.x1),
    dz = z - Math.min(Math.max(z, o.z0), o.z1),
    d = Math.hypot(dx, dz);
  if (d >= BODY_RADIUS) return null;
  if (d > 1e-4)
    return [(dx / d) * (BODY_RADIUS - d), (dz / d) * (BODY_RADIUS - d)];
  // the centre is inside the box: leave by the nearest face
  const [l, r, t, b] = [x - o.x0, o.x1 - x, z - o.z0, o.z1 - z],
    m = Math.min(l, r, t, b);
  if (m === l) return [-(l + BODY_RADIUS), 0];
  if (m === r) return [r + BODY_RADIUS, 0];
  return m === t ? [0, -(t + BODY_RADIUS)] : [0, b + BODY_RADIUS];
}
/** out of anything at the height of your body; how far you were pushed, along your own axes */
export function unembed() {
  let [px, pz] = [0, 0];
  near((list, x, y, z, q) => {
    let [tx, tz] = [0, 0];
    for (let n = 0; n < 4; n++) {
      let moved = false;
      for (const o of list) {
        if (!o.on || o.y1 <= y + STEP_HEIGHT || o.y0 >= y + BODY_HEIGHT - 0.01)
          continue;
        const way = wayOut(o, x + tx, z + tz);
        if (!way) continue;
        tx += way[0];
        tz += way[1];
        moved = true;
      }
      if (!moved) break;
    }
    if (!tx && !tz) return;
    const out = turnBack(stance.q, turnBy(q, [tx, 0, tz]));
    px += out[0];
    pz += out[2];
  });
  if (!px && !pz) return null;
  shift(px, 0, pz);
  return [px, pz];
}
/** how far your feet are above the lowest underside over your head */
export function headroom() {
  let least = Infinity;
  near((list, x, y, z) => {
    for (const o of list)
      if (
        o.on &&
        o.y0 >= y + BODY_HEIGHT - 0.05 &&
        o.y0 - y < least &&
        beside(o, x, z) < BODY_RADIUS
      )
        least = o.y0 - y;
  });
  return least - BODY_HEIGHT;
}
const STEEP = 0.72; // how far the ground must face up to hold you: about 44 degrees
/**
 * What is under your feet: how far down it is (less than 0 for a step up), and
 * if it is too steep to stand on, which way you slide.
 * @returns {{ gap: number, slide: [number, number] | null }} */
export function support() {
  const { x, y, z } = player,
    { p, q } = stance;
  /** @type {{ gap: number, slide: [number, number] | null }} */
  const best = { gap: above(p, x, y, z), slide: null };
  if (!stance.level) {
    const facing = turnBack(q, groundNormal(p, [x, y, z]));
    if (facing[1] < STEEP) best.slide = [facing[0], facing[2]];
  }
  near((list, u, v, w, way) => {
    for (const o of list) {
      const gap = v - o.y1;
      if (!o.on || gap < -STEP_HEIGHT - 0.01 || gap >= best.gap) continue;
      if (beside(o, u, w) >= GROUND_RADIUS) continue;
      best.gap = gap;
      best.slide = null;
      if (!o.slip) continue;
      const out = [u - (o.x0 + o.x1) / 2, w - (o.z0 + o.z1) / 2],
        long = Math.hypot(...out) || 1;
      const s = turnBack(q, turnBy(way, [out[0] / long, 0, out[1] / long]));
      best.slide = [s[0], s[2]];
    }
  });
  return best;
}
// the floor you are on (an index into ROOMS), or -1 outside
export const roomOf = () => {
  const { x, y, z } = player;
  return rooms.findIndex(
    (r) =>
      r &&
      x > r.x0 &&
      x < r.x1 &&
      z > r.z0 &&
      z < r.z1 &&
      y > r.y - 0.6 &&
      y < r.y + FLOOR_HEIGHT - 0.6,
  );
};
/** put the player somewhere, standing still @param {{ x: number, y: number, z: number, yaw?: number, pitch?: number }} to */
export function put(to) {
  Object.assign(player, { yaw: 0, pitch: 0 }, to, { vx: 0, vy: 0, vz: 0 });
  stance.at = [1e9, 0, 0];
  lean();
}
