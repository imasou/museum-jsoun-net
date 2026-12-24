// @ts-check
// The sky: stars all round, a pale river of them, and nebulae: the clouds of the
// old daytime sky, hung far apart and lit from inside. (That sky, with its sun,
// moon and sea, is kept on the branch saved/day-night-sky.) The nebulae are too
// far away to ever change, so they are painted once onto the inside of a cube
// and cost nothing after that.
import * as THREE from "three";
import { IS_TOUCH } from "../core/config.js";
import { CLOUD_GLSL, U_CLOUD } from "./clouds.js";
import { renderer, scene } from "../core/renderer.js";

const outer =
  "varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position, 1.0); }";
/** where each nebula is, how wide, and its two colours @type {{ way: number[], wide: number, edge: number, core: number }[]} */
const NEBULAE = [
  { way: [-0.75, 0.42, -0.62], wide: 0.42, edge: 0x5b2fb0, core: 0xd070c8 },
  { way: [0.72, 0.55, -0.55], wide: 0.36, edge: 0x1f5fb8, core: 0x7ff0e0 },
  { way: [0.12, 0.92, 0.3], wide: 0.4, edge: 0x3a2f9c, core: 0x9a8cff },
  { way: [-0.4, 0.2, 0.88], wide: 0.38, edge: 0x0f6f8c, core: 0x8fe6ff },
  { way: [0.9, 0.05, 0.45], wide: 0.34, edge: 0x7a2a74, core: 0xffb07a },
  { way: [-0.95, -0.25, 0.2], wide: 0.4, edge: 0x24489c, core: 0xb7a0ff },
  { way: [0.25, -0.6, -0.75], wide: 0.42, edge: 0x5a2a90, core: 0xc07ae0 },
  { way: [0.1, -0.85, 0.5], wide: 0.45, edge: 0x155f86, core: 0x86f0d0 },
];
const vec = (/** @type {number[]} */ v) =>
  `vec3(${v.map((x) => x.toFixed(4)).join(", ")})`;
