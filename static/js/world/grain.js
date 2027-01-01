// @ts-check
// What the world is made of. Buildings and ground have the faint unevenness of
// real stone, wood, plaster and earth: broad patches, finer mottling and specks,
// read from one small block of noise at three sizes, by where a point is. The
// objects of the notes have none, so they stand out like toys.
import * as THREE from "three";

/** @typedef {"none" | "stone" | "wood" | "plaster" | "earth" | "bark" | "cloth" | "land" | "cliff"} Grain */
const NAMES = /** @type {Grain[]} */ ([
  "none",
  "stone",
  "wood",
  "plaster",
  "earth",
  "bark",
  "cloth",
  "land",
  "cliff",
]);
/** for each: how often the three sizes repeat (per metre), how strong each is,
 * how rough it feels, and how far its tint wanders from warm to cool
 * @type {{ often: number[], strong: number[], rough: number, tint: number }[]} */
export const KINDS = [
  { often: [1, 1, 1], strong: [0, 0, 0], rough: 0, tint: 0 },
  {
    often: [0.09, 0.5, 2.6],
    strong: [0.26, 0.24, 0.4],
    rough: 0.02,
    tint: 0.16,
  },
  { often: [0.35, 1.7, 4.5], strong: [0.3, 0.5, 0.4], rough: 0.008, tint: 0.1 },
  {
    often: [0.06, 0.3, 1.6],
    strong: [0.3, 0.16, 0.14],
    rough: 0.01,
    tint: 0.1,
  },
  { often: [0.05, 0.4, 2.2], strong: [0.5, 0.4, 0.4], rough: 0.02, tint: 0.2 },
  { often: [0.4, 1.4, 3.2], strong: [0.3, 0.7, 0.5], rough: 0.05, tint: 0.12 },
  { often: [0.1, 1.2, 6], strong: [0.12, 0.1, 0.24], rough: 0.004, tint: 0 },
  {
    ...{ often: [0.12, 0.9, 5.4], strong: [0.4, 0.34, 0.4] },
    ...{ rough: 0.02, tint: 0.18 },
  },
  {
    ...{ often: [0.18, 1.05, 3.9], strong: [0.36, 0.5, 0.6] },
    ...{ rough: 0.08, tint: 0.14 },
  },
];
const SIZE = 64;
const SPREAD = ["land", "cliff"]; // so far apart that they are packed at a third of their size
/** metres that fit into the packed numbers, either side of the middle */
export const FIT = 110;

/** smooth noise that repeats, `cells` bumps a side @param {number} cells @param {() => number} roll @param {Float32Array} sum @param {number} share */
function addNoise(cells, roll, sum, share) {
  const lattice = Float32Array.from({ length: cells ** 3 }, roll),
    step = cells / SIZE;
  const at = (
    /** @type {number} */ x,
    /** @type {number} */ y,
    /** @type {number} */ z,
  ) => lattice[((z % cells) * cells + (y % cells)) * cells + (x % cells)];
  const ease = Array.from({ length: SIZE }, (_, i) => {
    const f = (i * step) % 1;
    return { i: Math.floor(i * step), f: f * f * (3 - 2 * f) };
  });
  const mix = (
    /** @type {number} */ a,
    /** @type {number} */ b,
    /** @type {number} */ f,
  ) => a + (b - a) * f;
  let n = 0;
  for (const z of ease)
    for (const y of ease) {
      // the four rows of the lattice round this line, mixed once
      const row = Array.from({ length: cells + 1 }, (_, x) =>
        mix(
          mix(at(x, y.i, z.i), at(x, y.i + 1, z.i), y.f),
          mix(at(x, y.i, z.i + 1), at(x, y.i + 1, z.i + 1), y.f),
          z.f,
        ),
      );
      for (const x of ease)
        sum[n++] += share * mix(row[x.i], row[x.i + 1], x.f);
    }
}
function block() {
  let seed = 7;
  const roll = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  const sum = new Float32Array(SIZE ** 3);
  addNoise(8, roll, sum, 0.5);
  addNoise(16, roll, sum, 0.32);
  addNoise(32, roll, sum, 0.18);
  const data = Uint8Array.from(
    sum,
    (v) => THREE.MathUtils.clamp((v - 0.5) * 1.7 + 0.5, 0, 1) * 255,
  );
  const noise = new THREE.Data3DTexture(data, SIZE, SIZE, SIZE);
  noise.format = THREE.RedFormat;
  noise.minFilter = noise.magFilter = THREE.LinearFilter;
  noise.wrapS = noise.wrapT = noise.wrapR = THREE.RepeatWrapping;
  noise.unpackAlignment = 1;
  noise.needsUpdate = true;
  return noise;
}
export const NOISE = { value: block() };

