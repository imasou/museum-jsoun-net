// @ts-check
// Your own lower body: a straight matte white cylinder, a bit thinner than you and a
// third of your height, seen when you look down. It is lit like everything
// else but casts and receives no shadow, and only this window has it.
import * as THREE from "three";
import { BODY_HEIGHT, BODY_RADIUS } from "../core/config.js";
import { turnBy } from "../core/planets.js";
import { withYou } from "../world/place.js";
import { state } from "../core/state.js";
import { player, stance } from "./physics.js";

const HEIGHT = BODY_HEIGHT / 3;
const RADIUS = BODY_RADIUS * 0.7; // a bit thinner than the body
const feet = new THREE.Mesh(
  new THREE.CylinderGeometry(RADIUS, RADIUS, HEIGHT, 32),
  new THREE.MeshLambertMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.5, // see-through, so the floor shows
    depthWrite: false,
  }),
);
feet.castShadow = false;
feet.receiveShadow = false;
feet.frustumCulled = false;
withYou.add(feet);

export function moveFeet() {
  const [x, y, z] = turnBy(stance.q, [0, HEIGHT / 2, 0]);
  feet.position.set(player.x + x, player.y + y, player.z + z);
  feet.quaternion.fromArray(stance.q);
  feet.visible = !state.sitting;
}
