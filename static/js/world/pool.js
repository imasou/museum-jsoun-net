// @ts-check
// The water of the fountain on the first planet: the old sea's shader (branch
// saved/day-night-sky) made small, and the sheet of water that falls into it.
import * as THREE from "three";
import { GRAVITY } from "../core/orbit.js";
import { U_WAKE } from "../core/config.js";
import { U_CLOUD } from "./clouds.js";
import { footing, worlds } from "./place.js";

// deep water waves travel by w^2 = g k: how close together the rings are gives
// how fast they run
const RINGS = 9,
  BEAT = Math.sqrt(GRAVITY * RINGS);
const NOISE_GLSL = `float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
    float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 3; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }`;

const surfaceMat = (/** @type {number} */ r, /** @type {number} */ foot) =>
  new THREE.ShaderMaterial({
    uniforms: {
      time: U_CLOUD.cloudTime,
      size: { value: new THREE.Vector2(r, foot) },
    },
    vertexShader: `varying vec2 at; varying vec3 toYou;
    void main() {
      at = position.xz; vec4 p = modelMatrix * vec4(position, 1.0);
      toYou = (vec4(cameraPosition - p.xyz, 0.0) * modelMatrix).xyz;
      gl_Position = projectionMatrix * viewMatrix * p;
    }`,
    fragmentShader: `uniform float time; uniform vec2 size; varying vec2 at; varying vec3 toYou;
    ${NOISE_GLSL}
    float height(vec2 p) {
      vec2 q = p + 0.5 * vec2(fbm(p * 0.7 + time * 0.1), fbm(p * 0.7 - time * 0.12 + 5.0));   // domain warp: the swell never tiles
      float r = length(p);
      return fbm(q * 1.6 + vec2(time * 0.35, time * 0.2)) * 0.12 + fbm(q * 5.0 - vec2(time * 0.5, 0.0)) * 0.03
        + 0.014 * sin((r - size.y) * ${RINGS.toFixed(1)} - time * ${BEAT.toFixed(3)}) * exp(-abs(r - size.y) * 1.3);   // rings from where the water comes down
    }
    void main() {
      vec3 V = normalize(toYou);
      float e = 0.03, h0 = height(at), r = length(at);
      vec3 n = normalize(vec3(-(height(at + vec2(e, 0.0)) - h0) / e, 1.0, -(height(at + vec2(0.0, e)) - h0) / e));
      float shore = size.x - r;   // distance from the rim
      vec3 col = mix(vec3(0.004, 0.02, 0.05), vec3(0.01, 0.06, 0.11), smoothstep(0.25, 0.7, fbm(at * 0.8 + 3.0)));
      col = mix(col, vec3(0.035, 0.13, 0.14), exp(-shore * 2.2) * 0.7);   // shallower and greener by the rim
      float f = pow(1.0 - max(dot(n, V), 0.0), 4.0);
      col = mix(col, vec3(0.10, 0.12, 0.24), clamp(f, 0.0, 1.0) * 0.85);   // the night sky at grazing angles
      float foam = smoothstep(0.16, 0.0, abs(r - size.y) - 0.1 * noise(at * 7.0 + time)) * (0.35 + 0.65 * noise(at * 16.0 - time * 1.5));
      foam += 0.35 * smoothstep(0.1, 0.0, shore + 0.05 * sin(time * 1.3 + noise(at * 3.0) * 6.0));
      col = mix(col, vec3(0.42, 0.5, 0.58), clamp(foam, 0.0, 1.0) * 0.55);
      vec3 back = reflect(-V, n);
      col += vec3(0.55, 0.62, 0.85) * pow(max(dot(back, normalize(vec3(-0.5, 0.78, 0.42))), 0.0), 160.0) * 0.6;   // starlight
      col += vec3(1.0, 0.6, 0.28) * pow(max(dot(back, normalize(vec3(0.8, 0.45, 0.2))), 0.0), 60.0) * 0.35;   // and the lamps
      gl_FragColor = vec4(col, 1.0);
    }`,
  });
/** the bright net that waves draw on whatever is under or over them */
const NET_GLSL = `${NOISE_GLSL}
    float net(vec2 p, float t) {
      vec2 q = p + 0.7 * vec2(fbm(p * 0.9 + t * 0.13), fbm(p * 0.9 - t * 0.11 + 4.0));
      float a = 1.0 - abs(2.0 * noise(q * 1.7 + t * 0.21) - 1.0), b = 1.0 - abs(2.0 * noise(q * 2.3 - t * 0.17 + 9.0) - 1.0);
      return pow(a * b, 3.0);
    }`;
const indoors = (/** @type {string} */ body, /** @type {any} */ uniforms) =>
  new THREE.ShaderMaterial({
    uniforms: { time: U_CLOUD.cloudTime, wake: U_WAKE, ...uniforms },
    vertexShader: `varying vec2 at; varying vec3 toYou;
    void main() {
      at = position.xz; vec4 p = modelMatrix * vec4(position, 1.0);
      toYou = (vec4(cameraPosition - p.xyz, 0.0) * modelMatrix).xyz;
      gl_Position = projectionMatrix * viewMatrix * p;
    }`,
    fragmentShader: `uniform float time, wake; uniform vec2 size, flow; varying vec2 at; varying vec3 toYou;
    ${NET_GLSL}
    void main() { ${body} }`,
    ...{ transparent: true, depthWrite: false },
  });
const flat = (/** @type {number} */ w, /** @type {number} */ d) =>
  new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
