// @ts-check
// Constants, shared uniforms and the saved settings.
import { MODULES } from "../../data.js";
import * as THREE from "three";
import { HOME, surface } from "./planets.js";

/**
 * An element the page is known to have: a missing one is a bug in index.html, so it
 * throws at load. Elements of a more specific kind are cast where they are declared.
 * @param {string} selector
 * @returns {HTMLElement}
 */
export function select(selector) {
  const element = document.querySelector(selector);
  if (!(element instanceof HTMLElement)) throw new Error(`missing ${selector}`);
  return element;
}
export const REDUCED_MOTION = matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;
export const NARROW_SCREEN = matchMedia(
  "(max-width: 48rem) and (min-height: 30rem)",
);
export const IS_TOUCH = matchMedia("(pointer: coarse)").matches; // phones and tablets
/** how tall you are sitting, as a share of standing */
export const SITTING = 0.52;
// body: R collision radius, GR ground-probe radius (keep it < R), HB head height. The camera is wide (up to 150 deg), so its near plane reaches ~0.4 m above the eye (EYE)
export const BODY_RADIUS = 0.4,
  GROUND_RADIUS = 0.25,
  BODY_HEIGHT = 2.1,
  EYE_HEIGHT = 1.7,
  STEP_HEIGHT = 0.45,
  JUMP_SPEED = 7.0,
  TABLE_HEIGHT = 0.75,
  MAX_PITCH = Math.PI / 2;
export const HALL_HEIGHT = 5,
  HALL_HALF = 10,
  WALL_THICKNESS = 0.6; // room height, room half-size (wall centre lines), wall thickness
// one castle per module
export const BUILDINGS = Math.max(1, MODULES.length),
  FLOOR_HEIGHT = HALL_HEIGHT + 0.4;
/** in front of the willow, on the first planet */
const [startX, startY, startZ] = surface(HOME, 0, 44);
export const START = {
  x: startX,
  z: startZ,
  y: startY,
  vx: 0,
  vz: 0,
  vy: 0,
  yaw: 0,
  pitch: 0,
};
export const SPEED = 6.5,
  GRIP = 1.5, // how much of your weight your shoes hold: the friction of rubber
  AIR_CAP = 0.9,
  FOCUS_ZOOM = 0.5,
  ZOOM_STEP = 1.0; // the z key zooms the view in and out (binoculars)
export const BACKGROUND = 0x010103;
/** how far the lamps have come alight, 0 to 1: they go out as you leave a planet
 * and light up one after another when you land on one */
export const U_WAKE = { value: 0 };
/** the lamps' light (world/lamps.js) */
export const U_LAMP = { value: new THREE.Color(0, 0, 0) };
// settings (saved in this browser)
export const settings = {
  sens: 0.1,
  fov: 90,
  panini: 0.2,
  bright: 1,
  scale: 1,
  shadows: 2,
  dark: 2, // the menus: 0 light, 1 dark, 2 as the device has it
  grass: 2,
  auto: true,
  tips: true, // hints as you go (ui/tips.js)
  approach: !REDUCED_MOTION, // walk over to an item you keep looking at
};
if (IS_TOUCH) Object.assign(settings, { scale: 0.75, shadows: 1, grass: 1 });
try {
  Object.assign(
    settings,
    JSON.parse(localStorage.getItem("palace-settings") || "{}"),
  );
} catch (e) {}
