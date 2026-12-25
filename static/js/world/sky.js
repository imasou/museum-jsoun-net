// @ts-check
// The sky: black, with stars all round and a faint river of them. (The sky with its
// sun, moon and sea is kept on the branch saved/day-night-sky, and the nebulae on
// saved/planet-landmarks.)
import * as THREE from "three";
import { CLOUD_GLSL, U_CLOUD } from "./clouds.js";
import { scene } from "../core/renderer.js";

export const skyMat = new THREE.ShaderMaterial({
  uniforms: { cloudTime: U_CLOUD.cloudTime },
  vertexShader:
    "varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position, 1.0); }",
  fragmentShader: `varying vec3 vDir; uniform float cloudTime;
    ${CLOUD_GLSL}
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
      float river = exp(-pow(dot(dir, normalize(vec3(0.35, 0.6, 0.72))) * 3.4, 2.0));
      vec3 col = vec3(0.0003, 0.0004, 0.0012);
      if (river > 0.02) col += river * pow(cl_fbm(dir * 6.0 + 2.0), 2.2) * vec3(0.012, 0.012, 0.022);
      col += stars(dir, 90.0, 0.86, 0.12) * 2.2 + stars(dir.yzx, 34.0, 0.93, 0.075) * 3.4;
      col += (hash(gl_FragCoord.xyy) - 0.5) / 700.0;   // breaks up the bands of a dark sky
      gl_FragColor = vec4(max(col, 0.0), 1.0);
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
