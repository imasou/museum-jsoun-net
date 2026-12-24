// @ts-check
// How much sun gets through the clouds, drawn once a frame into a small map seen
// from the sun, like the shadow map but over the whole island. Every point along
// a ray of sunlight has the same cloud above it, so one map serves the ground,
// the walls and the light shafts.
import * as THREE from "three";
import { SHADOW_R, SHADOW_U } from "../core/config.js";
import { GPU, renderer } from "../core/renderer.js";
import { CLOUD_GLSL, U_CLOUD } from "./clouds.js";
import { SHADOW_CENTRE } from "./light.js";

const HALF = 235, // metres from the middle to a side: the whole island
  CLOUD_PX = 512; // about 0.9 m to a pixel: the clouds' edges are metres wide
// the node version: only the WebGPU build of Three.js has the nodes
const gpuMap = GPU ? await import("../gpu/cloudmap.js") : null;

/** the middle of the map, and its half width along each side, in the world */
export const MAP_FRAME = {
  mapC: { value: SHADOW_CENTRE },
  mapR: { value: new THREE.Vector3() },
  mapU: { value: new THREE.Vector3() },
};
const target = GPU
  ? null
  : new THREE.WebGLRenderTarget(CLOUD_PX, CLOUD_PX, { depthBuffer: false });
if (target) U_CLOUD.cloudMap.value = target.texture;
const material = new THREE.ShaderMaterial({
  uniforms: { ...U_CLOUD, ...MAP_FRAME },
  vertexShader:
    "varying vec2 vAt; void main() { vAt = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }",
  fragmentShader: `varying vec2 vAt; uniform vec3 mapC, mapR, mapU;
    ${CLOUD_GLSL}
    void main() {
      vec3 p = mapC + mapR * vAt.x + mapU * vAt.y;
      p -= sunDir * (p.y / sunDir.y);   // along the ray of light to the ground, under every cloud
      gl_FragColor = vec4(cloudT(p), 0.0, 0.0, 1.0);
    }`,
  depthTest: false,
  depthWrite: false,
});
const scene = new THREE.Scene(),
  camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
quad.frustumCulled = false;
scene.add(quad);

/** the row that takes a world point to 0..1 across the map along one side */
function row(
  /** @type {THREE.Vector4} */ out,
  /** @type {THREE.Vector3} */ side,
) {
  const { x, y, z } = side,
    k = 0.5 / HALF;
  out.set(x * k, y * k, z * k, 0.5 - side.dot(SHADOW_CENTRE) * k);
}

let drawnAt = -Infinity;
/** Redraw the map, at most about 60 times a second: the clouds drift slowly. */
export function drawCloudMap(/** @type {number} */ now) {
  if (now - drawnAt < 15 || U_CLOUD.cloudSteps.value < 0.5) return;
  drawnAt = now;
  row(U_CLOUD.cloudMapX.value, SHADOW_R);
  row(U_CLOUD.cloudMapY.value, SHADOW_U);
  MAP_FRAME.mapR.value.copy(SHADOW_R).multiplyScalar(HALF);
  MAP_FRAME.mapU.value.copy(SHADOW_U).multiplyScalar(HALF);
  if (gpuMap) return gpuMap.drawGpuCloudMap(MAP_FRAME);
  renderer.setRenderTarget(target);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
}
