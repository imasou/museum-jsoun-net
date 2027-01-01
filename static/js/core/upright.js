// @ts-check
// How a shown way up follows the real one, so that a sudden change is a turn.
import * as THREE from "three";

const axis = new THREE.Vector3();
/** @param {THREE.Vector3} shown @param {THREE.Vector3} up @param {number} dt */
export function follow(shown, up, dt) {
  const angle = shown.angleTo(up),
    turn = Math.min(angle * (1 - Math.exp(-9 * dt)), 4 * dt);
  axis.crossVectors(shown, up);
  if (axis.lengthSq() > 1e-12)
    shown.applyAxisAngle(axis.normalize(), turn).normalize();
}
