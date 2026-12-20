// @ts-check
// Screen to scene mapping and the item being faced.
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

// the locus you are facing, if close enough
export function target() {
  const fx = -Math.sin(player.yaw),
    fz = -Math.cos(player.yaw);
  let best = null,
    score = 0.85;
  for (const l of loci) {
    const dx = l.px - player.x,
      dz = l.pz - player.z,
      d = Math.hypot(dx, dz);
    if (d > 6 || roomOf() !== l.roomIndex) continue;
    const c = (dx * fx + dz * fz) / d;
    if (c > score) {
      score = c;
      best = l;
    }
  }
  return best;
}
