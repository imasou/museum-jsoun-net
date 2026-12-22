// @ts-check
// Constants, shared uniforms and the saved settings.
import { MODULES } from "../../data.js";
import * as THREE from "three";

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
// body: R collision radius, GR ground-probe radius (keep it < R), HB head height. The camera is wide (up to 150 deg), so its near plane reaches ~0.4 m above the eye (EYE)
export const BODY_RADIUS = 0.4,
  GROUND_RADIUS = 0.25,
  BODY_HEIGHT = 2.1,
  EYE_HEIGHT = 1.7,
  STEP_HEIGHT = 0.45,
  GRAVITY = 22,
  JUMP_SPEED = 7.0,
  TABLE_HEIGHT = 0.75,
  MAX_PITCH = Math.PI / 2;
export const HALL_HEIGHT = 5,
  HALL_HALF = 10,
  WALL_THICKNESS = 0.6,
  HALL_SPACING = 26; // hall height, hall half-size (wall centre lines), wall thickness, spacing between halls
// one building per module, one floor per week; a floor is a hall plus its slab
export const BUILDINGS = Math.max(1, MODULES.length),
  FLOOR_HEIGHT = HALL_HEIGHT + 0.4,
  STOREYS = Math.max(1, ...MODULES.map((m) => m.weeks.length)),
  PALACE_TOP = STOREYS * FLOOR_HEIGHT + 2, // the highest roof, with room to spare
  PLATFORM_WIDTH = BUILDINGS * HALL_SPACING + 40,
  PLATFORM_NORTH = -24,
  PLATFORM_SOUTH = 70; // the platform: x within +-PW/2, z from PZ0 to PZ1
export const START = {
  x: 0,
  z: 62,
  y: 0,
  vx: 0,
  vz: 0,
  vy: 0,
  yaw: 0,
  pitch: 0,
};
export const SPEED = 6.5,
  ACCEL = 10,
  FRICTION = 8,
  AIR_CAP = 0.9,
  FOCUS_ZOOM = 0.5,
  ZOOM_STEP = 1.0; // the z key zooms the view in and out (binoculars)
export const BACKGROUND = 0xffffff;
export const PALETTE = [
  0xc8ff00, 0xff2e88, 0x00d9ff, 0xff6a00, 0x7a3cff, 0xffd500, 0xff3b30,
  0x00e08a,
]; // neon on purpose: items pop against the pastel rooms
export const OCEAN_Y = -1;
// day and night: the sun goes once round in DAY_LEN seconds (noon to midnight 10 min, midnight to noon 10 min). It rises in the east (+x),
// stands in the south (+z) at noon and sets in the west. The moon is opposite it. SUNDIR points at whichever of the two is up.
export const DAY_LEN = 1200,
  NOON_EL = (65 * Math.PI) / 180;
export const SUNDIR = new THREE.Vector3(
  0,
  Math.sin(NOON_EL),
  Math.cos(NOON_EL),
);
export const SHADOW_R = new THREE.Vector3(),
  SHADOW_U = new THREE.Vector3();
export const U_DAY = {
  night: { value: 0 },
  dusk: { value: 0 },
  moon: { value: 0 },
  bodyUp: { value: 1 },
};
export const U_RAYK = { value: 0.5 }; // strength of the light shafts
export const SUN_RAY = new THREE.Color(1.0, 0.96, 0.86),
  MOON_RAY = new THREE.Color(0.22, 0.42, 1.0),
  U_RAYCOL = { value: SUN_RAY.clone() };
/**
 * @type {any[]}
 */
export const glowMats = []; // materials whose own glow has to dim at night

// settings (saved in this browser)
export const settings = {
  sens: 0.1,
  fov: 90,
  panini: 0.2,
  bright: 1,
  scale: 1,
  shadows: 2,
  rays: true,
  clouds: 2,
  grass: 2,
  auto: true,
};
if (IS_TOUCH)
  Object.assign(settings, { scale: 0.75, shadows: 1, clouds: 1, grass: 1 });
try {
  Object.assign(
    settings,
    JSON.parse(localStorage.getItem("palace-settings") || "{}"),
  );
} catch (e) {}