const p0 = new THREE.Matrix4(); // leaves a piece in its own space

/**
 * Where each corner of a solid is in its material. Stone, plaster and earth run
 * on from piece to piece; wood and bark follow the length of their own piece.
 * @param {THREE.BufferGeometry} g still in its own space
 * @param {Grain} grain
 * @param {Int16Array} out four numbers a corner @param {number} first
 * @param {THREE.Matrix4} matrix where the piece stands
 */
export function grainOn(g, grain, out, first, matrix) {
  const kind = NAMES.indexOf(grain),
    { array, count } = g.attributes.position;
  const own = grain === "wood" || grain === "bark",
    squeeze = [1, 1, 1].map((v) => (SPREAD.includes(grain) ? v / 3 : v)),
    shift = own ? (first * 0.618) % 40 : 0;
  if (own) {
    g.computeBoundingBox();
    const size = /** @type {THREE.Box3} */ (g.boundingBox)
      .getSize(new THREE.Vector3())
      .toArray();
    const long = g.userData.along ?? size.indexOf(Math.max(...size));
    squeeze[long] = 0.09;
  }
  const p = new THREE.Vector3(),
    pack = 32767 / FIT;
  // a piece far from the middle is counted from a nearer place, so that it fits
  const far = [0, 0, 0];
  if (!own && !SPREAD.includes(grain))
    p.fromArray(array)
      .applyMatrix4(matrix)
      .toArray()
      .forEach((v, k) => (far[k] = 100 * Math.round(v / 100)));
  // written out: one call a corner would take far longer
  const m = (own ? p0 : matrix).elements,
    [sx, sy, sz] = squeeze,
    [fx, fy, fz] = far,
    tag = (kind / 8) * 32767;
  for (let i = 0, k = first * 4; i < count * 3; i += 3, k += 4) {
    const x = array[i],
      y = array[i + 1],
      z = array[i + 2];
    const u = m[0] * x + m[4] * y + m[8] * z + m[12],
      v = m[1] * x + m[5] * y + m[9] * z + m[13],
      w = m[2] * x + m[6] * y + m[10] * z + m[14];
    out[k] = ((u - fx) * sx + shift) * pack;
    out[k + 1] = (v - fy) * sy * pack;
    out[k + 2] = ((w - fz) * sz + shift) * pack;
    out[k + 3] = tag;
  }
}

const list = (/** @type {number[]} */ v) =>
  `vec3(${v.map((x) => x.toFixed(3)).join(", ")})`;
export const GRAIN_GLSL = `varying vec4 vGrain; uniform mediump sampler3D noise; float grainHigh = 0.0, grainRough = 0.0;
  // the noise between its points, eased, so that no blocks show up close
  float speck(vec3 p) {
    p = p * 64.0 + 0.5; vec3 f = fract(p);
    return texture(noise, (floor(p) + f * f * (3.0 - 2.0 * f) - 0.5) / 64.0).r;
  }
  vec3 grainTone() {
    int kind = int(vGrain.w * 8.0 + 0.5);
    if (kind == 0) return vec3(1.0);
    vec3 often = vec3(1.0), strong = vec3(0.0); float tint = 0.0;
    ${KINDS.map((k, i) => `if (kind == ${i}) { often = ${list(k.often)}; strong = ${list(k.strong)}; grainRough = ${k.rough.toFixed(3)}; tint = ${k.tint.toFixed(3)}; }`).join("\n    ")}
    vec3 p = vGrain.xyz * ${FIT.toFixed(1)};
    vec3 wide = fwidth(p);
    // a size too fine for the pixels here fades out, so nothing shimmers
    vec3 seen = 1.0 - smoothstep(vec3(0.02), vec3(0.09), often * max(wide.x, max(wide.y, wide.z)));
    vec3 n = (vec3(speck(p * often.x), speck(p * often.y + 0.37), speck(p * often.z + 0.71)) - 0.5) * seen;
    grainHigh = n.y * 0.6 + n.z * 0.5;
    float t = n.x * tint;
    return (1.0 + dot(n, strong)) * (1.0 + vec3(t, t * 0.2, -t));
  }
  vec3 grainBump(vec3 n, vec3 at, float side) {
    if (grainRough == 0.0) return n;
    vec3 px = dFdx(at), py = dFdy(at), a = cross(py, n), b = cross(n, px);
    float det = dot(px, a) * side;
    vec3 tilt = sign(det) * (dFdx(grainHigh) * a + dFdy(grainHigh) * b) * grainRough;
    return normalize(abs(det) * n - tilt);
  }`;
