// @ts-check
// The WebGL renderer, scene and camera.
import * as THREE from "three";
import { BACKGROUND, IS_TOUCH, select } from "./config.js";

// WebGL by default; ?webgpu tries the experimental WebGPURenderer, which uses
// WebGL 2 by itself where the browser has no WebGPU
export const GPU = location.search.includes("webgpu");
/**
 * Typed as the WebGL renderer, the default; js/gpu/ uses `gpuRenderer`, the same
 * object seen as the WebGPURenderer it is with ?webgpu. Both share the calls
 * made outside js/gpu/ (size, pixel ratio, shadow map, render, render target).
 * @type {THREE.WebGLRenderer}
 */
export let renderer;
/** @type {THREE.WebGPURenderer | null} */
export let gpuRenderer = null;
/** true when WebGPU itself draws, false for WebGL 2 (either kind of shader) */
export let onWebGPU = false;
// The canvas only gets the finished picture; the smoothing of edges happens in
// the target the scene is drawn to (view/panini.js).
try {
  const canvas = /** @type {HTMLCanvasElement} */ (select("#c"));
  if (GPU) {
    gpuRenderer = new THREE.WebGPURenderer({ canvas });
    await gpuRenderer.init();
    onWebGPU = "isWebGPUBackend" in gpuRenderer.backend;
    renderer = /** @type {THREE.WebGLRenderer} */ (
      /** @type {unknown} */ (gpuRenderer)
    );
  } else {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
  }
  const name = onWebGPU ? "WebGPU" : GPU ? "WebGL2 (node shaders)" : "WebGL2";
  console.info("[renderer] initialized:", name);
} catch (e) {
  console.error("[renderer] failed to initialize:", e);
  select("#hint").textContent = "webgl is not available in this browser";
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, IS_TOUCH ? 1.5 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
export const scene = new THREE.Scene();
/** the sky colour behind everything; day and night tint it */
export const background = new THREE.Color(BACKGROUND);
scene.background = background; // no fog: depth comes from light, shadow and occlusion
export const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 900);
camera.rotation.order = "YXZ";

// WebGL context loss handling
if (!GPU && renderer.domElement) {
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
