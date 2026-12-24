// @ts-check
// Small lights that drift over the grass.
import * as THREE from "three";
import { scene } from "../core/renderer.js";
import { U_CLOUD, WIND_GLSL } from "../world/clouds.js";
import { U_LAND } from "./blades.js";
import { GROUND_GLSL } from "./shader.js";

const MOTES = 700;
export const moteGeo = new THREE.BufferGeometry();
moteGeo.setAttribute(
  "position",
  new THREE.BufferAttribute(new Float32Array(MOTES * 3), 3),
);
moteGeo.setAttribute(
  "seed",
  new THREE.Float32BufferAttribute(
    Array.from({ length: MOTES * 3 }, () => Math.random()),
    3,
  ),
);
export const motes = new THREE.Points(
  moteGeo,
  new THREE.ShaderMaterial({
    uniforms: {
      cloudTime: U_CLOUD.cloudTime,
      ...U_LAND,
    },
    vertexShader: `attribute vec3 seed; uniform float cloudTime; varying float vA; varying vec3 vTint;
    ${WIND_GLSL}
    ${GROUND_GLSL}
    void main() {
      const float box = 44.0;
      float own = seed.x * 57.0 + seed.y * 13.0;
      vec3 drift = windWay * 0.5 * cloudTime + 0.7 * sin(cloudTime * vec3(0.31, 0.23, 0.27) + own * vec3(1.0, 1.7, 2.3));
      vec3 wp = cameraPosition + mod(seed * box + drift - cameraPosition + 0.5 * box, box) - 0.5 * box;
      vec3 out_ = wp - ball; float far = length(out_);
      // over the level top or over the ball, whichever ground is lower
      float high = out_.y > 0.0 && length(out_.xz) < shape.x ? out_.y - shape.y : far - shape.w;
      float edge = length(wp - cameraPosition) / (0.5 * box);
      float beat = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(cloudTime * (0.6 + seed.z) + own), 2.0);
      vA = (1.0 - smoothstep(0.6, 1.0, edge)) * smoothstep(0.2, 0.7, high) * (1.0 - smoothstep(3.0, 7.0, high)) * beat;
      if (vA > 0.0) vA *= clearAt(out_ / far);   // over the grass, not indoors
      vTint = mix(vec3(1.0, 0.86, 0.42), vec3(0.78, 1.0, 0.5), step(0.6, seed.z));
      vec4 mv = viewMatrix * vec4(wp, 1.0);
      gl_PointSize = clamp(70.0 / max(-mv.z, 0.5), 2.0, 14.0);
      gl_Position = projectionMatrix * mv;
    }`,
    fragmentShader: `varying float vA; varying vec3 vTint;
    void main() {
      float d = length(gl_PointCoord - 0.5) * 2.0, a = max(1.0 - d, 0.0);
      gl_FragColor = vec4((vTint * a * a + smoothstep(0.35, 0.0, d)) * vA, 0.0);
    }`,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    depthWrite: false,
    transparent: true,
  }),
);
motes.frustumCulled = false;
scene.add(motes);
