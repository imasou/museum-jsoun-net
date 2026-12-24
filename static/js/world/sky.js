// @ts-check
// The sky: stars all round, a pale river of them, and nebulae: the clouds of the
// old daytime sky, hung far apart and lit from inside, each of its own shape. (That sky, with its sun,
// moon and sea, is kept on the branch saved/day-night-sky.) The nebulae are too
// far away to look different from anywhere, so they are painted once onto the inside
// of a cube, and only that picture moves.
import * as THREE from "three";
import { IS_TOUCH } from "../core/config.js";
import { CLOUD_GLSL, U_CLOUD } from "./clouds.js";
import { renderer, scene } from "../core/renderer.js";

const outer =
  "varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position, 1.0); }";
/** where each nebula is, how wide, its two colours, and its shape: `long` how much
 * narrower it is one way than the other, `turn` which way it lies, `twist` how far
 * it is wound up, `hole` how much of a ring it is, `arms` how clearly it has arms
 * @type {{ way: number[], wide: number, edge: number, core: number, long: number, turn: number, twist: number, hole: number, arms: number }[]} */
const NEBULAE = [
  // a long torn veil, a spiral, a ring, a pillar of cloud, a small knot, ...
  {
    ...{ way: [-0.75, 0.42, -0.62], wide: 0.7, edge: 0x4a1fb8, core: 0xe070b8 },
    ...{ long: 3.2, turn: 0.5, twist: 0.4, hole: 0, arms: 0 },
  },
  {
    ...{ way: [0.62, 0.6, -0.6], wide: 0.46, edge: 0x1746b8, core: 0x86d8ff },
    ...{ long: 1.5, turn: -0.5, twist: 4.2, hole: 0, arms: 1 },
  },
  {
    ...{ way: [0.12, 0.92, 0.3], wide: 0.42, edge: 0x7a2f8c, core: 0xffb48a },
    ...{ long: 1.25, turn: 0.9, twist: 0.6, hole: 1, arms: 0 },
  },
  {
    ...{ way: [-0.4, 0.25, 0.88], wide: 0.62, edge: 0x12509c, core: 0x7ad0f0 },
    ...{ long: 2.4, turn: 1.7, twist: 1.2, hole: 0, arms: 0.4 },
  },
  {
    ...{ way: [0.92, 0.12, 0.35], wide: 0.36, edge: 0x8c2a54, core: 0xffc07a },
    ...{ long: 1.1, turn: 0, twist: 2.2, hole: 0.4, arms: 0.5 },
  },
  {
    ...{ way: [-0.95, -0.25, 0.2], wide: 0.6, edge: 0x24389c, core: 0xc09aff },
    ...{ long: 2.8, turn: -0.9, twist: 0.3, hole: 0, arms: 0 },
  },
  {
    ...{ way: [0.25, -0.6, -0.75], wide: 0.46, edge: 0x5a1f90, core: 0xe080d0 },
    ...{ long: 1.3, turn: 0.4, twist: -3.6, hole: 0, arms: 1 },
  },
  {
    ...{ way: [0.1, -0.85, 0.5], wide: 0.5, edge: 0x155f96, core: 0x90e0e0 },
    ...{ long: 1.6, turn: 1.2, twist: 0.8, hole: 0.8, arms: 0 },
  },
];
const vec = (/** @type {number[]} */ v) =>
  `vec3(${v.map((x) => x.toFixed(4)).join(", ")})`;
