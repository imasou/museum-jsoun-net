// @ts-check
// What goes round: the sails of the windmills and the wheel of the watermill.
import * as THREE from "three";
import { U_CLOUD } from "./clouds.js";
import { bake } from "./merge.js";
import { worlds } from "./place.js";

/** @type {{ hub: THREE.Object3D, rate: number }[]} */
const wheels = [];
/**
 * Hang some parts on an axle that points along z.
 * @param {number} planet @param {THREE.Mesh[]} parts round the axle
 * @param {{ foot: { at: number[], q: number[] }, axle: number[], round?: number, rate: number }} o
 *   foot: what it belongs to, axle: where that is, from the foot, rate: rad/s */
export function hang(planet, parts, { foot, axle, round = 0, rate }) {
  const stand = new THREE.Group(),
    arm = new THREE.Group(),
    hub = new THREE.Group();
  hub.add(...parts);
  hub.updateMatrixWorld(true);
  hub.add(
    ...bake(
      parts,
      Object.assign(() => 0.12),
      false,
    ),
  );
  hub.remove(...parts);
  for (const o of hub.children) o.castShadow = false;
  arm.position.fromArray(axle);
  arm.rotation.y = round;
  arm.add(hub);
  stand.position.fromArray(foot.at);
  stand.quaternion.fromArray(foot.q);
  stand.add(arm);
  worlds[planet].add(stand);
  wheels.push({ hub, rate });
}
/** the clock is shared, so everybody sees them stand the same way */
export function turnWheels() {
  const t = U_CLOUD.cloudTime.value;
  for (const { hub, rate } of wheels) hub.rotation.z = t * rate;
}
