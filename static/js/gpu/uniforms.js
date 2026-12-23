// @ts-check
// The shared values the node (TSL) shaders read: the same ones the GLSL shaders
// get, copied once a frame. Vectors are shared by reference, so they follow by
// themselves; plain numbers are copied in sync().
import { uniform } from "three";
import { SUNDIR, U_DAY, U_RAYCOL, U_RAYK } from "../core/config.js";
import { U_CLOUD } from "../world/clouds.js";
import { sun } from "../world/light.js";
import { skyMat } from "../world/sky.js";

export const skySteps = uniform(12);
export const night = uniform(0);
export const dusk = uniform(0);
export const moon = uniform(0);
export const bodyUp = uniform(0);
export const cloudTime = uniform(0);
export const cloudSteps = uniform(5);
/** a world point's place on the cloud map */
export const cloudMapX = uniform(U_CLOUD.cloudMapX.value);
export const cloudMapY = uniform(U_CLOUD.cloudMapY.value);
export const sunDir = uniform(SUNDIR); // the same Vector3: it follows the sun
export const rayColour = uniform(U_RAYCOL.value);
export const rayK = uniform(U_RAYK.value);
export const shadowsOn = uniform(1);

export function syncUniforms() {
  night.value = U_DAY.night.value;
  dusk.value = U_DAY.dusk.value;
  moon.value = U_DAY.moon.value;
  bodyUp.value = U_DAY.bodyUp.value;
  cloudTime.value = U_CLOUD.cloudTime.value;
  cloudSteps.value = U_CLOUD.cloudSteps.value;
  rayK.value = U_RAYK.value;
  shadowsOn.value = Number(sun.castShadow);
  skySteps.value = skyMat.uniforms.steps.value;
}
