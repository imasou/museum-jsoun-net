// @ts-check
// The day and night cycle.
import * as THREE from "three";
import {
  DAY_LEN,
  MOON_RAY,
  NOON_EL,
  SUNDIR,
  SUN_RAY,
  U_DAY,
  U_RAYCOL,
  U_RAYK,
  glowMats,
} from "../core/config.js";
import { fitShadow, hemi, sun } from "./light.js";
import { GLOW } from "./materials.js";
import { background } from "../core/renderer.js";
import { sweepBeams } from "./shafts.js";
import { lightLamps } from "./lamps.js";

// ---- day and night -------------------------------------------------------------------
const ramp = THREE.MathUtils.smoothstep;
const DAY_SKY = new THREE.Color(0xc4d6ff),
  DAY_GND = new THREE.Color(0xc6b69e),
  NIGHT_SKY = new THREE.Color(0x6878b8),
  NIGHT_GND = new THREE.Color(0x30385c);
const NOON_SUN = new THREE.Color(0xfff0d6),
  LOW_SUN = new THREE.Color(0xff9a4a),
  MOONLIGHT = new THREE.Color(0xaac4ff);
/**
 * @param {number} sec
 */
export function setTime(sec) {
  const a = Math.PI / 2 + (sec / DAY_LEN) * Math.PI * 2; // 0 = sunrise, PI/2 = noon, PI = sunset
  const el = Math.sin(a) * Math.sin(NOON_EL); // height of the sun, -1 to 1
  const isMoon = el < 0,
    side = isMoon ? -1 : 1;
  // never lower than 0.12, so shadows and beams stay finite; the light has faded out before it gets there
  const y = Math.max(Math.abs(el), 0.12),
    flat = Math.sqrt(1 - y * y),
    h = Math.hypot(Math.cos(a), Math.sin(a) * Math.cos(NOON_EL));
  SUNDIR.set(
    (Math.cos(a) * side * flat) / h,
    y,
    (Math.sin(a) * Math.cos(NOON_EL) * side * flat) / h,
  );
  const night = 1 - ramp(el, -0.2, 0.3),
    up = ramp(Math.abs(el), 0, 0.18); // up: fades the light out at the horizon, so sun and moon swap unseen
  U_DAY.night.value = night;
  U_DAY.dusk.value = Math.exp(-((el / 0.18) ** 2));
  U_DAY.moon.value = isMoon ? 1 : 0;
  U_DAY.bodyUp.value = up;
  sun.intensity = (isMoon ? 0.6 : 3.3) * up;
  if (isMoon) sun.color.copy(MOONLIGHT);
  else sun.color.copy(LOW_SUN).lerp(NOON_SUN, ramp(el, 0.05, 0.5));
  hemi.intensity = THREE.MathUtils.lerp(1.65, 0.8, night);
  hemi.color.copy(DAY_SKY).lerp(NIGHT_SKY, night);
  hemi.groundColor.copy(DAY_GND).lerp(NIGHT_GND, night);
  glowMats.forEach((m) => {
    m.emissiveIntensity = GLOW * (1 - 0.92 * night);
  });
  lightLamps(night);
  // follows the sun's height, not which body is up: one unbroken blend both ways
  const daylight = ramp(el, -0.35, 0.35);
  U_RAYK.value = THREE.MathUtils.lerp(0.3, 0.5, daylight) * up;
  U_RAYCOL.value.copy(MOON_RAY).lerp(SUN_RAY, daylight);
  background
    .setRGB(0.42, 0.63, 0.88)
    .lerp(new THREE.Color(0.008, 0.012, 0.04), night);
  document.body.classList.toggle("night", night > 0.5);
  fitShadow();
  sweepBeams();
}
