// @ts-check
// The WebGL renderer, scene and camera.
import * as THREE from "three";
import { BACKGROUND, IS_TOUCH, select } from "./config.js";

/** @type {THREE.WebGLRenderer} */
export let renderer;
// The canvas only gets the finished picture; the smoothing of edges happens in
// the target the scene is drawn to (view/panini.js).
try {
  const canvas = /** @type {HTMLCanvasElement} */ (select("#c"));
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
  console.info("[renderer] initialized: WebGL2");
} catch (e) {
  console.error("[renderer] failed to initialize:", e);
  select("#hint").textContent = "webgl is not available in this browser";
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, IS_TOUCH ? 1.5 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
export const scene = new THREE.Scene();
/** the colour behind everything */
export const background = new THREE.Color(BACKGROUND);
scene.background = background;
export const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 1600);
camera.rotation.order = "YXZ";

// WebGL context loss handling
if (renderer.domElement) {
  const canvas = renderer.domElement;
  canvas.addEventListener(
    "webglcontextlost",
    (/** @type {Event} */ e) => {
      console.error("[renderer] WebGL context lost:", e);
      e.preventDefault();
      select("#hint").textContent = "webgl context lost, reload page";
    },
    false,
  );
  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      console.info("[renderer] WebGL context restored, reloading");
      location.reload();
    },
    false,
  );
}
