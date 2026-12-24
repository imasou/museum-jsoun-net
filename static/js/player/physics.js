// @ts-check
// The player's body: collision, ground and ceiling.
import { SITES } from "../world/sites.js";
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
import { scene } from "../core/renderer.js";
import {
  HALL_INNER,
  baseAt,
  floorIndex,
  isCircle,
  solids,
  storeys,
} from "../world/halls.js";

// ---- player --------------------------------------------------------------------------
export const player = { ...START };
/**
 * @type {any[]}
 */
export const trail = []; // recent spots you stood on freely, for unstuck
export let inspect = { x: 0, y: EYE_HEIGHT, z: 0, yaw: 0, pitch: 0 };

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
scene.add(body);

/**
 * @param {number} x
 * @param {number} z
 */
function blocked(x, z) {
  // would a capsule at (x, z) overlap anything that is in the way at its body height?
  const lo = player.y + STEP_HEIGHT,
    hi = player.y + BODY_HEIGHT - 0.01;
  for (const o of solids) {
    if (o.on === false || o.y1 <= lo || o.y0 >= hi) continue;
    if (isCircle(o)) {
      if (Math.hypot(x - o.cx, z - o.cz) < o.r + BODY_RADIUS) return true;
      continue;
    }
    const dx = Math.max(o.x0 - x, 0, x - o.x1),
      dz = Math.max(o.z0 - z, 0, z - o.z1);
    if (dx * dx + dz * dz < BODY_RADIUS * BODY_RADIUS) return true;
  }
  return false;
}
export const free = (/** @type {number} */ x, /** @type {number} */ z) =>
  !blocked(x, z);
/**
 * @param {number} x
 * @param {number} z
 * @param {number} y
 */
export function unembedAt(x, z, y) {
  // push the point (x, z) out of anything at the body height of a body with feet y; returns how far you were pushed
  let tx = 0,
    tz = 0;
  for (let n = 0; n < 4; n++) {
    let moved = false;
    const lo = y + STEP_HEIGHT,
      hi = y + BODY_HEIGHT - 0.01;
    for (const o of solids) {
      if (o.on === false || o.y1 <= lo || o.y0 >= hi) continue;
      let nx = 0,
        nz = 0;
      if (isCircle(o)) {
        const dx = x - o.cx,
          dz = z - o.cz,
          d = Math.hypot(dx, dz),
          m = o.r + BODY_RADIUS;
        if (d >= m) continue;
        if (d > 1e-4) {
          nx = (dx / d) * (m - d);
          nz = (dz / d) * (m - d);
        } else nz = m;
      } else {
        const cx = Math.min(Math.max(x, o.x0), o.x1),
          cz = Math.min(Math.max(z, o.z0), o.z1);
        const dx = x - cx,
          dz = z - cz,
          d2 = dx * dx + dz * dz;
        if (d2 >= BODY_RADIUS * BODY_RADIUS) continue;
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2);
          nx = (dx / d) * (BODY_RADIUS - d);
          nz = (dz / d) * (BODY_RADIUS - d);
        } else {
          // the centre is inside the box: leave by the nearest face
          const l = x - o.x0,
            r = o.x1 - x,
            t = z - o.z0,
            b = o.z1 - z,
            m = Math.min(l, r, t, b);
          if (m === l) nx = -(l + BODY_RADIUS);
          else if (m === r) nx = r + BODY_RADIUS;
          else if (m === t) nz = -(t + BODY_RADIUS);
          else nz = b + BODY_RADIUS;
        }
      }
      x += nx;
      z += nz;
      tx += nx;
      tz += nz;
      moved = true;
    }
    if (!moved) break;
  }
  return tx || tz ? [tx, tz] : null;
}
export function unembed() {
  const push = unembedAt(player.x, player.z, player.y);
  if (push) {
    player.x += push[0];
    player.z += push[1];
  }
  return push;
}
/**
 * @param {number} y
 */
export function ceilingAt(y) {
  // the lowest underside above a head at feet height y that your circle is under
  let c = Infinity;
  for (const o of solids) {
    if (o.on === false || o.y0 < y + BODY_HEIGHT - 0.05 || o.y0 >= c) continue;
    const near = isCircle(o)
      ? Math.hypot(player.x - o.cx, player.z - o.cz) < o.r + BODY_RADIUS
      : (() => {
          const dx = Math.max(o.x0 - player.x, 0, player.x - o.x1),
            dz = Math.max(o.z0 - player.z, 0, player.z - o.z1);
          return dx * dx + dz * dz < BODY_RADIUS * BODY_RADIUS;
        })();
    if (near) c = o.y0;
  }
  return c;
}
/**
 * @param {number} x
 * @param {number} z
 * @param {number} y
 */
export function groundAt(x, z, y) {
  // the highest thing you could stand on: anything whose top is within a step of your feet and under your feet's circle
  let h = baseAt(x, z);
  const reach = y + STEP_HEIGHT + 0.01;
  for (const o of solids) {
    if (o.on === false || o.y1 > reach || o.y1 <= h) continue;
    let near;
    if (isCircle(o))
      near = Math.hypot(x - o.cx, z - o.cz) < o.r + GROUND_RADIUS;
    else {
      const dx = Math.max(o.x0 - x, 0, x - o.x1),
        dz = Math.max(o.z0 - z, 0, z - o.z1);
      near = dx * dx + dz * dz < GROUND_RADIUS * GROUND_RADIUS;
    }
    if (near) h = o.y1;
  }
  return h;
}
// the floor you are on (an index into ROOMS), or -1 outside; on the stairs it
// is whichever floor your feet are nearer
export const roomOf = () => {
  for (const [b, site] of SITES.entries()) {
    const inside =
      Math.abs(player.x - site.x) < HALL_INNER - 0.3 &&
      Math.abs(player.z - site.z) < HALL_INNER - 0.3;
    if (!inside) continue;
    const w = Math.round((player.y - site.y) / FLOOR_HEIGHT);
    return w >= 0 && w < storeys(b) ? floorIndex(b, w) : -1;
  }
  return -1;
};
export const wrap = (/** @type {number} */ a) =>
  ((((a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
