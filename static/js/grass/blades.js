// @ts-check
// The lawn. The ground of a planet is cut into small patches, all with the same
// blades in them; the ones round you that you can see are drawn. A dense
// ring of detailed blades around you, then a thinner one of simple blades, which
// blend by thinning out blade by blade, so there is no edge to either.
import * as THREE from "three";
import { U_LAMP } from "../core/config.js";
import { HOME, cubeDir, fromSpace, groundR } from "../core/planets.js";
import { camera, scene } from "../core/renderer.js";
import { U_CLOUD, std } from "../world/clouds.js";
import { landMap } from "../world/land.js";
import { GLOW, GROUND } from "../world/materials.js";
import { outside, settle } from "../world/place.js";
import { extentOf } from "../world/track.js";
import { lawnMask } from "./mask.js";
import {
  BARE,
  FRAGMENT_DECLARATIONS,
  FRAGMENT_LAMPLIGHT,
  FRAGMENT_NORMAL,
  VERTEX_BODY,
  VERTEX_DECLARATIONS,
} from "./shader.js";
import { U_TRAIL } from "./trail.js";

const CHUNKS = 32, // patches to a side of the cube
  MOST = 1100; // patches drawn at once
/** the ground of the planet the grass is on now */
export const U_LAND = {
  landMap: { value: /** @type {THREE.Texture | null} */ (null) },
  lawnMask: { value: /** @type {THREE.Texture | null} */ (null) },
  ball: { value: new THREE.Vector3() },
  eye: { value: new THREE.Vector3() },
  shape: { value: new THREE.Vector4() },
  bare: { value: Array.from({ length: BARE }, () => new THREE.Vector4()) },
  track: { value: new THREE.Vector4() },
};
/** inn, out: where a ring fades in and out, in metres from you; n: blades in a
 * patch at low and high grass
 * @typedef {{ inn: [number, number], out: [number, number], n: [number, number], verts: number }} GrassRing */
/** @type {GrassRing[]} */
const RINGS = [
  { inn: [0, 0], out: [10, 26], n: [240, 640], verts: 7 },
  { inn: [10, 26], out: [46, 68], n: [110, 260], verts: 3 },
];

/** a random number maker with a fixed start: the same lawn every visit */
function seeded(/** @type {number} */ a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** the outline of a blade 1 high: 7 corners (tapering to a point) or 3 */
const outline = (/** @type {number} */ verts) =>
  verts === 7
    ? [
        [-0.5, 0],
        [0.5, 0],
        [-0.42, 0.4],
        [0.42, 0.4],
        [-0.3, 0.75],
        [0.3, 0.75],
        [0, 1],
      ]
    : [
        [-0.5, 0],
        [0.5, 0],
        [0, 1],
      ];
const FACES = [0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5, 4, 6, 5];
/** all the blades of one patch @param {GrassRing} ring @param {number} k */
function patch({ verts, n: [, most] }, k) {
  const base = new THREE.Color(0x35702d),
    tip = new THREE.Color(0x9cc766),
    shape = outline(verts),
    roll = seeded(0x9e3779b9 + k * 7919);
  const total = most * verts,
    position = new Float32Array(total * 3),
    normal = new Float32Array(total * 3),
    color = new Float32Array(total * 3),
    seed = new Float32Array(total * 4),
    index = [],
    tint = new THREE.Color();
  for (let i = 0, v = 0; i < most; i++) {
    const own = [roll(), roll(), roll(), roll()];
    for (const f of verts === 7 ? FACES : [0, 2, 1]) index.push(v + f);
    for (const [x, y] of shape) {
      position.set([x, y, 0], v * 3);
      normal.set([0, 1, 0], v * 3);
      tint
        .copy(base)
        .lerp(tip, y)
        .toArray(color, v * 3);
      seed.set(own, v++ * 4);
    }
  }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(color, 3));
  geo.setAttribute("seed", new THREE.BufferAttribute(seed, 4));
  geo.setIndex(index);
  const where = new THREE.InstancedBufferAttribute(
    new Float32Array(MOST * 3),
    3,
  );
  where.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute("chunk", where);
  geo.instanceCount = 0;
  return geo;
}
/** @param {GrassRing} ring */
function ringMaterial(ring) {
  const mat = std(0xffffff, 1, GLOW, GROUND);
  mat.vertexColors = true;
  mat.side = THREE.DoubleSide;
  if (ring.verts === 7) mat.defines = { TRODDEN: "" };
  const uniforms = {
    gIn: { value: new THREE.Vector2(...ring.inn) },
    gOut: { value: new THREE.Vector2(...ring.out) },
    chunks: { value: CHUNKS },
  };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, U_LAND, U_TRAIL, U_CLOUD, uniforms, {
      lampColor: U_LAMP,
    });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", VERTEX_DECLARATIONS)
      .replace("#include <begin_vertex>", VERTEX_BODY);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", FRAGMENT_DECLARATIONS)
      .replace("#include <emissivemap_fragment>", FRAGMENT_LAMPLIGHT)
      .replace("#include <normal_fragment_begin>", FRAGMENT_NORMAL);
  };
  mat.customProgramCacheKey = () => "grass";
  return mat;
}
export const grass = new THREE.Group();
export const grassRings = RINGS.map((ring, k) => {
  const geo = patch(ring, k);
  /** @type {THREE.Mesh<THREE.InstancedBufferGeometry, THREE.Material>} */
  const mesh = new THREE.Mesh(geo, ringMaterial(ring));
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  mesh.renderOrder = 1; // after the buildings, before the ground it hides
  grass.add(mesh);
  return { ...ring, geo, mesh };
});
scene.add(grass);
/** how many blades grow in a patch: 0 low, 1 high */
export function thicken(/** @type {number} */ level) {
  for (const { geo, n, verts } of grassRings)
    geo.setDrawRange(0, n[level] * (verts === 7 ? FACES.length : 3));
}

