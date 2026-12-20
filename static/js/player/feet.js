// @ts-check
// Your own lower body: a straight matte white cylinder, a bit thinner than you and a
// third of your height, seen when you look down. It is lit like everything
// else but casts and receives no shadow, and only this window has it.
import * as THREE from "three";
import { BODY_HEIGHT, BODY_RADIUS } from "../core/config.js";
import { scene } from "../core/renderer.js";
import { player } from "./physics.js";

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
scene.add(feet);

export function moveFeet() {
  feet.position.set(player.x, player.y + HEIGHT / 2, player.z);
}
