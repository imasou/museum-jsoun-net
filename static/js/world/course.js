// @ts-check
// Jump blocks, stairs and obstacles for movement.
import { block, slab, solid } from "./halls.js";
import * as THREE from "three";
import { blockMat } from "./materials.js";
import { scene } from "../core/renderer.js";

// jump blocks: 0.2 and 0.45 are walked up, the rest need a jump
[0.2, 0.45, 0.7, 1.0, 1.5, 2.2].forEach((h, k) =>
  slab(-10 + k * 4, 50, 2, 2, h),
);
// a straight flight of stairs (16 steps, 0.2 up, 0.4 along) to a platform, then a flight down the far side
// each flight is ONE mesh (a stepped profile pulled along x), so there are no seams between steps for light to leak through; the per-step boxes are only for collision
/**
 * @param {number} x0
 * @param {number} x1
 * @param {number} zStart
 * @param {any[]} tops
 * @param {number} run
 */
function flight(x0, x1, zStart, tops, run) {
  // tops[k] is the height of step k, which runs from zStart - k*run to zStart - (k+1)*run
  const u0 = -zStart,
    shape = new THREE.Shape(); // profile in (u = -z, height); it sinks 5 cm below the floor so nothing is coplanar with it
  shape.moveTo(u0, -0.05);
  tops.forEach((/** @type {any} */ t, /** @type {number} */ k) => {
    shape.lineTo(u0 + k * run, t);
    shape.lineTo(u0 + (k + 1) * run, t);
  });
  shape.lineTo(u0 + tops.length * run, -0.05);
  const m = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: x1 - x0, bevelEnabled: false }),
    blockMat,
  );
  m.rotation.y = Math.PI / 2;
  m.position.set(x0, 0, 0);
  m.castShadow = m.receiveShadow = true;
  scene.add(m);
  tops.forEach((/** @type {any} */ t, /** @type {number} */ k) =>
    solid(x0, zStart - (k + 1) * run, x1, zStart - k * run, 0, t),
  );
}
flight(
  -31.2,
  -28.8,
  44,
  Array.from({ length: 16 }, (_, k) => (k + 1) * 0.2),
  0.4,
);
flight(
  -31.2,
  -28.8,
  31,
  Array.from({ length: 15 }, (_, k) => 3.0 - k * 0.2),
  0.4,
); // 15 steps, 3.0 down to 0.2 (a 16th, 0.0 high, would sit exactly in the lawn's plane and flicker)
slab(-30, 34.3, 6, 6.6, 3.2);
// corners, a 1 m gap, a row of pillars, a three-sided alcove
slab(24, 40, 6, 0.6, 3);
slab(21.3, 42.5, 0.6, 5, 3);
slab(30, 36, 4, 0.6, 3);
slab(35, 36, 4, 0.6, 3);
for (let k = 0; k < 9; k++) slab(22 + k * 1.5, 30, 0.5, 0.5, 3);
slab(25.7, 23, 0.6, 4, 3);
slab(28.3, 23, 0.6, 4, 3);
slab(27, 21, 3.2, 0.6, 3);
// a low tunnel: 2.3 m clear (your head is 2.1 m: the eye sits 0.4 m below it, so the camera never touches the roof)
slab(12.4, 24, 0.4, 8, 2.3);
slab(15.6, 24, 0.4, 8, 2.3);
block(12.2, 20, 15.8, 28, 2.25, 2.7, blockMat); // the roof sinks 5 cm into the walls, so no seam lets light through
