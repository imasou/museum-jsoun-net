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
/** the shapes: `wide` as an angle, two colours, `long` how much narrower it is one
 * way than the other, `flat` the same front to back, `twist` how far it is wound
 * up, `hole` how much of a ring it is, `arms` how many arms or rays, `clear` how
 * clearly it has them, `pinch` how thin its waist is, `tail` how far it trails off
 * to one side
 * @typedef {{ wide: number, edge: number, core: number, long?: number, flat?: number, twist?: number,
 *   hole?: number, arms?: number, clear?: number, pinch?: number, tail?: number }} Shape */
/** @type {Shape[]} */
const SHAPES = [
  // a long torn veil, and a spiral with two arms
  { wide: 0.62, edge: 0x4a1fb8, core: 0xe070b8, long: 3.2, twist: 0.4 },
  {
    ...{ wide: 0.46, edge: 0x1746b8, core: 0x86d8ff, long: 1.3, flat: 2.5 },
    ...{ twist: 4.2, arms: 2, clear: 1 },
  },
  // an hourglass
  {
    ...{ wide: 0.42, edge: 0x1a6f8c, core: 0xffb080, long: 1.1, flat: 1.1 },
    ...{ pinch: 1, twist: 0.3 },
  },
  // a smoke ring
  { wide: 0.36, edge: 0x7a2f8c, core: 0xffb48a, hole: 1, flat: 2, twist: 0.6 },
  // a comet's head with its tail
  { wide: 0.56, edge: 0x12509c, core: 0x9af0e0, long: 2.4, tail: 1 },
  // a flower of five petals
  {
    ...{ wide: 0.34, edge: 0x8c2a54, core: 0xffc07a, flat: 1.6, twist: 0.9 },
    ...{ arms: 5, clear: 0.9 },
  },
  // a pillar of cloud
  { wide: 0.44, edge: 0x24389c, core: 0xc09aff, long: 2.6, tail: 0.5 },
  // a galaxy seen aslant, wound the other way
  {
    ...{ wide: 0.4, edge: 0x5a1f90, core: 0xf0a0d8, flat: 4, twist: -5.5 },
    ...{ arms: 3, clear: 0.9 },
  },
  // a bubble, a thin shell all round
  { wide: 0.3, edge: 0x155f96, core: 0x90e0e0, hole: 0.85 },
  // a burst with many rays
  {
    ...{ wide: 0.38, edge: 0x7a3a1c, core: 0xffd890, flat: 1.2, twist: 0.2 },
    ...{ arms: 9, clear: 0.7 },
  },
  // a small round knot, and wings that hardly touch
  { wide: 0.22, edge: 0x2a5f3c, core: 0xd0f0a0, twist: 1.8 },
  {
    ...{ wide: 0.48, edge: 0x3a1f9c, core: 0xff90b0, long: 0.8, flat: 1.6 },
    ...{ pinch: 0.8, twist: 1.5 },
  },
];
/** chance, but the same for everyone, so that you can point one out to a friend */
let luck = 11;
const roll = () => {
  luck = (Math.imul(luck, 1664525) + 1013904223) >>> 0;
  return luck / 2 ** 32;
};
/** a direction, all as likely */
const anyway = () => {
  const y = 2 * roll() - 1,
    a = 2 * Math.PI * roll(),
    s = Math.sqrt(1 - y * y);
  return new THREE.Vector3(s * Math.cos(a), y, s * Math.sin(a));
};
/** each shape somewhere in the sky, clear of the others, and turned any way but
 * edge on @type {(Shape & { way: THREE.Vector3, turn: THREE.Matrix4 })[]} */
const NEBULAE = [];
for (const shape of SHAPES) {
  let way = anyway();
  const apart = (/** @type {number} */ k) =>
    NEBULAE.every((o) => o.way.angleTo(way) > (o.wide + shape.wide) * k);
  for (let i = 0; i < 400 && !apart(1.05 - i * 0.001); i++) way = anyway();
  const face = way.clone().addScaledVector(anyway(), 0.9).normalize(),
    turn = new THREE.Matrix4().lookAt(face, new THREE.Vector3(), anyway());
  NEBULAE.push({ ...shape, way, turn });
}
const vec = (/** @type {number[]} */ v) =>
  `vec3(${v.map((x) => x.toFixed(4)).join(", ")})`;
/** the line of the shader that paints one of them */
function paintOne(
  /** @type {Shape & { way: THREE.Vector3, turn: THREE.Matrix4 }} */ o,
  /** @type {number} */ i,
) {
  const { long = 1, flat = 1, twist = 0, hole = 0 } = o,
    { arms = 0, clear = 0, pinch = 0, tail = 0 } = o,
    turn = new THREE.Matrix3().setFromMatrix4(o.turn).elements;
  const colours = [o.edge, o.core].map((c) =>
    vec(new THREE.Color(c).toArray()),
  );
  return `nebula(col, dir, ${[
    ...[vec(o.way.toArray()), o.wide.toFixed(3), ...colours],
    `mat3(${turn.map((v) => v.toFixed(4)).join(", ")})`,
    ...[vec([long, flat, twist]), vec([hole, arms, clear])],
    ...[`vec2(${pinch.toFixed(2)}, ${tail.toFixed(2)})`, (i * 3.7).toFixed(1)],
  ].join(", ")});`;
}
const paintMat = new THREE.ShaderMaterial({
  uniforms: { steps: { value: 40 } },
  vertexShader: outer,
  fragmentShader: `varying vec3 vDir; uniform float steps;
    ${CLOUD_GLSL}
    // a cloud round the point at way, marched through as the day's clouds were.
    // turn: its axes; shape: how narrow, how flat, how far it is wound up; form: ring,
    // number of arms, how clear they are; more: waist, tail
    void nebula(inout vec3 col, vec3 dir, vec3 way, float wide, vec3 edge, vec3 core, mat3 turn, vec3 shape, vec3 form, vec2 more, float seed) {
      float along = dot(dir, way), off2 = 1.0 - along * along;
      if (along < 0.0 || off2 > wide * wide) return;
      float half_ = sqrt(wide * wide - off2), T = 1.0; vec3 glow = vec3(0.0);
      for (int i = 0; i < 40; i++) {
        if (float(i) >= steps) break;
        vec3 p = dir * (along - half_ + 2.0 * half_ * (float(i) + 0.5) / steps) - way;
        vec3 q = p * turn / wide;
        float a0 = shape.z * length(q.xy);
        q.xy = mat2(cos(a0), -sin(a0), sin(a0), cos(a0)) * q.xy;
        q.yz *= mix(1.0, 1.0 / (0.16 + 1.25 * abs(q.x)), more.x);
        q.yz *= mix(1.0, 0.7 + 2.2 * smoothstep(0.5, -0.9, q.x), more.y);
        q.x = mix(q.x, q.x < 0.55 ? (q.x - 0.55) * 0.62 : (q.x - 0.55) * 2.6, more.y);
        q.yz *= shape.xy;
        float r = length(q), in_ = mix(1.0 - r, 1.0 - abs(r - 0.6) / 0.3, form.x);
        in_ -= form.z * smoothstep(0.1, 0.35, r) * (0.35 - 0.5 * cos(form.y * atan(q.y, q.x)));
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
      ${NEBULAE.map(paintOne).join("\n      ")}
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
