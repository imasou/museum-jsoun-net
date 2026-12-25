// @ts-check
// Your own lower body: a straight matte white cylinder, a bit thinner than you and a
// third of your height, seen when you look down. It is lit like everything
// else but casts and receives no shadow, and only this window has it. While you read
// something, the view is not in your eyes, and you see all of yourself.
import * as THREE from "three";
import {
  BODY_HEIGHT,
  BODY_RADIUS,
  EYE_HEIGHT,
  SITTING,
} from "../core/config.js";
import { fromSpace, turnBy } from "../core/planets.js";
import { camera } from "../core/renderer.js";
import { CAPSULE_CENTER_Y, makeBody } from "../world/figure.js";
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

// while you read, the view leaves your eyes and shows all of you instead
const { figure, eyeGroup } = makeBody();
figure.castShadow = false; // physics.js has a body that casts it
figure.visible = false;
withYou.add(figure);
const eye = new THREE.Vector3(),
  view = new THREE.Vector3(),
  upright = new THREE.Vector3(),
  turn = new THREE.Quaternion(),
  UP = new THREE.Vector3(0, 1, 0);
const NEAR = 0.9; // metres: closer than this the view would be in your head

/** would you stand between the view and what you read? */
function inTheWay(/** @type {THREE.Vector3} */ middle) {
  const x = middle.x - view.x,
    z = middle.z - view.z,
    [a, b] = [player.x - view.x, player.z - view.z];
  const t = (a * x + b * z) / (x * x + z * z || 1);
  return (
    t > 0 && t < 1 && Math.hypot(a - x * t, b - z * t) < BODY_RADIUS + 0.35
  );
}
/** all of you, looking at what you read */
function showBody(/** @type {{ middle: THREE.Vector3 }} */ { middle }) {
  const { sitting } = state,
    tall = sitting ? SITTING : 1;
  const [x, y, z] = turnBy(stance.q, [
    0,
    CAPSULE_CENTER_Y * tall + (sitting?.high ?? 0),
    0,
  ]);
  figure.position.set(player.x + x, player.y + y, player.z + z);
  figure.scale.y = tall;
  const [a, b, c] = [middle.x - eye.x, middle.y - eye.y, middle.z - eye.z];
  turn.setFromAxisAngle(UP, Math.atan2(-a, -c));
  figure.quaternion.fromArray(stance.q).multiply(turn);
  eyeGroup.rotation.x = Math.atan2(b, Math.hypot(a, c));
}

export function moveFeet() {
  const [x, y, z] = turnBy(stance.q, [0, HEIGHT / 2, 0]);
  feet.position.set(player.x + x, player.y + y, player.z + z);
  feet.quaternion.fromArray(stance.q);
  upright.fromArray(turnBy(stance.q, [0, EYE_HEIGHT, 0]));
  eye.set(player.x, player.y, player.z).add(upright);
  view.fromArray(fromSpace(stance.p, ...camera.position.toArray()));
  // where the view is: in your eyes, on its way, or away from you
  const off = Math.hypot(view.x - eye.x, view.z - eye.z),
    item = state.current;
  feet.visible = !state.sitting && off < 0.2;
  figure.visible = Boolean(item) && off > NEAR && !inTheWay(item.middle);
  if (figure.visible) showBody(item);
}
