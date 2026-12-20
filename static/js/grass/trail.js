// @ts-check
// The flattened trail left in the grass.
import * as THREE from "three";
import { GPU, renderer } from "../core/renderer.js";
import { player } from "../player/physics.js";

// the trail: a 64 m torus of "how flattened is the grass here, and which way was it pushed", written each frame from where you stand and
// recovering over about 9 seconds. It is world-anchored (it wraps), so it never has to scroll.
const TRAIL_PX = 256;
// the node version of the trail: only the WebGPU build of Three.js has the nodes
const gpuTrail = GPU ? await import("../gpu/trail.js") : null;
const trailRT = (GPU ? [] : [0, 1]).map(
  () =>
    new THREE.WebGLRenderTarget(TRAIL_PX, TRAIL_PX, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.RepeatWrapping,
      depthBuffer: false,
    }),
);
export const U_TRAIL = { grassTrail: { value: trailRT[0]?.texture } };
const trailMat = new THREE.ShaderMaterial({
  uniforms: {
    prev: { value: null },
    a: { value: new THREE.Vector2() },
    b: { value: new THREE.Vector2() },
    dt: { value: 0 },
    on: { value: 0 },
  },
  vertexShader:
    "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
  fragmentShader: `uniform sampler2D prev; uniform vec2 a, b; uniform float dt, on; varying vec2 vUv;
    void main() {
      vec2 w = b + mod(vUv * 64.0 - b + 32.0, 64.0) - 32.0;   // this texel's world position, the copy nearest you
      vec2 ab = b - a;
      float h = clamp(dot(w - a, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);
      vec2 diff = w - (a + ab * h);   // from the path you just walked (a to b)
      float dd = length(diff);
      float s = on * (1.0 - smoothstep(0.15, 0.5, dd));
      vec4 pv = texture2D(prev, vUv);
      float amt = max(pv.b - dt / 9.0, 0.0);   // blades stand back up over about 9 s
      vec2 pxy = pv.b > 1e-4 ? pv.rg * (amt / pv.b) : vec2(0.0);
      if (s > amt) { amt = s; pxy = diff / max(dd, 0.05) * s; }   // fresh trampling wins; blades are pushed away from the path
      gl_FragColor = vec4(pxy, amt, 1.0);
    }`,
  depthTest: false,
  depthWrite: false,
});
const trailScene = new THREE.Scene(),
  trailCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
trailScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), trailMat));
if (!GPU) {
  trailRT.forEach((r) => {
    renderer.setRenderTarget(r);
    renderer.clear();
  });
  renderer.setRenderTarget(null);
}
let trailI = 0;
/** @type {{ x: number, z: number } | null} */
let trailLast = null;
/**
 * @param {any} dt
 * @param {any} on
 * @param {{ x: any; z: any; }} a
 * @param {{ x: any; z: any; }} b
 */
function writeFrame(dt, on, a, b) {
  if (gpuTrail) return gpuTrail.writeGpuTrail(dt, on, a, b);
  try {
    const read = trailRT[trailI],
      write = trailRT[1 - trailI];
    trailMat.uniforms.prev.value = read.texture;
    trailMat.uniforms.a.value.set(a.x, a.z);
    trailMat.uniforms.b.value.set(b.x, b.z);
    trailMat.uniforms.dt.value = dt;
    trailMat.uniforms.on.value = on ? 1 : 0;
    renderer.setRenderTarget(write);
    renderer.render(trailScene, trailCam);
    renderer.setRenderTarget(null);
    U_TRAIL.grassTrail.value = write.texture;
    trailI = 1 - trailI;
  } catch (e) {
    console.error("[trail] writeFrame error:", e);
  }
}
/**
 * @param {any} dt
 * @param {boolean} on
 */
export function updateTrail(dt, on) {
  const b = { x: player.x, z: player.z };
  const a =
    trailLast && Math.hypot(trailLast.x - b.x, trailLast.z - b.z) < 5
      ? trailLast
      : b;
  writeFrame(dt, on, a, b);
  trailLast = b;
}
// add the path segment of another walker (a peer) to the same trail
/**
 * @param {any} dt
 * @param {boolean} on
 * @param {any} a
 * @param {{ x: any; z: any; }} b
 */
export function writeTrail(dt, on, a, b) {
  writeFrame(dt, on, a, b);
}
