// @ts-check
// Water that shines: the surface of the pool on the first planet.
import * as THREE from "three";
import { scene } from "../core/renderer.js";
import { U_CLOUD } from "./clouds.js";
import { GRAVITY } from "../core/orbit.js";
import { NOISE } from "./grain.js";
import { footing } from "./place.js";

// deep water waves travel by w^2 = g k: how close together the rings are gives
// how fast they run
const RINGS = 9,
  BEAT = Math.sqrt(GRAVITY * RINGS);
const waterMat = new THREE.ShaderMaterial({
  uniforms: { cloudTime: U_CLOUD.cloudTime, noise: NOISE },
  vertexShader: `varying vec2 at; varying vec3 toYou;
    void main() {
      at = position.xz; vec4 p = modelMatrix * vec4(position, 1.0);
      toYou = (vec4(cameraPosition - p.xyz, 0.0) * modelMatrix).xyz;
      gl_Position = projectionMatrix * viewMatrix * p;
    }`,
  fragmentShader: `precision highp sampler3D; uniform sampler3D noise; uniform float cloudTime; varying vec2 at; varying vec3 toYou;
    float wave(vec2 p) { return texture(noise, vec3(p * 0.09, cloudTime * 0.02)).r + 0.5 * texture(noise, vec3(p * 0.21 + 0.3, cloudTime * 0.035)).r; }
    void main() {
      float r = length(at), e = 0.03;
      float rings = 0.05 * sin(r * ${RINGS.toFixed(1)} - cloudTime * ${BEAT.toFixed(3)}) * exp(-r * 0.7);   // spreading from the stone in the middle
      vec2 slope = vec2(wave(at + vec2(e, 0.0)) - wave(at - vec2(e, 0.0)), wave(at + vec2(0.0, e)) - wave(at - vec2(0.0, e))) / e;
      vec3 n = normalize(vec3(-slope.x * 0.25 - rings * at.x / max(r, 0.1) * 6.0, 1.0, -slope.y * 0.25 - rings * at.y / max(r, 0.1) * 6.0));
      vec3 v = normalize(toYou);
      float graze = pow(1.0 - max(dot(n, v), 0.0), 3.0);
      // light from the bottom, bent into bright lines by the surface
      vec2 below = at - v.xz / max(v.y, 0.25) * 0.35 + slope * 0.25;
      float lines = pow(1.0 - abs(2.0 * texture(noise, vec3(below * 0.14, cloudTime * 0.03)).r - 1.0), 7.0);
      vec3 col = mix(vec3(0.02, 0.24, 0.34), vec3(0.04, 0.5, 0.55), exp(-r * 0.6)) + vec3(0.25, 0.85, 0.8) * lines * 0.55;
      col = mix(col, vec3(0.30, 0.26, 0.62), graze * 0.7);
      col += vec3(0.9, 0.95, 1.0) * pow(max(dot(reflect(-v, n), normalize(vec3(-0.5, 0.78, 0.42))), 0.0), 90.0);
      gl_FragColor = vec4(col, 1.0);
    }`,
});
/** still water, r across, at a height over (x, z) of a planet's plan
 * @param {import("./place.js").Planet} p @param {{ x: number, z: number, r: number, high: number }} o */
export function water(p, { x, z, r, high }) {
  const { at, up, q } = footing(p, x, z);
  const geo = new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, waterMat);
  m.position.set(...at).addScaledVector(new THREE.Vector3(...up), high);
  m.quaternion.fromArray(q);
  scene.add(m);
}
