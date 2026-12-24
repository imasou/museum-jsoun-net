// @ts-check
// Sky fill, the sun or moon, and its shadow map.
import * as THREE from "three";
import { scene } from "../core/renderer.js";
import {
  PALACE_TOP,
  PLATFORM_NORTH,
  PLATFORM_SOUTH,
  PLATFORM_WIDTH,
  SHADOW_R,
  SHADOW_U,
  SUNDIR,
} from "../core/config.js";

// ---- light ---------------------------------------------------------------------------
export const hemi = new THREE.HemisphereLight(0xeceaff, 0xb9b6d6, 1.7); // one cool fill, the same lavender family everywhere, a little darker underneath: shadows share one hue, walls/floor/ceiling still read apart
scene.add(hemi);
export const sun = new THREE.DirectionalLight(0xfff2dc, 2.5); // the sun by day, the moon by night
export const SHADOW_CENTRE = new THREE.Vector3(
  0,
  1,
  (PLATFORM_NORTH + PLATFORM_SOUTH) / 2,
);
sun.target.position.copy(SHADOW_CENTRE);
/** half the width of the shadow map, in metres */
export let shadowHalf = 1;
export function fitShadow() {
  // ONE shadow map over the whole platform, refitted as the sun moves: nothing has to follow you
  SHADOW_R.set(0, 1, 0).cross(SUNDIR).normalize();
  SHADOW_U.copy(SUNDIR).cross(SHADOW_R);
  let half = 0;
  const d = new THREE.Vector3();
  const past = 4; // a little beyond the level ground; further off there are no shadows
  for (const sx of [-1, 1])
    for (const z of [PLATFORM_NORTH - past, PLATFORM_SOUTH + past])
      for (const y of [-1, PALACE_TOP]) {
        // the platform's corners, seen from the sun
        d.set(sx * (PLATFORM_WIDTH / 2 + past), y, z).sub(SHADOW_CENTRE);
        half = Math.max(
          half,
          Math.abs(d.dot(SHADOW_R)),
          Math.abs(d.dot(SHADOW_U)),
        );
      }
  half += 2;
  shadowHalf = half;
  Object.assign(sun.shadow.camera, {
    left: -half,
    right: half,
    top: half,
    bottom: -half,
    near: 1,
    far: 260 + PALACE_TOP,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.position.copy(SHADOW_CENTRE).addScaledVector(SUNDIR, 110 + PALACE_TOP); // far enough back that tall things anywhere up-sun still cast
}
fitShadow();
sun.shadow.bias = -0.0002;
sun.shadow.normalBias = 0.12;
scene.add(sun, sun.target);
