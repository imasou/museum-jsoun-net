// @ts-check
// The cloud field in node form (the GLSL is in world/clouds.js): sky, sea and
// ground all ask these for how much cloud there is, or how much sun gets through.
import {
  Break,
  Fn,
  If,
  Loop,
  clamp,
  exp,
  float,
  floor,
  fract,
  max,
  mix,
  oneMinus,
  select,
  smoothstep,
  vec3,
} from "three";
import { cloudSteps, cloudTime, sunDir } from "./uniforms.js";

// Each helper is a real WGSL function (setLayout) rather than inlined at every
// call: inlined, the noise made shaders of up to 100 kB that took the GPU
// driver a long time to compile.
const hash3 = Fn((/** @type {any[]} */ [point]) => {
  const p = fract(point.mul(0.3183099).add(0.1)).mul(17);
  return fract(p.x.mul(p.y).mul(p.z).mul(p.x.add(p.y).add(p.z)));
}).setLayout({
  name: "hash3",
  type: "float",
  inputs: [{ name: "point", type: "vec3" }],
});

const corner = (
  /** @type {{ add: (arg0: any) => any; }} */ i,
  /** @type {number} */ x,
  /** @type {any} */ y,
  /** @type {any} */ z,
) => hash3(i.add(vec3(x, y, z)));

const noise3 = Fn((/** @type {any[]} */ [x]) => {
  const i = floor(x);
  const g = fract(x);
  const f = g.mul(g).mul(float(3).sub(g.mul(2)));
  const lerpX = (/** @type {number} */ y, /** @type {any} */ z) =>
    mix(corner(i, 0, y, z), corner(i, 1, y, z), f.x);
  const lerpY = (/** @type {number} */ z) => mix(lerpX(0, z), lerpX(1, z), f.y);
  return mix(lerpY(0), lerpY(1), f.z);
}).setLayout({
  name: "noise3",
  type: "float",
  inputs: [{ name: "x", type: "vec3" }],
});

const fbm3 = Fn((/** @type {any[]} */ [start]) => {
  let p = start;
  let sum = float(0);
  let amp = 0.5;
  for (let octave = 0; octave < 3; octave++) {
    sum = sum.add(noise3(p).mul(amp));
    p = p.mul(2.02).add(vec3(3.1, 1.7, 5.3));
    amp *= 0.5;
  }
  return sum;
}).setLayout({
  name: "fbm3",
  type: "float",
  inputs: [{ name: "start", type: "vec3" }],
});

// puffs floating low over the sea, between 35 and 95 m
const densityAt = Fn((/** @type {any[]} */ [p, drift]) => {
  const hg = clamp(p.y.sub(35).div(60), 0, 1);
  const profile = smoothstep(0, 0.25, hg).mul(
    oneMinus(smoothstep(0.45, 1, hg)),
  );
  const at = vec3(p.x, p.y.mul(1.4), p.z).mul(0.02).add(drift);
  const n = fbm3(at);
  return clamp(n.sub(0.59).add(profile.mul(0.12)).mul(8), 0, 1).mul(profile);
}).setLayout({
  name: "cloudDensity",
  type: "float",
  inputs: [
    { name: "p", type: "vec3" },
    { name: "drift", type: "vec3" },
  ],
});
// (a uniform read inside a function gets the wrong slot in Three r170, so the
// clock comes in as an argument)
export const cloudDensity = (/** @type {any} */ p) =>
  densityAt(p, vec3(cloudTime.mul(0.09), 0, cloudTime.mul(0.03)));

// how much of the sun gets through the clouds to a world point
export const cloudSun = Fn((/** @type {any[]} */ [p]) => {
  const t0 = max(float(35).sub(p.y), 0).div(sunDir.y);
  const dt = float(60).div(sunDir.y).div(max(cloudSteps, 1));
  const depth = float(0).toVar();
  Loop(8, (/** @type {any} */ { i }) => {
    If(float(i).greaterThanEqual(cloudSteps), () => {
      Break();
    });
    const at = p.add(sunDir.mul(t0.add(float(i).add(0.5).mul(dt))));
    depth.addAssign(cloudDensity(at).mul(dt).mul(0.09));
  });
  const sun = smoothstep(0.3, 0.55, exp(depth.mul(-0.5)));
  return select(cloudSteps.lessThan(0.5), float(1), sun);
});
