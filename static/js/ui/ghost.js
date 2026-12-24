// @ts-check
// An object held up in front of you: the one being edited, or being carried.
import * as THREE from "three";
import { EYE_HEIGHT, REDUCED_MOTION } from "../core/config.js";
import { turnBy } from "../core/planets.js";
import { withYou } from "../world/place.js";
import { player, stance } from "../player/physics.js";
import { dark, makeObj } from "../world/items.js";
import { pageMat } from "../world/materials.js";

const SIZE = 0.6, // its longest side, in metres
  AHEAD = 1.5;
const holder = new THREE.Group();
holder.visible = false;
withYou.add(holder);
let aside = 0;

/** @param {THREE.Object3D} object */
function dispose(object) {
  object.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    if (o.material !== pageMat && o.material !== dark) o.material.dispose();
  });
}

export function dropGhost() {
  holder.children.forEach(dispose);
  holder.clear();
  holder.visible = false;
}

/**
 * @param {string} shape
 * @param {string} color
 * @param {number} [left] metres to the left of the middle, clear of a panel
 */
export function showGhost(shape, color, left = 0) {
  dropGhost();
  const object = makeObj(shape, color),
    bounds = new THREE.Box3().setFromObject(object),
    size = bounds.getSize(new THREE.Vector3()),
    scale = SIZE / Math.max(size.x, size.y, size.z),
    middle = bounds.getCenter(new THREE.Vector3());
  object.scale.setScalar(scale);
  // scaling happens about its own origin: bring its middle to the holder's
  object.position.sub(middle).multiplyScalar(scale);
  holder.add(object);
  holder.visible = true;
  aside = left;
}

/** keep it in front of you @param {number} dt */
export function moveGhost(dt) {
  if (!holder.visible) return;
  const [s, c] = [Math.sin(player.yaw), Math.cos(player.yaw)];
  const [x, y, z] = turnBy(stance.q, [
    -s * AHEAD - c * aside,
    EYE_HEIGHT - 0.15,
    -c * AHEAD + s * aside,
  ]);
  holder.position.set(player.x + x, player.y + y, player.z + z);
  spin = REDUCED_MOTION ? player.yaw : spin + dt * 0.8;
  holder.quaternion
    .setFromAxisAngle(UP, spin)
    .premultiply(lean.fromArray(stance.q));
}
const UP = new THREE.Vector3(0, 1, 0),
  lean = new THREE.Quaternion();
let spin = 0;
