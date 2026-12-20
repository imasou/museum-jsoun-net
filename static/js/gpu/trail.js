// @ts-check
// The flattened trail left in the grass, in node form (the GLSL is in
// grass/trail.js): a 64 m wrapping map of how flat each spot is and which way it
// was pushed, rewritten each frame from where you walked.
import {
  HalfFloatType,
  LinearFilter,
  Fn,
  Mesh,
  NodeMaterial,
  OrthographicCamera,
  PlaneGeometry,
  RenderTarget,
  RepeatWrapping,
  Scene,
  Vector2,
  clamp,
  dot,
  float,
  length,
  max,
  positionGeometry,
  select,
  smoothstep,
  texture,
  uniform,
  screenUV,
  vec2,
  vec4,
} from "three";
import { gpuRenderer } from "../core/renderer.js";
import { floorMod } from "./math.js";

// only loaded with ?webgpu, where the renderer is the WebGPURenderer
const renderer = /** @type {import("three").WebGPURenderer} */ (gpuRenderer);

const SIZE = 256;
const targets = [0, 1].map(
  () =>
    new RenderTarget(SIZE, SIZE, {
      type: HalfFloatType,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      wrapS: RepeatWrapping,
      wrapT: RepeatWrapping,
      depthBuffer: false,
    }),
);

const from = uniform(new Vector2());
const to = uniform(new Vector2());
const step = uniform(0);
const walking = uniform(0);
const previous = texture(targets[0].texture, screenUV);

// Read and write the same texel: WebGPU's render targets are upside down to the
// quad's uv, so reading the previous map at uv() mirrored it every frame and the
// trampled blades jumped back and forth. screenUV is the texel being written.
const texel = screenUV;
// every texel's world position is the copy of it nearest you, so the map wraps
const here = to.add(floorMod(texel.mul(64).sub(to).add(32), float(64))).sub(32);

const update = Fn(() => {
  const path = to.sub(from);
  const along = clamp(
    dot(here.sub(from), path).div(max(dot(path, path), 1e-4)),
    0,
    1,
  );
  const diff = here.sub(from.add(path.mul(along)));
  const dist = length(diff);
  const fresh = walking.mul(float(1).sub(smoothstep(0.15, 0.5, dist)));
  const old = previous;
  const amount = max(old.b.sub(step.div(9)), 0).toVar(); // blades stand back up in about 9 s
  const push = select(
    old.b.greaterThan(1e-4),
    old.rg.mul(amount.div(old.b)),
    vec2(0, 0),
  ).toVar();
  // fresh trampling wins; blades are pushed away from the path
  const win = fresh.greaterThan(amount);
  push.assign(select(win, diff.div(max(dist, 0.05)).mul(fresh), push));
  amount.assign(select(win, fresh, amount));
  return vec4(push, amount, 1);
});

const material = new NodeMaterial();
material.vertexNode = vec4(positionGeometry.xy, 0, 1);
material.fragmentNode = update();
material.depthTest = false;
material.depthWrite = false;
const scene = new Scene();
const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = new Mesh(new PlaneGeometry(2, 2), material);
quad.frustumCulled = false;
scene.add(quad);

// the texture nodes that read the trail: they follow the newest map
/** @type {import("three").ShaderNodeObject<import("three").TextureNode>[]} */
const readers = [];
/**
 * @param {TSLNode} uvNode
 */
export function trailLookup(uvNode) {
  const node = texture(targets[0].texture, uvNode, 0);
  readers.push(node);
  return node;
}

let current = 0;
export function clearTrail() {
  for (const target of targets) {
    renderer.setRenderTarget(target);
    renderer.clear();
  }
  renderer.setRenderTarget(null);
}

/**
 * @param {number} dt
 * @param {boolean} on
 * @param {{ x: number; z: number }} a
 * @param {{ x: number; z: number }} b
 */
export function writeGpuTrail(dt, on, a, b) {
  previous.value = targets[current].texture;
  from.value.set(a.x, a.z);
  to.value.set(b.x, b.z);
  step.value = dt;
  walking.value = on ? 1 : 0;
  const write = targets[1 - current];
  renderer.setRenderTarget(write);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  for (const node of readers) node.value = write.texture;
  current = 1 - current;
}
