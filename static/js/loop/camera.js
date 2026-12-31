// @ts-check
// Places the camera: where you stand, blended towards the item being read.
import {
  EYE_HEIGHT,
  SITTING,
  FOCUS_ZOOM,
  NARROW_SCREEN,
} from "../core/config.js";
import * as THREE from "three";
import { toSpace, turnBack, turnBy } from "../core/planets.js";
import { settle, withYou } from "../world/place.js";
import { camera } from "../core/renderer.js";
import { state } from "../core/state.js";
import { body, inspect, player, stance, wrap } from "../player/physics.js";
import { post } from "../view/panini.js";
import { updateRenderTargetForZoom } from "../view/quality.js";

let focus = 0,
  close = 0; // how far you lean in to it: not until you see the answer
const BACK = { away: 3.7, high: 2.25 }; // metres from the table and above the floor
/**
 * Where an item is seen from while you try to recall it: some steps back, so that
 * you see the place it is in, which is what is to bring it back.
 * @param {{ px: number, pz: number, yaw: number, lvl: number, middle: THREE.Vector3 }} item
 */
const fromAfar = ({ px, pz, yaw, lvl, middle }) => ({
  vx: px + Math.sin(yaw) * BACK.away,
  vy: lvl + BACK.high,
  vz: pz + Math.cos(yaw) * BACK.away,
  yaw,
  vp: Math.atan2(middle.y - lvl - BACK.high, BACK.away),
});
/** the way up as it is shown: over a ledge it follows yours in a moment */
const shown = { up: new THREE.Vector3(0, 1, 0), at: new THREE.Vector3() },
  yours = new THREE.Vector3(),
  here = new THREE.Vector3(),
  round = new THREE.Vector3(),
  behind = new THREE.Quaternion();
/** how far the view still is behind your way up @param {number} dt */
function trailUp(dt) {
  // both as space has them, so that it can go on from one planet to the next
  const { p } = stance,
    { x, y, z } = player;
  yours.fromArray(turnBy(p.q, turnBy(stance.q, [0, 1, 0])));
  here.fromArray(toSpace(p, x, y, z));
  const far = shown.at.distanceTo(here);
  shown.at.copy(here);
  if (far > 5)
    shown.up.copy(yours); // put somewhere else
  else {
    const angle = shown.up.angleTo(yours),
      turn = Math.min(angle * (1 - Math.exp(-9 * dt)), 4 * dt);
    round.crossVectors(shown.up, yours);
    if (round.lengthSq() > 1e-12)
      shown.up.applyAxisAngle(round.normalize(), turn).normalize();
  }
  return behind.setFromUnitVectors(
    yours.set(0, 1, 0).applyQuaternion(up),
    round.fromArray(turnBack(p.q, shown.up.toArray())),
  );
}
const up = new THREE.Quaternion(),
  turned = new THREE.Euler(0, 0, 0, "YXZ");

// ease the inspect view toward the open item
/**
 * @param {number} dt
 */
function followItem(dt) {
  const item = state.current;
  if (!item) return;
  const k = 1 - Math.exp(-7 * dt),
    { vx, vy, vz, yaw, vp } = state.recalling ? fromAfar(item) : item;
  inspect.x += (vx - inspect.x) * k;
  inspect.y += (vy - inspect.y) * k;
  inspect.z += (vz - inspect.z) * k;
  inspect.yaw += wrap(yaw - inspect.yaw) * k;
  inspect.pitch += (vp - inspect.pitch) * k;
}

// zoom in and slide the picture so the object sits in the free half
// state.zoom is controlled by the z key (binoculars); focus zoom only applies when reading
let lastZoom = 1;
/**
 * @param {boolean | undefined} reading
 * @param {number} dt
 */
function frameItem(reading, dt) {
  const k = 1 - Math.exp(-8 * dt);
  focus += ((reading ? 1 : 0) - focus) * k;
  close += ((reading && !state.recalling ? 1 : 0) - close) * k;
  const focusZoom = 1 + FOCUS_ZOOM * close;
  const effectiveZoom = state.zoom * focusZoom;
  post.uniforms.zoom.value = effectiveZoom;
  // update render target size when zoom changes
  if (Math.abs(state.zoom - lastZoom) > 0.01) {
    lastZoom = state.zoom;
    updateRenderTargetForZoom();
  }
  const narrow = NARROW_SCREEN.matches;
  post.uniforms.shift.value.set(
    narrow ? 0 : 0.5 * focus,
    narrow ? -0.58 * focus : 0,
  );
  document.body.classList.toggle("reading", reading);
}

/**
 * @param {any} reading
 * @param {number} dt
 */
export function placeCamera(reading, dt) {
  frameItem(reading, dt);
  followItem(dt);
  const blend = focus * focus * (3 - 2 * focus);
  const eye = turnBy(stance.q, [
    0,
    EYE_HEIGHT + state.stepOff + state.knees.y - sunk(),
    0,
  ]);
  const at = [player.x + eye[0], player.y + eye[1], player.z + eye[2]];
  camera.position.set(
    at[0] + (inspect.x - at[0]) * blend,
    at[1] + (inspect.y - at[1]) * blend,
    at[2] + (inspect.z - at[2]) * blend,
  );
  up.fromArray(stance.q);
  turned.set(
    player.pitch + (inspect.pitch - player.pitch) * blend,
    player.yaw + wrap(inspect.yaw - player.yaw) * blend,
    0,
  );
  camera.quaternion.setFromEuler(turned).premultiply(up);
  camera.quaternion.premultiply(trailUp(dt));
  // so far as your planet has it: now to where that is in space
  const { p } = stance,
    c = camera.position;
  c.fromArray(toSpace(p, c.x, c.y, c.z));
  camera.quaternion.premultiply(settle(withYou, p).quaternion);
  const waist = turnBy(stance.q, [0, 0.9, 0]);
  body.position.set(
    player.x + waist[0],
    player.y + waist[1],
    player.z + waist[2],
  );
  body.quaternion.copy(up);
}
/** how much lower your eyes are on a seat */
const sunk = () =>
  state.sitting ? EYE_HEIGHT * (1 - SITTING) - state.sitting.high : 0;