/** the middles of the patches of a ball of radius 1 */
const middles = Array.from({ length: 6 * CHUNKS * CHUNKS }, (_, i) => {
  const face = Math.floor(i / CHUNKS / CHUNKS),
    [a, b] = [i % CHUNKS, Math.floor(i / CHUNKS) % CHUNKS];
  const d = cubeDir(
    face,
    ((a + 0.5) / CHUNKS) * 2 - 1,
    ((b + 0.5) / CHUNKS) * 2 - 1,
  );
  return { face, a, b, d };
});
/** @type {{ face: number, a: number, b: number, at: THREE.Vector3 }[]} */
let around = [];
const seenFrom = new THREE.Vector3(1e9, 0, 0),
  ahead = new THREE.Vector3(),
  to = new THREE.Vector3();
let on = -1;
const eye = U_LAND.eye.value,
  back = new THREE.Quaternion();
/** the patches near enough to see, found again every few steps
 * @param {import("../core/planets.js").Planet} p */
function lookAround(p) {
  seenFrom.copy(eye);
  around = [];
  for (const { face, a, b, d } of middles) {
    to.set(d[0] * p.r + p.x, d[1] * p.r + p.y, d[2] * p.r + p.z);
    if (to.distanceTo(seenFrom) > 100) continue;
    const r = groundR(p, ...d),
      at = new THREE.Vector3(...d).multiplyScalar(r).add(U_LAND.ball.value);
    if (at.distanceTo(seenFrom) < 76) around.push({ face, a, b, at });
  }
}
/** choose what to draw this frame @param {import("../core/planets.js").Planet} p the planet you are on */
export function growGrass(p) {
  const c = camera.position;
  eye.fromArray(fromSpace(p, c.x, c.y, c.z));
  settle(grass, p);
  const map = landMap(p),
    mask = lawnMask(p.i);
  grass.visible = Boolean(map && mask) && grassOn;
  if (!grass.visible) return;
  if (on !== p.i || eye.distanceTo(seenFrom) > 3) {
    on = p.i;
    U_LAND.landMap.value = /** @type {THREE.Texture} */ (map);
    U_LAND.lawnMask.value = /** @type {THREE.Texture} */ (mask);
    U_LAND.ball.value.set(p.x, p.y, p.z);
    U_LAND.shape.value.set(p.cut, p.low, 0, p.r);
    U_LAND.track.value.set(...extentOf(p), p.i * 1.7, 0);
    U_LAND.bare.value.forEach((v, i) =>
      v.fromArray(outside[p.i].bare[i] ?? [0, 0, 0, 0]),
    );
    lookAround(p);
  }
  camera.getWorldDirection(ahead);
  ahead.applyQuaternion(back.fromArray(p.q).conjugate());
  const half = (Math.max(camera.fov, sideways()) * Math.PI) / 360 + 0.12,
    least = Math.cos(Math.min(Math.PI, half * 1.15));
  for (const { geo, inn, out } of grassRings) {
    const list = geo.attributes.chunk;
    let n = 0;
    for (const { face, a, b, at } of around) {
      const far = to.subVectors(at, eye).length();
      if (far > out[1] + 4 || far < inn[0] - 4 || n === MOST) continue;
      if (far > 7 && to.dot(ahead) < far * least - 4) continue;
      list.setXYZ(n++, face, a, b);
    }
    geo.instanceCount = n;
    list.needsUpdate = true;
  }
}
/** how wide the view is, in degrees */
const sideways = () =>
  (Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect) * 360) /
  Math.PI;
let grassOn = true;
export const showGrass = (/** @type {boolean} */ show) => {
  grassOn = show;
};
U_LAND.ball.value.set(HOME.x, HOME.y, HOME.z);
