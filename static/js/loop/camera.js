// Places the camera: where you stand, blended towards the item being read.
import { EYE_HEIGHT, FOCUS_ZOOM, NARROW_SCREEN } from "../core/config.js";
import { camera } from "../core/renderer.js";
import { state } from "../core/state.js";
import { body, inspect, player, wrap } from "../player/physics.js";
import { post } from "../view/panini.js";

let focus = 0;

// ease the inspect view toward the open item
function followItem(dt) {
  const item = state.current;
  if (!item) return;
  const k = 1 - Math.exp(-7 * dt);
  inspect.x += (item.vx - inspect.x) * k;
  inspect.y += (item.vy - inspect.y) * k;
  inspect.z += (item.vz - inspect.z) * k;
  inspect.yaw += wrap(item.yaw - inspect.yaw) * k;
  inspect.pitch += (item.vp - inspect.pitch) * k;
}

// zoom in and slide the picture so the object sits in the free half
function frameItem(reading, dt) {
  focus += ((reading ? 1 : 0) - focus) * (1 - Math.exp(-8 * dt));
  state.zoom = 1 + FOCUS_ZOOM * focus;
  post.uniforms.zoom.value = state.zoom;
  const narrow = NARROW_SCREEN.matches;
  post.uniforms.shift.value.set(
    narrow ? 0 : 0.5 * focus,
    narrow ? -0.58 * focus : 0,
  );
  document.body.classList.toggle("reading", reading);
}

export function placeCamera(reading, dt) {
  frameItem(reading, dt);
  followItem(dt);
  const blend = focus * focus * (3 - 2 * focus);
  const eye = player.y + EYE_HEIGHT + state.stepOff;
  camera.position.set(
    player.x + (inspect.x - player.x) * blend,
    eye + (inspect.y - eye) * blend,
    player.z + (inspect.z - player.z) * blend,
  );
  camera.rotation.set(
    player.pitch + (inspect.pitch - player.pitch) * blend,
    player.yaw + wrap(inspect.yaw - player.yaw) * blend,
    0,
  );
  body.position.set(player.x, player.y + 0.9, player.z);
}
