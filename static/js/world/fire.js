// @ts-check
// Fire, smoke and sparks. None of it is solid: every piece is a flat picture
// that turns to face you, drawn by a shader from drifting noise. The WebGPU
// twin of the shader is gpu/fire.js.
import * as THREE from "three";
import { U_DAY } from "../core/config.js";
import { U_CLOUD } from "./clouds.js";
import { NOISE } from "./grain.js";

const FLAME = 0,
  SMOKE = 1,
  SPARK = 2,
  GLOW = 3;

export const fireMat = new THREE.ShaderMaterial({
  uniforms: {
    cloudTime: U_CLOUD.cloudTime,
    night: U_DAY.night,
    noise: NOISE,
  },
  vertexShader: `attribute vec4 fire; attribute vec2 kind; uniform float cloudTime;
    varying vec2 vAt; varying vec4 vKind;   // kind, seed, life, width
    void main() {
      vec3 p = (modelMatrix * vec4(position, 1.0)).xyz;
      vec3 right = vec3(viewMatrix[0].x, viewMatrix[1].x, viewMatrix[2].x), up = vec3(viewMatrix[0].y, viewMatrix[1].y, viewMatrix[2].y);
      float rate = kind.x < 1.5 ? 0.1 : 0.42, life = fract(cloudTime * rate + kind.y);
      float w = fire.z, h = fire.w, x = fire.x, y = fire.y * 2.0 - 1.0;
      if (kind.x < 0.5) p += normalize(vec3(right.x, 0.0, right.z)) * x * w + vec3(0.0, fire.y * h, 0.0);
      else if (kind.x < 1.5) {
        p += vec3(-0.34 * life * life * h + 0.2 * w * sin(life * 9.0 + kind.y * 40.0), life * h, -0.11 * life * life * h);
        p += (right * x + up * y) * w * (0.4 + 1.5 * life);
      } else if (kind.x < 2.5) {
        float a = kind.y * 50.0 + life * 5.0;
        p += vec3(sin(a) * 0.16 * h * life, life * h, cos(a * 1.3) * 0.16 * h * life) + (right * x + up * y) * w * (1.0 - life);
      } else p += normalize(cameraPosition - p) * 0.12 + (right * x + up * y) * w;
      vAt = fire.xy; vKind = vec4(kind, life, w);
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: `precision highp sampler3D; uniform sampler3D noise; uniform float cloudTime, night;
    varying vec2 vAt; varying vec4 vKind;
    vec4 flame(float x, float y, float seed, float wild) {
      float drift = cloudTime * 0.42;
      float n = texture(noise, vec3(x * 0.07 + seed * 7.0, y * 0.13 - drift, seed * 3.0)).r - 0.5;
      float fine = texture(noise, vec3(x * 0.2 + seed * 5.0, y * 0.26 - drift * 1.9, seed * 9.0)).r - 0.5;
      float side = abs(x + n * 2.0 * y * wild);
      float wide = 0.92 * sqrt(clamp(y * 3.2, 0.0, 1.0)) * pow(1.0 - y, 0.75);
      float heat = 1.0 - side / max(wide, 0.01) + fine * 1.5 * wild * (0.3 + y);
      float a = smoothstep(0.0, 0.3, heat) * (1.0 - smoothstep(0.86, 1.0, y));
      float hot = heat * 1.15 - y * 0.62;
      vec3 c = mix(vec3(0.85, 0.13, 0.02), vec3(1.0, 0.42, 0.06), smoothstep(-0.15, 0.25, hot));
      c = mix(c, vec3(1.0, 0.74, 0.26), smoothstep(0.2, 0.6, hot));
      c = mix(c, vec3(1.0, 0.95, 0.72), smoothstep(0.6, 0.95, hot));
      a *= smoothstep(0.0, 0.1, y) * 0.95;
      return vec4(c * a * 1.25, a * 0.8);
    }
    void main() {
      vec2 at = vec2(vAt.x, vAt.y * 2.0 - 1.0);
      float seed = vKind.y, life = vKind.z, d = length(at);
      if (vKind.x < 0.5) gl_FragColor = flame(vAt.x, vAt.y, seed, mix(0.3, 1.0, smoothstep(0.05, 0.25, vKind.w)));
      else if (vKind.x < 1.5) {
        float n = texture(noise, vec3(at * 0.11 + seed * 9.0, seed * 5.0 + cloudTime * 0.02)).r;
        float a = smoothstep(1.0, 0.1, d + (n - 0.5) * 1.3) * smoothstep(0.0, 0.12, life) * (1.0 - life) * (1.0 - life) * 0.34;
        gl_FragColor = vec4(mix(vec3(0.74, 0.72, 0.7), vec3(0.1, 0.11, 0.15), night) * a, a);
      } else if (vKind.x < 2.5) {
        float a = smoothstep(1.0, 0.2, d) * (1.0 - life);
        gl_FragColor = vec4(vec3(1.0, 0.55, 0.16) * a * 1.6, a * 0.5);
      } else {
        float a = max(1.0 - d, 0.0), beat = 0.92 + 0.08 * sin(cloudTime * 7.0 + seed * 40.0) * sin(cloudTime * 3.1 + seed * 17.0);
        gl_FragColor = vec4(vec3(1.0, 0.5, 0.17) * a * a * beat * mix(0.12, 0.5, night), 0.0);
      }
      if (gl_FragColor.a + gl_FragColor.r < 0.004) discard;
    }`,
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
});

/** what fires are drawn with: the WebGPU renderer puts its own in */
export const drawnWith = {
  material: /** @type {THREE.Material} */ (fireMat),
};
const CORNERS = [-1, 0, 1, 0, 1, 1, -1, 1];
let made = 0;
/** one picture: its foot at (x, y, z), `w` to either side and `h` high */
function picture(
  /** @type {number} */ kind,
  /** @type {number} */ w,
  /** @type {number} */ h,
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
) {
  const o = new THREE.Mesh(new THREE.BufferGeometry(), fireMat),
    seed = (++made * 0.618034) % 1;
  o.userData.fire = { kind, w, h, seed };
  o.position.set(x, y, z);
  return o;
}
/** a flame, and the halo round it */
export const flame = (
  /** @type {number} */ w,
  /** @type {number} */ h,
  x = 0,
  y = 0,
  z = 0,
  halo = h * 2.6,
) => [
  picture(FLAME, w, h, x, y, z),
  picture(GLOW, halo, halo, x, y + h * 0.4, z),
];
/** only the glow of a small light */
export const halo = (/** @type {number} */ r) => picture(GLOW, r, r, 0, 0, 0);
/** smoke or steam rising `h` metres from a puff `w` wide */
export const smoke = (
  /** @type {number} */ w,
  /** @type {number} */ h,
  x = 0,
  y = 0,
  z = 0,
  puffs = 9,
) => Array.from({ length: puffs }, () => picture(SMOKE, w, h, x, y, z));
/** a wood fire `r` across and `h` high: several flames, sparks and a halo */
export const blaze = (
  /** @type {number} */ r,
  /** @type {number} */ h,
  x = 0,
  y = 0,
  z = 0,
  flat = 1,
) => [
  ...Array.from({ length: 7 }, (_, i) => {
    const a = i * 2.4,
      out = i ? r * 0.55 : 0;
    return picture(
      FLAME,
      r * (i ? 0.5 : 0.8),
      h * (i ? 0.5 + ((i * 7) % 5) * 0.08 : 1),
      x + out * Math.cos(a),
      y,
      z + out * Math.sin(a) * flat,
    );
  }),
  ...Array.from({ length: 12 }, () =>
    picture(SPARK, 0.02, h * 2.2, x, y + h * 0.25, z),
  ),
  picture(GLOW, h * 2.4, h * 2.4, x, y + h * 0.4, z),
];

/** all the pictures of one place as one mesh @param {THREE.Mesh[]} meshes */
export function mergeFire(meshes) {
  const n = meshes.length,
    position = new Float32Array(n * 12),
    fire = new Float32Array(n * 16),
    kind = new Float32Array(n * 8),
    index = new Uint32Array(n * 6);
  meshes.forEach((o, i) => {
    o.updateWorldMatrix(true, false);
    const m = o.matrixWorld.elements,
      f = o.userData.fire,
      size = Math.hypot(m[4], m[5], m[6]);
    for (let c = 0; c < 4; c++) {
      const v = i * 4 + c;
      position.set([m[12], m[13], m[14]], v * 3);
      fire.set(
        [CORNERS[c * 2], CORNERS[c * 2 + 1], f.w * size, f.h * size],
        v * 4,
      );
      kind.set([f.kind, f.seed], v * 2);
    }
    index.set(
      [0, 1, 2, 0, 2, 3].map((k) => k + i * 4),
      i * 6,
    );
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geo.setAttribute("fire", new THREE.BufferAttribute(fire, 4));
  geo.setAttribute("kind", new THREE.BufferAttribute(kind, 2));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  geo.computeBoundingSphere();
  if (geo.boundingSphere) geo.boundingSphere.radius += 8; // the shader spreads them out
  const out = new THREE.Mesh(geo, drawnWith.material);
  out.renderOrder = 5; // after everything solid
  return out;
}
