// @ts-check
// Pale motes drifting downwind.
import * as THREE from "three";
import { U_CLOUD } from "../world/clouds.js";
import { GRASS_MASK_GLSL, U_GRASS, WIND } from "./mask.js";
import { scene } from "../core/renderer.js";

// pale motes on the wind: they show its direction and speed, and give the air some depth
const MOTES = 600;
export const moteGeo = new THREE.BufferGeometry();
moteGeo.setAttribute(
  "position",
  new THREE.Float32BufferAttribute(new Float32Array(MOTES * 3), 3),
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
    uniforms: { cloudTime: U_CLOUD.cloudTime, ...U_GRASS },
    vertexShader: `attribute vec3 seed; uniform float cloudTime; varying float vA;
    ${GRASS_MASK_GLSL}
    void main() {
      vec3 box = vec3(64.0, 8.0, 64.0);
      vec2 drift = vec2(${WIND.x.toFixed(2)}, ${WIND.y.toFixed(2)}) * 4.5 * cloudTime;
      vec2 off = mod(seed.xz * box.xz + drift - cameraPosition.xz + 0.5 * box.xz, box.xz) - 0.5 * box.xz;
      vec3 wp = vec3(cameraPosition.x + off.x, 0.3 + seed.y * box.y + 0.35 * sin(cloudTime * 1.3 + seed.x * 40.0), cameraPosition.z + off.y);
      float edge = max(abs(off.x), abs(off.y)) / (0.5 * box.x);
      vA = (1.0 - smoothstep(0.55, 0.95, edge)) * (wp.y > 5.0 ? 1.0 : grassOk(wp.xz)) * 0.8;
      vec4 mv = viewMatrix * vec4(wp, 1.0);
      gl_PointSize = clamp(34.0 / max(-mv.z, 0.5), 1.5, 5.0);
      gl_Position = projectionMatrix * mv;
    }`,
    fragmentShader: `varying float vA;
    void main() { float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(1.0, 0.96, 0.8, (1.0 - smoothstep(0.15, 0.5, d)) * vA); }`,
    transparent: true,
    depthWrite: false,
  }),
);
motes.frustumCulled = false;
scene.add(motes);
