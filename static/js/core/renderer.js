// The WebGL renderer, scene and camera.
import * as THREE from "three";
import { BACKGROUND, IS_TOUCH, select } from "./config.js";

export let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: select("#c"), antialias: true });
} catch (e) {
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
