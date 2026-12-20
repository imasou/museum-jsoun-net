// @ts-check
// Clouds shade the sunlight on every lit surface (the GLSL does this in std()'s
// shader hook): the sun's shadow node is swapped for one that also asks how
// much of the sun gets through the clouds.
import { mix, positionWorld, shadow } from "three";
import { sun } from "../world/light.js";
import { cloudSun } from "./cloud.js";

export function shadeSunByClouds() {
  const cloudShade = mix(0.15, 1, cloudSun(positionWorld));
  sun.shadow.shadowNode = shadow(sun, sun.shadow).mul(cloudShade);
}
