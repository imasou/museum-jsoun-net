// @ts-check
// Clouds shade the sunlight on every lit surface (the GLSL does this in std()'s
// shader hook): the sun's shadow node is swapped for one that also asks how
// much of the sun gets through the clouds.
import { mix, positionWorld, shadow } from "three";
import { sun } from "../world/light.js";
import { cloudOver } from "./cloudmap.js";

export function shadeSunByClouds() {
  const cloudShade = mix(0.15, 1, cloudOver(positionWorld));
  // Three r170 reads shadowNode; @types/three 0.170 does not list it
  const sunShadow = /** @type {typeof sun.shadow & { shadowNode: TSLNode }} */ (
    sun.shadow
  );
  sunShadow.shadowNode = shadow(sun, sun.shadow).mul(cloudShade);
}
