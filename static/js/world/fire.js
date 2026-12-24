// @ts-check
// Fire, smoke and sparks. None of it is solid: every piece is a flat picture
// that turns to face you, drawn by a shader from drifting noise.
import * as THREE from "three";
import { U_WAKE } from "../core/config.js";
import { U_CLOUD } from "./clouds.js";
import { NOISE } from "./grain.js";

const FLAME = 0,
  SMOKE = 1,
  SPARK = 2,
  GLOW = 3,
  BEAM = 4,
  MOTE = 5; // the last two are magic light: the launchers

export const fireMat = new THREE.ShaderMaterial({
  uniforms: {
    cloudTime: U_CLOUD.cloudTime,
    wake: U_WAKE,
    noise: NOISE,
  },
  vertexShader: `attribute vec4 fire; attribute vec2 kind; attribute vec3 way; uniform float cloudTime, wake;
    varying vec2 vAt; varying vec4 vKind; varying float vLit;   // kind, seed, life, width
    void main() {
      vec3 p = (modelMatrix * vec4(position, 1.0)).xyz;
      vec3 right = vec3(viewMatrix[0].x, viewMatrix[1].x, viewMatrix[2].x), up = vec3(viewMatrix[0].y, viewMatrix[1].y, viewMatrix[2].y);
      vec3 tall = normalize(mat3(modelMatrix) * way), toYou = cameraPosition - p;   // the way up here
      vec3 flat_ = normalize(cross(tall, toYou) + right * 1e-4);
      float rate = kind.x > 0.5 && kind.x < 1.5 ? 0.1 : 0.42, life = fract(cloudTime * rate + kind.y);
      float w = fire.z, h = fire.w, x = fire.x, y = fire.y * 2.0 - 1.0;
      vLit = kind.x > 3.5 ? 1.0 : smoothstep(kind.y * 0.8, kind.y * 0.8 + 0.16, wake);   // one lamp after another
      if (kind.x < 0.5) p += flat_ * x * w + tall * fire.y * h;
      else if (kind.x < 1.5) {
        p += vec3(-0.3, 0.0, -0.1) * life * life * h + flat_ * 0.2 * w * sin(life * 9.0 + kind.y * 40.0) + tall * life * h;
        p += (right * x + up * y) * w * (0.4 + 1.5 * life);
      } else if (kind.x < 2.5 || kind.x > 4.5) {
        float a = kind.y * 50.0 + life * 5.0, out_ = kind.x > 4.5 ? 0.22 : 0.16 * life;
        vec3 side = normalize(cross(tall, vec3(0.31, 0.2, 0.93)));
        p += (side * sin(a) + cross(tall, side) * cos(a * 1.3)) * out_ * h + tall * life * h + (right * x + up * y) * w * (1.0 - life);
      } else if (kind.x < 3.5) {
        // a halo is brought in front of its lamp, and made smaller to match, so that the lamp does not cut it
        float far = length(toYou), near_ = min(w, far * 0.6);
        p += toYou / far * near_ + (right * x + up * y) * w * (1.0 - near_ / far);
      } else p += flat_ * x * w + tall * fire.y * h;
      vAt = fire.xy; vKind = vec4(kind, life, w);
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: `precision highp sampler3D; uniform sampler3D noise; uniform float cloudTime;
    varying vec2 vAt; varying vec4 vKind; varying float vLit;
    vec3 heatColour(float hot) {
      vec3 c = mix(vec3(0.75, 0.08, 0.015), vec3(1.0, 0.36, 0.05), smoothstep(0.0, 0.3, hot));
      c = mix(c, vec3(1.0, 0.7, 0.22), smoothstep(0.3, 0.65, hot));
      return mix(c, vec3(1.0, 0.94, 0.7), smoothstep(0.7, 1.05, hot));
    }
    vec4 candle(float x, float y, float seed) {
      float n = texture(noise, vec3(seed * 7.0, y * 0.05 - cloudTime * 0.3, seed * 3.0)).r - 0.5;
      float side = abs(x + n * 1.1 * y * y);
      float wide = 0.62 * sqrt(clamp(y * 5.0, 0.0, 1.0)) * pow(1.0 - y, 1.25);
      float heat = 1.0 - side / max(wide, 0.01), a = smoothstep(0.0, 0.25, heat) * smoothstep(0.0, 0.1, y);
      return vec4(heatColour(heat * 1.2 - y * 0.35) * a * 1.25, a * 0.8);
    }
    vec4 flame(float x, float y, float seed) {
      // tongues that rise, split and break off to a point
      float t = cloudTime;
      float lean = (texture(noise, vec3(seed * 7.0, y * 0.1 - t * 0.33, seed)).r - 0.5) * 1.1 * y;
      float u = x + lean;
      float tongue = texture(noise, vec3(u * 0.2 + seed * 3.0, y * 0.045 - t * 0.2, seed * 5.0)).r;
      float lick = texture(noise, vec3(u * 0.55 + seed, y * 0.11 - t * 0.55, seed * 2.0)).r;
      float body = 1.0 - pow(abs(u), 1.5);
      float heat = body * (1.0 - 0.45 * y * y) * (0.16 + 1.15 * tongue * tongue + 0.36 * tongue) - y * (0.55 + 0.75 * lick);
      float a = smoothstep(0.0, 0.07, heat) * smoothstep(0.0, 0.06, y + 0.02) * smoothstep(1.0, 0.82, y);
      return vec4(heatColour(heat * 2.3) * a * 1.2, a * 0.75);
    }
    void main() {
      vec2 at = vec2(vAt.x, vAt.y * 2.0 - 1.0);
      float seed = vKind.y, life = vKind.z, d = length(at);
      if (vKind.x < 0.5) gl_FragColor = vKind.w < 0.12 ? candle(vAt.x, vAt.y, seed) : flame(vAt.x, vAt.y, seed);
      else if (vKind.x < 1.5) {
        float n = texture(noise, vec3(at * 0.11 + seed * 9.0, seed * 5.0 + cloudTime * 0.02)).r;
        float a = smoothstep(1.0, 0.1, d + (n - 0.5) * 1.3) * smoothstep(0.0, 0.12, life) * (1.0 - life) * (1.0 - life) * 0.3;
        gl_FragColor = vec4(vec3(0.2, 0.2, 0.3) * a, a);
      } else if (vKind.x < 2.5) {
        float a = smoothstep(1.0, 0.2, d) * (1.0 - life);
        gl_FragColor = vec4(vec3(1.0, 0.55, 0.16) * a * 1.6, a * 0.5);
      } else if (vKind.x < 3.5) {
        float a = max(1.0 - d, 0.0), beat = 0.93 + 0.07 * sin(cloudTime * 7.0 + seed * 40.0) * sin(cloudTime * 3.1 + seed * 17.0);
        gl_FragColor = vec4(vec3(1.0, 0.52, 0.2) * a * a * beat * 0.42, 0.0);
      } else if (vKind.x < 4.5) {
        float n = texture(noise, vec3(vAt.x * 0.1 + seed, vAt.y * 0.35 - cloudTime * 0.16, seed)).r;
        float a = pow(max(1.0 - abs(vAt.x), 0.0), 1.6) * pow(1.0 - vAt.y, 1.5) * (0.35 + 0.9 * n) * smoothstep(0.0, 0.03, vAt.y);
        gl_FragColor = vec4(mix(vec3(1.0, 0.5, 0.16), vec3(1.0, 0.8, 0.42), vAt.y) * a * 0.75, 0.0);
      } else {
        float a = smoothstep(1.0, 0.1, d) * (1.0 - life) * smoothstep(0.0, 0.1, life);
        gl_FragColor = vec4(vec3(1.0, 0.82, 0.45) * a * 1.4, a * 0.2);
      }
      gl_FragColor *= vLit;
      if (gl_FragColor.a + gl_FragColor.r + gl_FragColor.b < 0.004) discard;
    }`,
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
});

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
/** a wood fire `r` across and `h` high: sheets of flame, sparks and a halo */
export const blaze = (
  /** @type {number} */ r,
  /** @type {number} */ h,
  x = 0,
  y = 0,
  z = 0,
  flat = 1,
) => [
  picture(FLAME, r * 1.25, h * 1.35, x, y, z),
  picture(FLAME, r * 0.9, h, x + r * 0.2, y, z + r * 0.3 * flat),
  picture(FLAME, r * 0.9, h * 1.1, x - r * 0.25, y, z - r * 0.25 * flat),
  ...Array.from({ length: 12 }, () =>
    picture(SPARK, 0.02, h * 2.2, x, y + h * 0.25, z),
  ),
  picture(GLOW, h * 2.4, h * 2.4, x, y + h * 0.4, z),
];
/** a shaft of cool light `h` high with motes rising in it */
export const beamOfLight = (
  /** @type {number} */ w,
  /** @type {number} */ h,
) => [
  picture(BEAM, w, h, 0, 0.1, 0),
  picture(BEAM, w * 0.45, h * 1.2, 0, 0.1, 0),
  ...Array.from({ length: 14 }, () => picture(MOTE, 0.06, w * 3.4, 0, 0.1, 0)),
];

/** all the pictures of one place as one mesh @param {THREE.Mesh[]} meshes */
export function mergeFire(meshes) {
  const n = meshes.length,
    position = new Float32Array(n * 12),
    fire = new Float32Array(n * 16),
    kind = new Float32Array(n * 8),
    way = new Float32Array(n * 12),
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
      way.set([m[4] / size, m[5] / size, m[6] / size], v * 3);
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
  geo.setAttribute("way", new THREE.BufferAttribute(way, 3));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  geo.computeBoundingSphere();
  if (geo.boundingSphere) geo.boundingSphere.radius += 8; // the shader spreads them out
  const out = new THREE.Mesh(geo, fireMat);
  out.renderOrder = 5; // after everything solid
  return out;
}
