// @ts-check
// The water of the fountain on the first planet: the old sea's shader (branch
// saved/day-night-sky) made small, and the sheet of water that falls into it.
import * as THREE from "three";
import { GRAVITY } from "../core/orbit.js";
import { U_CLOUD } from "./clouds.js";
import { footing, worlds } from "./place.js";

/** @typedef {import("./place.js").Planet} Planet */
/** @typedef {ReturnType<typeof footing>} Foot */

// deep water waves travel by w^2 = g k: how close together the rings are gives
// how fast they run
const RINGS = 9,
  BEAT = Math.sqrt(GRAVITY * RINGS);
const NOISE_GLSL = `float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
    float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 3; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }`;

const surfaceMat = (
  /** @type {number} */ r,
  /** @type {number} */ foam,
  /** @type {number} */ wide,
) =>
  new THREE.ShaderMaterial({
    uniforms: {
      time: U_CLOUD.cloudTime,
      size: { value: new THREE.Vector3(r, foam, wide) },
    },
    vertexShader: `varying vec2 at; varying vec3 toYou;
    void main() {
      at = position.xz; vec4 p = modelMatrix * vec4(position, 1.0);
      toYou = (vec4(cameraPosition - p.xyz, 0.0) * modelMatrix).xyz;
      gl_Position = projectionMatrix * viewMatrix * p;
    }`,
    fragmentShader: `uniform float time; uniform vec3 size; varying vec2 at; varying vec3 toYou;
    ${NOISE_GLSL}
    // how far from where more water comes down: all round, or in one place to the +x
    float fallAt(vec2 p) { return size.z > 0.0 ? length(max(abs(p - vec2(size.y, 0.0)) - vec2(0.05, size.z), 0.0)) : length(p) - size.y; }
    float height(vec2 p) {
      vec2 q = p + 0.5 * vec2(fbm(p * 0.7 + time * 0.1), fbm(p * 0.7 - time * 0.12 + 5.0));   // domain warp: the swell never tiles
      float d = fallAt(p);
      return fbm(q * 1.6 + vec2(time * 0.35, time * 0.2)) * 0.12 + fbm(q * 5.0 - vec2(time * 0.5, 0.0)) * 0.03
        + 0.014 * sin(d * ${RINGS.toFixed(1)} - time * ${BEAT.toFixed(3)}) * exp(-abs(d) * 1.3);   // rings from where the water comes down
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
      float foam = smoothstep(0.16 + 0.4 * step(0.01, size.z), 0.0, abs(fallAt(at)) - 0.1 * noise(at * 7.0 + time)) * (0.35 + 0.65 * noise(at * 16.0 - time * 1.5));
      foam += 0.35 * smoothstep(0.1, 0.0, shore + 0.05 * sin(time * 1.3 + noise(at * 3.0) * 6.0));
      col = mix(col, vec3(0.42, 0.5, 0.58), clamp(foam, 0.0, 1.0) * 0.55);
      vec3 back = reflect(-V, n);
      col += vec3(0.55, 0.62, 0.85) * pow(max(dot(back, normalize(vec3(-0.5, 0.78, 0.42))), 0.0), 160.0) * 0.6;   // starlight
      col += vec3(1.0, 0.6, 0.28) * pow(max(dot(back, normalize(vec3(0.8, 0.45, 0.2))), 0.0), 60.0) * 0.35;   // and the lamps
      gl_FragColor = vec4(col, 1.0);
    }`,
  });
/** @param {Planet} p @param {{ x: number, z: number, foot?: Foot }} o */
function lay(
  p,
  { x, z, foot = footing(p, x, z) },
  high = 0,
  /** @type {THREE.Mesh} */ m,
) {
  const { at, up, q } = foot;
  m.position.set(...at).addScaledVector(new THREE.Vector3(...up), high);
  m.quaternion.fromArray(q);
  worlds[p.i].add(m);
}
/** open water, r across, at a height over (x, z) of a planet's plan; `foam`: how
 * far from the middle more water falls into it, all round or in one place, `wide` to
 * each side
 * @param {Planet} p
 * @param {{ x: number, z: number, r: number, high: number, foam: number, wide?: number, foot?: Foot }} o */
export function water(p, o) {
  const geo = new THREE.CircleGeometry(o.r, 48).rotateX(-Math.PI / 2);
  lay(p, o, o.high, new THREE.Mesh(geo, surfaceMat(o.r, o.foam, o.wide ?? 0)));
}

/** falling water: it leaves an edge with a little speed and falls freely, so it
 * thins and breaks up on its way down @param {number} drop @param {number} out m/s
 * @param {number} streaks across it @param {number} thick 0 a thin sheet, 1 white water */
