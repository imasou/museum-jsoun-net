// @ts-check
// Screen to scene mapping and the item being faced.
import { EYE_HEIGHT } from "../core/config.js";
import { post } from "../view/panini.js";
import * as THREE from "three";
import { player, roomOf } from "../player/physics.js";
import { loci } from "../world/halls.js";

// screen position -> where that point sits in the flat render (mirrors the shader below)
/**
 * @param {number} nx
 * @param {number} ny
 */
export function toSource(nx, ny) {
  const u = post.uniforms,
    d = u.d.value,
    A = d + 1;
  const X = ((nx + u.shift.value.x) * u.xe.value) / u.zoom.value,
    Y = ((ny + u.shift.value.y) * u.xe.value) / u.aspect.value / u.zoom.value;
  const phi =
    Math.atan2(X, A) +
    Math.asin(Math.max(-1, Math.min(1, (X * d) / Math.hypot(A, X))));
  const c = Math.cos(phi);
  return new THREE.Vector2(
    Math.tan(phi) / u.tm.value,
    (((Y * (d + c)) / A / c) * u.aspect.value) / u.tm.value,
  );
}

const SLACK = 0.09; // radians: a click this close beside an object still counts
/**
 * The item in this room that a ray points at: the first one it meets, or else
 * the one it only just misses.
 * @param {THREE.Raycaster} ray @param {number} [slack]
 */
export function pick(ray, slack = SLACK) {
  const here = roomOf();
  if (here < 0) return null;
  const near = loci.filter((l) => l.roomIndex === here);
  const hit = ray.intersectObjects(
    near.map((l) => l.g),
    true,
  )[0];
  if (hit) return hit.object.parent?.userData.locus ?? null;
  let best = null,
    least = slack;
  for (const l of near) {
    toItem.subVectors(l.middle, ray.ray.origin);
    if (toItem.length() > ray.far) continue;
    const off = toItem.angleTo(ray.ray.direction);
    if (off < least) {
      least = off;
      best = l;
    }
  }
  return best;
}
const toItem = new THREE.Vector3();

const REACH = 6; // metres
const sight = new THREE.Raycaster();

// Nothing under the crosshair, as when you walk up to a table looking straight
// ahead: the item in front of you, where a near one beats a far one behind it.
function facing() {
  const fx = -Math.sin(player.yaw),
    fz = -Math.cos(player.yaw),
    here = roomOf();
  let best = null,
    least = Infinity;
  for (const l of loci) {
    if (l.roomIndex !== here) continue;
    const dx = l.px - player.x,
      dz = l.pz - player.z,
      ahead = dx * fx + dz * fz,
      aside = Math.abs(dx * fz - dz * fx),
      d = Math.hypot(dx, dz);
    if (d > REACH || ahead < 0.85 * d) continue;
    const score = aside + ahead * 0.25;
    if (score < least) {
      least = score;
      best = l;
    }
  }
  return best;
}

/** look along the crosshair, so far */
function lookAlong(/** @type {number} */ far) {
  const { x, y, z, yaw, pitch } = player;
  sight.far = far;
  sight.ray.origin.set(x, y + EYE_HEIGHT, z);
  sight.ray.direction.set(
    -Math.sin(yaw) * Math.cos(pitch),
    Math.sin(pitch),
    -Math.cos(yaw) * Math.cos(pitch),
  );
  return sight;
}
/** the item under the crosshair, or else the one in front of you */
export const target = () => pick(lookAlong(REACH)) ?? facing();
/** the item you are looking straight at, from anywhere in the room */
export const watched = () => pick(lookAlong(40), 0.03);