const paintMat = new THREE.ShaderMaterial({
  uniforms: { steps: { value: 40 } },
  vertexShader: outer,
  fragmentShader: `varying vec3 vDir; uniform float steps;
    ${CLOUD_GLSL}
    // a puff of cloud round the point at \`way\`, marched through as the day's clouds were
    void nebula(inout vec3 col, vec3 dir, vec3 way, float wide, vec3 edge, vec3 core, float seed) {
      float along = dot(dir, way), off2 = 1.0 - along * along;
      if (along < 0.0 || off2 > wide * wide) return;
      float half_ = sqrt(wide * wide - off2), T = 1.0; vec3 glow = vec3(0.0);
      for (int i = 0; i < 40; i++) {
        if (float(i) >= steps) break;
        vec3 p = dir * (along - half_ + 2.0 * half_ * (float(i) + 0.5) / steps), q = p - way;
        float in_ = 1.0 - length(q) / wide;
        vec3 w = p * 6.5 + seed;
        w += 1.5 * vec3(cl_n3(w * 0.7), cl_n3(w * 0.7 + 7.0), cl_n3(w * 0.7 + 13.0));
        float n = cl_fbm(w), d = clamp((n - 0.62 + 0.42 * in_) * 5.0, 0.0, 1.0) * smoothstep(0.0, 0.35, in_);
        float a = 1.0 - exp(-d * half_ * 26.0 / steps);
        vec3 c = mix(edge * 0.55, core, smoothstep(0.25, 0.8, in_ + 0.5 * (n - 0.5)));
        c *= 0.35 + 1.3 * smoothstep(0.35, 0.75, cl_n3(w * 1.9 + 3.0));   // darker lanes of dust
        glow += T * a * c; T *= 1.0 - a * 0.75;
      }
      col = col * T + glow * 0.5;
    }
    void main() {
      vec3 dir = normalize(vDir);
      float river = exp(-pow(dot(dir, normalize(vec3(0.35, 0.6, 0.72))) * 3.4, 2.0));
      vec3 col = mix(vec3(0.003, 0.006, 0.02), vec3(0.008, 0.012, 0.036), 0.5 + 0.5 * dir.y);
      float haze = cl_fbm(dir * 3.0 + 5.0);
      col += vec3(0.012, 0.012, 0.034) * haze + river * (0.4 + 0.9 * cl_fbm(dir * 7.0)) * vec3(0.04, 0.045, 0.085);
      ${NEBULAE.map((n, i) => `nebula(col, dir, ${vec(new THREE.Vector3(...n.way).normalize().toArray())}, ${n.wide.toFixed(3)}, ${vec(new THREE.Color(n.edge).toArray())}, ${vec(new THREE.Color(n.core).toArray())}, ${(i * 3.7).toFixed(1)});`).join("\n      ")}
      gl_FragColor = vec4(col, 1.0);
    }`,
  side: THREE.BackSide,
  depthWrite: false,
});
/** the nebulae, painted on the first frame and when their quality changes */
const cubes = new Map();
const U_SKY = {
  nebulae: { value: /** @type {THREE.Texture | null} */ (null) },
};
/** @param {number} level 0 to 2 */
export function paintSky(level) {
  if (!cubes.has(level)) {
    const size = [64, 384, 768][level] / (IS_TOUCH ? 1.5 : 1);
    const target = new THREE.WebGLCubeRenderTarget(size, {
      type: THREE.HalfFloatType,
    });
    const eye = new THREE.CubeCamera(1, 1000, target),
      room = new THREE.Scene();
    room.add(new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), paintMat));
    paintMat.uniforms.steps.value = [12, 24, 40][level];
    eye.update(renderer, room);
    cubes.set(level, target.texture);
  }
  U_SKY.nebulae.value = cubes.get(level);
}
export const skyMat = new THREE.ShaderMaterial({
  uniforms: { ...U_SKY, cloudTime: U_CLOUD.cloudTime },
  vertexShader: outer,
  fragmentShader: `varying vec3 vDir; uniform samplerCube nebulae; uniform float cloudTime;
    float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
    // one star at most in each cell of a grid on the sides of a cube
    vec3 stars(vec3 dir, float many, float rare, float size) {
      vec3 a = abs(dir); vec2 f; float side;
      if (a.x > a.y && a.x > a.z) { f = dir.yz / a.x; side = dir.x > 0.0 ? 0.0 : 1.0; }
      else if (a.y > a.z) { f = dir.xz / a.y; side = dir.y > 0.0 ? 2.0 : 3.0; }
      else { f = dir.xy / a.z; side = dir.z > 0.0 ? 4.0 : 5.0; }
      vec2 at = f * many, cell = floor(at); vec3 key = vec3(cell, side);
      float h = hash(key);
      if (h < rare) return vec3(0.0);
      vec2 mid = 0.25 + 0.5 * vec2(hash(key + 1.0), hash(key + 2.0));
      float d = length(at - cell - mid), px = max(fwidth(at.x), fwidth(at.y));
      float bright = pow(hash(key + 3.0), 3.0) * 0.9 + 0.12, r = max(size, px * 0.8);
      float twinkle = 0.75 + 0.25 * sin(cloudTime * (1.0 + 2.0 * hash(key + 4.0)) + h * 900.0);
      vec3 tint = mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.86, 0.7), hash(key + 5.0));
      return tint * bright * twinkle * smoothstep(r, 0.0, d) * min(1.0, size * size / (r * r) * 2.0);
    }
    void main() {
      vec3 dir = normalize(vDir);
      vec3 col = textureCube(nebulae, vec3(-dir.x, dir.yz)).rgb;
      col += (stars(dir, 90.0, 0.86, 0.12) * 1.6 + stars(dir.yzx, 34.0, 0.93, 0.075) * 2.6) * (1.0 - 0.5 * clamp(dot(col, vec3(1.2)), 0.0, 1.0));
      col += (hash(gl_FragCoord.xyy) - 0.5) / 400.0;   // breaks up the bands of a dark sky
      gl_FragColor = vec4(col, 1.0);
    }`,
  side: THREE.BackSide,
  depthWrite: false,
});
/** @type {THREE.Mesh<THREE.BufferGeometry, THREE.Material>} */
export const sky = new THREE.Mesh(
  new THREE.SphereGeometry(1400, 24, 12),
  skyMat,
);
sky.frustumCulled = false;
sky.renderOrder = 10; // drawn last, so the shader only runs where the sky shows
scene.add(sky);
