// Moves the sky, sea and distant land along with the player and the clock.
import { OCEAN_Y, REDUCED_MOTION } from "../core/config.js";
import { camera } from "../core/renderer.js";
import { player } from "../player/physics.js";
import { U_CLOUD } from "../world/clouds.js";
import { setTime } from "../world/daynight.js";
import { land, oceanMat, sky, skyMat } from "../world/sky.js";

export function updateScenery(seconds) {
  setTime(seconds);
  sky.position.copy(camera.position);
  const drift = REDUCED_MOTION ? 0 : seconds;
  skyMat.uniforms.time.value = drift;
  oceanMat.uniforms.time.value = drift;
  U_CLOUD.cloudTime.value = drift;
  land.position.set(player.x, OCEAN_Y, player.z);
}