/** clear water in a basin indoors, w by d; `flow`: which way it runs, in m/s
 * @param {number} w @param {number} d @param {[number, number]} [flow] */
export function indoorWater(w, d, flow = [0, 0]) {
  const mat = indoors(
    `vec2 p = at - flow * time;
      vec3 V = normalize(toYou); float e = 0.06;
      vec2 slope = 0.05 * vec2(fbm(p * 2.2 + vec2(e, time * 0.4)) - fbm(p * 2.2 + vec2(-e, time * 0.4)), fbm(p * 2.2 + vec2(0.0, time * 0.4 + e)) - fbm(p * 2.2 + vec2(0.0, time * 0.4 - e))) / e;
      vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
      float edge = min(size.x * 0.5 - abs(at.x), size.y * 0.5 - abs(at.y));
      vec3 col = mix(vec3(0.015, 0.17, 0.2), vec3(0.06, 0.36, 0.37), exp(-edge * 0.8));
      col += vec3(0.3, 0.6, 0.52) * net(p * 0.8, time * 2.0) * 0.5;
      float f = 0.04 + 0.96 * pow(1.0 - max(dot(n, V), 0.0), 4.0);
      col = mix(col, vec3(0.62, 0.5, 0.36) * (0.35 + 0.65 * wake), f * 0.75);   // the lit room above, at grazing angles
      vec3 back = reflect(-V, n);
      col += wake * vec3(1.0, 0.72, 0.42) * pow(max(dot(back, normalize(vec3(0.25, 0.8, -0.5))), 0.0), 90.0) * 0.7;
      col += 0.16 * smoothstep(0.07, 0.0, edge + 0.03 * sin(time * 1.4 + noise(at * 3.0) * 6.0));
      gl_FragColor = vec4(col, mix(0.72, 0.96, f));`,
    {
      size: { value: new THREE.Vector2(w, d) },
      flow: { value: new THREE.Vector2(...flow) },
    },
  );
  const m = new THREE.Mesh(flat(w, d), mat);
  m.renderOrder = 4;
  m.userData.moves = true;
  return m;
}
/** the light that water throws on a ceiling, w by d */
export function ripplesOver(/** @type {number} */ w, /** @type {number} */ d) {
  const mat = indoors(
    `vec2 far = abs(at) / (size * 0.5);
      float fade = (1.0 - smoothstep(0.35, 1.0, far.x)) * (1.0 - smoothstep(0.35, 1.0, far.y));
      gl_FragColor = vec4(vec3(0.62, 0.95, 0.85) * net(at * 0.62, time * 1.6) * fade * (0.3 + 0.7 * wake) * 0.75, 1.0);`,
    {
      size: { value: new THREE.Vector2(w, d) },
      flow: { value: new THREE.Vector2() },
    },
  );
  mat.blending = THREE.AdditiveBlending;
  const m = new THREE.Mesh(flat(w, d).rotateX(Math.PI), mat);
  m.renderOrder = 4;
  m.userData.moves = true;
  return m;
}
/** @param {import("./place.js").Planet} p @param {{ x: number, z: number }} o */
function lay(p, { x, z }, high = 0, /** @type {THREE.Mesh} */ m) {
  const { at, up, q } = footing(p, x, z);
  m.position.set(...at).addScaledVector(new THREE.Vector3(...up), high);
  m.quaternion.fromArray(q);
  worlds[p.i].add(m);
}
/** open water, r across, at a height over (x, z) of a planet's plan; `foot`: how
 * far from the middle more water falls into it
 * @param {import("./place.js").Planet} p
 * @param {{ x: number, z: number, r: number, high: number, foot: number }} o */
export function water(p, o) {
  const geo = new THREE.CircleGeometry(o.r, 48).rotateX(-Math.PI / 2);
  lay(p, o, o.high, new THREE.Mesh(geo, surfaceMat(o.r, o.foot)));
}

/** a sheet of water over the edge of a bowl. It leaves the edge with a little
 * speed and falls freely, so it thins and breaks up on its way down.
 * @param {import("./place.js").Planet} p
 * @param {{ x: number, z: number, r: number, from: number, to: number }} o */
export function waterfall(p, o) {
  const drop = o.from - o.to,
    out = 0.55, // m/s
    long = Math.sqrt((2 * drop) / GRAVITY);
  const path = Array.from({ length: 9 }, (_, i) => {
    const t = (i / 8) * long;
    return new THREE.Vector2(o.r + out * t, -(GRAVITY * t * t) / 2);
  });
  const mat = new THREE.ShaderMaterial({
    uniforms: { time: U_CLOUD.cloudTime },
    vertexShader:
      "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float time; varying vec2 vUv;
    ${NOISE_GLSL}
    void main() {
      // v runs evenly in time along the fall, so the streaks speed up as they drop
      float t = vUv.y * ${long.toFixed(3)} - time, a = vUv.x * 60.0;
      float s = noise(vec2(a, t * 9.0)) * 0.6 + noise(vec2(a * 2.7, t * 16.0)) * 0.4;
      float body = smoothstep(0.3 + 0.32 * vUv.y, 0.75, s);
      gl_FragColor = vec4(mix(vec3(0.05, 0.13, 0.19), vec3(0.45, 0.55, 0.66), body), 0.16 + 0.5 * body);
    }`,
    ...{ transparent: true, depthWrite: false, side: THREE.DoubleSide },
  });
  const m = new THREE.Mesh(new THREE.LatheGeometry(path, 48), mat);
  m.renderOrder = 4;
  lay(p, o, o.from, m);
}