function falling(drop, out, streaks, thick = 0) {
  const long = Math.sqrt((2 * drop) / GRAVITY);
  const path = Array.from({ length: 9 }, (_, i) => {
    const t = (i / 8) * long;
    return new THREE.Vector2(out * t, -(GRAVITY * t * t) / 2);
  });
  const mat = new THREE.ShaderMaterial({
    uniforms: { time: U_CLOUD.cloudTime },
    vertexShader:
      "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float time; varying vec2 vUv;
    ${NOISE_GLSL}
    void main() {
      // v runs evenly in time along the fall, so the streaks speed up as they drop
      float t = vUv.y * ${long.toFixed(3)} - time, a = vUv.x * ${streaks.toFixed(1)};
      float s = noise(vec2(a, t * 9.0)) * 0.6 + noise(vec2(a * 2.7, t * 16.0)) * 0.4;
      float body = smoothstep(0.3 + 0.32 * vUv.y, 0.75, s);
      gl_FragColor = vec4(mix(vec3(0.05, 0.13, 0.19), vec3(0.45, 0.55, 0.66), body), 0.16 + 0.5 * body);
      if (${thick.toFixed(1)} > 0.0) {
        float side = 1.0 - pow(abs(vUv.x * 2.0 - 1.0), 6.0);   // ragged at its sides
        float foam = max(body, smoothstep(0.65, 1.0, vUv.y));   // white where it lands
        gl_FragColor = vec4(mix(vec3(0.16, 0.34, 0.45), vec3(0.8, 0.9, 0.96), foam), smoothstep(0.0, 0.5, side + (s - 0.5)) * (0.72 + 0.28 * foam));
      }
    }`,
    ...{ transparent: true, depthWrite: false, side: THREE.DoubleSide },
  });
  return { path, mat };
}
/** a sheet of water over the edge of a bowl
 * @param {Planet} p
 * @param {{ x: number, z: number, r: number, from: number, to: number }} o */
export function waterfall(p, o) {
  const { path, mat } = falling(o.from - o.to, 0.55, 60);
  for (const at of path) at.x += o.r;
  const m = new THREE.Mesh(new THREE.LatheGeometry(path, 48), mat);
  m.renderOrder = 4;
  lay(p, { x: o.x, z: o.z }, o.from, m);
}
const LIP = 1.1; // half as wide as a spring runs out of a rock
/** a spring out of a rock that stands `out` metres to the +x of a pond's middle
 * @param {Planet} p @param {{ foot: Foot, out: number, from: number, to: number }} o */
export function fallOver(p, { foot, out, from, to }) {
  const sheets = [0, 0.16].map((back, k) => {
    const { path, mat } = falling(from - to, 1.7 - k * 0.5, 9 + k * 4, 1),
      geo = new THREE.PlaneGeometry(1, 1, 8, path.length - 1),
      at = geo.attributes.position;
    for (let i = 0; i < at.count; i++) {
      const row = path[Math.floor(i / 9)],
        across = (i % 9) / 4 - 1;
      // it draws together as it falls, and bulges in the middle
      const wide = LIP * (1 - 0.18 * (Math.floor(i / 9) / 8)) - back;
      at.setXYZ(
        i,
        out - row.x + 0.25 * across * across + back,
        row.y,
        across * wide,
      );
    }
    // v is to run downwards, as time does
    const { uv } = geo.attributes;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = 4;
    m.frustumCulled = false;
    return m;
  });
  for (const m of sheets) lay(p, { x: 0, z: 0, foot }, from, m);
}

/** running water between two banks: each row is a point of one and the same of
 * the other @param {Planet} p @param {number[][]} rows @param {number} wide */
export function bed(p, rows, wide) {
  const n = 8, // pieces across
    /** @type {number[]} */ position = [],
    /** @type {number[]} */ flow = [],
    /** @type {number[]} */ index = [];
  let far = 0;
  rows.forEach((row, i) => {
    if (i) far += Math.hypot(...[0, 1, 2].map((k) => row[k] - rows[i - 1][k]));
    for (let j = 0; j <= n; j++) {
      const t = j / n;
      position.push(
        ...[0, 1, 2].map((k) => row[k] + (row[k + 3] - row[k]) * t),
      );
      flow.push((t - 0.5) * wide, far);
      const a = i * (n + 1) + j;
      if (i && j) index.push(a, a - 1, a - n - 1, a - 1, a - n - 2, a - n - 1);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute("flow", new THREE.Float32BufferAttribute(flow, 2));
  geo.setIndex(index);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      time: U_CLOUD.cloudTime,
      middle: { value: new THREE.Vector3(p.x, p.y, p.z) },
      wide: { value: wide / 2 },
    },
    side: THREE.DoubleSide,
    vertexShader: `attribute vec2 flow; uniform vec3 middle; varying vec2 at; varying float slant;
    void main() {
      at = flow; vec4 q = modelMatrix * vec4(position, 1.0);
      slant = dot(normalize(cameraPosition - q.xyz), normalize(mat3(modelMatrix) * (position - middle)));
      gl_Position = projectionMatrix * viewMatrix * q;
    }`,
    fragmentShader: `uniform float time, wide; varying vec2 at; varying float slant;
    ${NOISE_GLSL}
    void main() {
      float shore = wide - abs(at.x), fast = 0.55 + 0.45 * smoothstep(0.0, 1.6, shore);   // slower at the banks
      vec2 p = vec2(at.x * 1.7, at.y * 0.5 - time * fast);
      float a = fbm(p + 0.6 * fbm(p * 1.3 + 4.0)), b = noise(vec2(at.x * 5.0, at.y * 1.3 - time * 2.0 * fast));
      vec3 col = mix(vec3(0.008, 0.045, 0.08), vec3(0.035, 0.13, 0.14), exp(-shore * 1.6) * 0.8 + 0.25 * a);
      col = mix(col, vec3(0.10, 0.13, 0.25), pow(1.0 - clamp(slant, 0.0, 1.0), 4.0) * 0.8);
      float foam = smoothstep(0.62, 0.86, a * 0.75 + b * 0.42) + 0.5 * smoothstep(0.28, 0.0, shore + 0.16 * b);
      col = mix(col, vec3(0.42, 0.5, 0.58), clamp(foam, 0.0, 1.0) * 0.5);
      gl_FragColor = vec4(col, 1.0);
    }`,
  });
  worlds[p.i].add(new THREE.Mesh(geo, mat));
}
