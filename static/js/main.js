// Entry point: loads every file in order and runs the frame loop.
import "./core/config.js";
import "./core/state.js";
import "./core/renderer.js";
import "./ui/elements.js";
import "./world/light.js";
import "./world/clouds.js";
import "./world/materials.js";
import "./world/shafts.js";
import "./ui/compass.js";
import "./world/sky.js";
import "./world/items.js";
import "./world/halls.js";
import "./world/course.js";
import "./grass/mask.js";
import "./grass/trail.js";
import "./grass/blades.js";
import "./grass/motes.js";
import "./player/physics.js";
import "./player/keyboard.js";
import "./player/mouse.js";
import "./player/touch.js";
import "./ui/aim.js";
import "./ui/card.js";
import "./view/panini.js";
import "./view/quality.js";
import "./ui/settings.js";
import "./world/daynight.js";
import { renderer, scene, camera } from "./core/renderer.js";
import { state } from "./core/state.js";
import { updateTrail } from "./grass/trail.js";
import { placeCamera } from "./loop/camera.js";
import { updateHint } from "./loop/hud.js";
import { readInput } from "./loop/input.js";
import { movePlayer } from "./loop/movement.js";
import { updateScenery } from "./loop/scenery.js";
import { keys } from "./player/keyboard.js";
import { close } from "./ui/card.js";
import { updateCompass } from "./ui/compass.js";
import { card } from "./ui/elements.js";
import { postCam, postScene, renderTarget } from "./view/panini.js";
import { drawn, watchSpeed } from "./view/quality.js";

let last = 0;

// moving away puts the item down
function putDownIfMoved(input, reading) {
  const moved =
    input.forward || input.strafe || input.turn || input.tilt || keys[" "];
  if (reading && performance.now() > state.grace && moved) close();
}

function draw() {
  renderer.setRenderTarget(renderTarget);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderer.render(postScene, postCam);
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  if (last) watchSpeed(now - last);
  last = now;
  const reading = card.classList.contains("on");
  const input = readInput();
  movePlayer(input, dt);
  putDownIfMoved(input, reading);
  placeCamera(reading, dt);
  updateScenery(now / 1000);
  updateHint(reading);
  updateCompass();
  if (drawn.grass > 0) updateTrail(dt, state.wasGrounded && !state.tween);
  draw();
}

renderer.setAnimationLoop(frame);
