// @ts-check
// Moves the sky, sea and distant land along with the player and the clock.
import { OCEAN_Y, REDUCED_MOTION } from "../core/config.js";
import { camera } from "../core/renderer.js";
import { player } from "../player/physics.js";
import { U_CLOUD } from "../world/clouds.js";
import { currentTime } from "../net/live.js";
import { setTime } from "../world/daynight.js";
import { land, oceanMat, sky, skyMat } from "../world/sky.js";

export function updateScenery() {
  setTime(currentTime()); // the wall clock, or the time a command set
  sky.position.copy(camera.position);
  // The shared clock, kept small: a shader time is a 32-bit float, and at
  // 1,000,000 s it can only move in steps of 0.06 s, which made wind, grass
  // and pollen step 16 times a second. Under 8192 s the step is a millisecond.
  const drift = REDUCED_MOTION ? 0 : currentTime() % 8192;
  skyMat.uniforms.time.value = drift;
  oceanMat.uniforms.time.value = drift;
  U_CLOUD.cloudTime.value = drift;
  land.position.set(player.x, OCEAN_Y, player.z);
}
