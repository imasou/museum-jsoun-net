// @ts-check
// The WebGL renderer, scene and camera.
import * as THREE from "three";
import { BACKGROUND, IS_TOUCH, select } from "./config.js";

// WebGL by default; ?webgpu tries the experimental WebGPURenderer, which uses
// WebGL 2 by itself where the browser has no WebGPU
export const GPU = location.search.includes("webgpu");
const Renderer = GPU ? THREE.WebGPURenderer : THREE.WebGLRenderer;
/**
 * @type {{ init: () => any; backend: { isWebGPUBackend: any; }; setPixelRatio: (arg0: number) => void; shadowMap: { enabled: boolean; type: any; }; domElement: any; setRenderTarget: (arg0: null) => void; clear: () => void; render: (arg0: any, arg1: any) => void; getPixelRatio: () => any; setSize: (arg0: number, arg1: number, arg2: boolean) => void; transparent: boolean; compileAsync: (arg0: any, arg1: any) => any; setAnimationLoop: (arg0: (now: any) => void) => void; }}
 */
export let renderer;
try {
  renderer = new Renderer({ canvas: select("#c"), antialias: true });
  if (GPU) await renderer.init();
  const webgpu = renderer.backend?.isWebGPUBackend;
  const name = webgpu ? "WebGPU" : GPU ? "WebGL2 (node shaders)" : "WebGL2";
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
scene.background = new THREE.Color(BACKGROUND); // no fog: depth comes from light, shadow and occlusion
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