const paintMat = new THREE.ShaderMaterial({
  uniforms: { steps: { value: 40 } },
  vertexShader: outer,
  fragmentShader: `varying vec3 vDir; uniform float steps;
    ${CLOUD_GLSL}
    // a cloud round the point at way, marched through as the day's clouds were.
    // shape: how narrow, which way it lies, how far it is wound up; form: ring, arms
    void nebula(inout vec3 col, vec3 dir, vec3 way, float wide, vec3 edge, vec3 core, vec3 shape, vec2 form, float seed) {
      float along = dot(dir, way), off2 = 1.0 - along * along;
      if (along < 0.0 || off2 > wide * wide) return;
      vec3 e1 = normalize(cross(way, vec3(0.13, 0.97, 0.21))), e2 = cross(way, e1);
      float half_ = sqrt(wide * wide - off2), T = 1.0; vec3 glow = vec3(0.0);
      for (int i = 0; i < 40; i++) {
        if (float(i) >= steps) break;
        vec3 p = dir * (along - half_ + 2.0 * half_ * (float(i) + 0.5) / steps) - way;
        vec3 q = vec3(dot(p, e1), dot(p, e2), dot(p, way)) / wide;
        float a0 = shape.y + shape.z * length(q.xy);
        q.xy = mat2(cos(a0), -sin(a0), sin(a0), cos(a0)) * q.xy;
        q.y *= shape.x;
        float r = length(q), in_ = mix(1.0 - r, 1.0 - abs(r - 0.6) / 0.36, form.x);
        in_ -= form.y * smoothstep(0.1, 0.35, r) * (0.35 - 0.5 * cos(2.0 * atan(q.y, q.x)));
        vec3 w = vec3(q.x * 2.4, q.y * 2.0, q.z * 2.4) + seed;
        w += 1.3 * vec3(cl_n3(w * 0.9), cl_n3(w * 0.9 + 7.0), cl_n3(w * 0.9 + 13.0));
        float n = cl_fbm(w * 1.25), d = clamp((n - 0.6 + 0.42 * in_) * 5.0, 0.0, 1.0) * smoothstep(0.0, 0.35, in_);
        float a = 1.0 - exp(-d * half_ * 24.0 / steps);
        vec3 c = mix(edge * 0.4, core, smoothstep(0.3, 0.85, in_ + 0.6 * (n - 0.5)));
        c *= 0.12 + 1.75 * smoothstep(0.34, 0.76, cl_n3(w * 2.1 + 3.0));   // darker lanes of dust
        glow += T * a * c; T *= 1.0 - a * 0.8;
      }
      col = col * T + glow * 0.62;
    }
    void main() {
      vec3 dir = normalize(vDir);
      float river = exp(-pow(dot(dir, normalize(vec3(0.35, 0.6, 0.72))) * 3.4, 2.0));
      vec3 col = mix(vec3(0.0008, 0.0014, 0.006), vec3(0.002, 0.0035, 0.015), 0.5 + 0.5 * dir.y);
      float haze = cl_fbm(dir * 3.0 + 5.0);
      col += vec3(0.006, 0.007, 0.026) * haze * haze + river * pow(cl_fbm(dir * 6.0 + 2.0), 2.2) * vec3(0.05, 0.05, 0.11);
      ${NEBULAE.map((n, i) => `nebula(col, dir, ${vec(new THREE.Vector3(...n.way).normalize().toArray())}, ${n.wide.toFixed(3)}, ${vec(new THREE.Color(n.edge).toArray())}, ${vec(new THREE.Color(n.core).toArray())}, ${vec([n.long, n.turn, n.twist])}, vec2(${n.hole.toFixed(2)}, ${n.arms.toFixed(2)}), ${(i * 3.7).toFixed(1)});`).join("\n      ")}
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
    // The nebulae churn: the picture is pushed along slow eddies, and before it is
    // stretched too far a fresh copy of it has faded in over the old one.
    vec3 churned(vec3 dir) {
      vec3 eddy = vec3(sin(dir.y * 9.0 + 1.3) + sin(dir.z * 13.0), sin(dir.z * 9.0 + 2.1) + sin(dir.x * 13.0), sin(dir.x * 9.0 + 0.4) + sin(dir.y * 13.0));
      float a = fract(cloudTime / 36.0), b = fract(a + 0.5);
      vec3 u = dir + cross(dir, eddy) * (a - 0.5) * 0.13, v = dir + cross(dir, eddy) * (b - 0.5) * 0.13;
      return mix(textureCube(nebulae, vec3(-u.x, u.yz)).rgb, textureCube(nebulae, vec3(-v.x, v.yz)).rgb, abs(2.0 * a - 1.0));
    }
    void main() {
      vec3 dir = normalize(vDir);
      vec3 col = churned(dir);
      col += (stars(dir, 90.0, 0.86, 0.12) * 2.2 + stars(dir.yzx, 34.0, 0.93, 0.075) * 3.4) * (1.0 - 0.5 * clamp(dot(col, vec3(1.2)), 0.0, 1.0));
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
