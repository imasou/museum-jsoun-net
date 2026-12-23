// @ts-check
// The map of the sun through the clouds in node form (the GLSL is in
// world/cloudmap.js).
import {
  Fn,
  LinearFilter,
  Mesh,
  NodeMaterial,
  OrthographicCamera,
  PlaneGeometry,
  RenderTarget,
  Scene,
  UnsignedByteType,
  Vector3,
  dot,
  float,
  positionGeometry,
  screenUV,
  select,
  texture,
  uniform,
  vec2,
  vec4,
} from "three";
import { gpuRenderer } from "../core/renderer.js";
import { cloudSun } from "./cloud.js";
import { nodeFn } from "./math.js";
import { cloudMapX, cloudMapY, cloudSteps, sunDir } from "./uniforms.js";

// only loaded with ?webgpu, where the renderer is the WebGPURenderer
const renderer = /** @type {import("three").WebGPURenderer} */ (gpuRenderer);

const SIZE = 256;
const target = new RenderTarget(SIZE, SIZE, {
  type: UnsignedByteType,
  minFilter: LinearFilter,
  magFilter: LinearFilter,
  depthBuffer: false,
});
const centre = uniform(new Vector3());
const right = uniform(new Vector3());
const up = uniform(new Vector3());

/** how much sun gets through the clouds to a point on the platform */
export const cloudOver = nodeFn(([p]) => {
  const at = vec4(p, 1);
  const place = vec2(dot(at, cloudMapX), dot(at, cloudMapY));
  const sun = texture(target.texture, place, 0).r;
  return select(cloudSteps.lessThan(0.5), float(1), sun);
});

const draw = Fn(() => {
  // the texel being written, as in trail.js: a quad's uv is upside down here
  const at = screenUV.mul(2).sub(1);
  const p = centre.add(right.mul(at.x)).add(up.mul(at.y));
  // along the ray of light to the ground, under every cloud
  return vec4(cloudSun(p.sub(sunDir.mul(p.y.div(sunDir.y)))), 0, 0, 1);
});
const material = new NodeMaterial();
material.vertexNode = vec4(positionGeometry.xy, 0, 1);
material.fragmentNode = draw();
material.depthTest = false;
material.depthWrite = false;
const scene = new Scene();
const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = new Mesh(new PlaneGeometry(2, 2), material);
quad.frustumCulled = false;
scene.add(quad);

/** @param {typeof import("../world/cloudmap.js").MAP_FRAME} frame */
export function drawGpuCloudMap({ mapC, mapR, mapU }) {
  centre.value.copy(mapC.value);
  right.value.copy(mapR.value);
  up.value.copy(mapU.value);
  renderer.setRenderTarget(target);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
}
