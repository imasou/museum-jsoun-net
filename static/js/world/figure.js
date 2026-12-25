// @ts-check
// What a player looks like: a plain matte white figure with two black eyes.
import * as THREE from "three";
import { BODY_HEIGHT, BODY_RADIUS, EYE_HEIGHT } from "../core/config.js";

// match player capsule: radius 0.4, total height 2.1 -> cylinder length = 2.1 - 0.8 = 1.3
// center at feet + 1.05
const CAPSULE_RADIUS = BODY_RADIUS;
const CAPSULE_LENGTH = BODY_HEIGHT - 2 * BODY_RADIUS; // 1.3
export const CAPSULE_CENTER_Y = BODY_HEIGHT / 2; // 1.05
const body = new THREE.CapsuleGeometry(CAPSULE_RADIUS, CAPSULE_LENGTH, 4, 12);
const skin = new THREE.MeshLambertMaterial({ color: 0xffffff }); // matte white
const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
// eyeGroup sits at eye height relative to capsule center: EYE_HEIGHT - CAPSULE_CENTER_Y = 1.7 - 1.05 = 0.65
// forward is -Z (yaw=0 looks toward negative Z), so EYE_Z is negative
// eyes are elongated along Z (into the capsule) so they sit flush
const EYE_GROUP_Y = EYE_HEIGHT - CAPSULE_CENTER_Y, // 0.65 above capsule center
  EYE_X = 0.22,
  EYE_Z = -0.28, // slightly forward from center, inside capsule
  EYE_SIZE_Y = 0.14,
  EYE_SIZE_Z = 0.22; // elongated along Z (depth)

/** what a player looks like, without a name */
export function makeBody() {
  const figure = new THREE.Mesh(body, skin.clone()); // own colour: it can flash
  figure.castShadow = true;
  figure.receiveShadow = true;
  // eyeGroup positioned at eye height relative to capsule center, so pitch rotates around eye level
  const eyeGroup = new THREE.Group();
  eyeGroup.position.y = EYE_GROUP_Y; // 0.65 - rotates around camera height (feet + 1.7)
  const eyes = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(
      new THREE.BoxGeometry(EYE_SIZE_Y, EYE_SIZE_Y, EYE_SIZE_Z),
      eyeMat,
    );
    // eyes relative to eyeGroup (which is at eye height)
    eye.position.set(side * EYE_X, 0, EYE_Z);
    eyeGroup.add(eye);
    eyes.push(eye);
  }
  figure.add(eyeGroup);
  return { figure, eyeGroup, eyes };
}
