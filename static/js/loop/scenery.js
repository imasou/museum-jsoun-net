// @ts-check
// The clock of the wind, the lamps and the light, once a frame.
import { REDUCED_MOTION } from "../core/config.js";
import { state } from "../core/state.js";
import { player, stance } from "../player/physics.js";
import { floatBeacons } from "../world/castle.js";
import { U_CLOUD } from "../world/clouds.js";
import { lightLamps } from "../world/lamps.js";
import { followLight } from "../world/light.js";
import { currentTime } from "../net/live.js";

/** @param {number} dt @returns {boolean} whether the shadows have to be drawn again */
export function updateScenery(dt) {
  // The shared clock, kept small: a shader time is a 32-bit float, and at
  // 1,000,000 s it can only move in steps of 0.06 s. Under 8192 s the step is a
  // millisecond.
  U_CLOUD.cloudTime.value = REDUCED_MOTION ? 0 : currentTime() % 8192;
  lightLamps(dt, state.flight !== null && state.flight.time > 2.5);
  floatBeacons();
  return followLight(player, stance);
}
