// @ts-check
// The lawn: blade shapes and the rings around the player.
import * as THREE from "three";
import { GLOW, GROUND } from "../world/materials.js";
import { std } from "../world/clouds.js";
import { U_GRASS } from "./mask.js";
import { U_TRAIL } from "./trail.js";
import { U_LAMP } from "../core/config.js";
import { scene } from "../core/renderer.js";
import {
  FRAGMENT_DECLARATIONS,
  FRAGMENT_LAMPLIGHT,
  FRAGMENT_NORMAL,
  VERTEX_BODY,
  VERTEX_DECLARATIONS,
} from "./shader.js";

// the lawn, in three rings so it reaches the horizon: a dense ring of detailed blades around you, then thinner rings of simpler blades. Blade size depends
// only on distance (so a ring's blades match its neighbour's where they overlap), and rings blend by thinning out blade by blade, not by shrinking, so there is
// no visible edge to a ring.
/**
 * @typedef {object} GrassRing
 * @property {number} tile wrap size (m)
 * @property {[number, number]} inn where the ring fades in (m from you)
 * @property {[number, number]} out where it fades out
 * @property {[number, number]} n blade counts at low and high grass
 * @property {number} verts vertices per blade
 * @property {number} trail 1 if it reads the trail and the edge push
 */
/** @type {GrassRing[]} */
export const GRASS_RINGS = [
  // tile: wrap size (m); inn/out: where the ring fades in and out (m from you); n: blade counts at low/high; trail: reads the trail and edge push
  {
    tile: 60,
    inn: [0, 0],
    out: [10, 28],
    n: [45000, 110000],
    verts: 7,
    trail: 1,
  },
  {
    tile: 160,
    inn: [10, 28],
    out: [48, 76],
    n: [50000, 120000],
    verts: 3,
    trail: 0,
  },
  {
    tile: 250,
    inn: [48, 76],
    out: [100, 124],
    n: [30000, 70000],
    verts: 3,
    trail: 0,
  },
];
/**
 * @param {number} verts
 */
function makeBlade(verts) {
  // 7 vertices (a tapering blade with a pointed tip) or 3 (a plain triangle), 1 unit tall; the shader sizes it
  const base = new THREE.Color(0x3f7a34),
    tip = new THREE.Color(0xa2bd62);
  const lv =
      verts === 7
        ? [
            [0, 0.5],
            [0.4, 0.42],
            [0.75, 0.3],
          ]
        : [[0, 0.5]],
    pos = [],
    col = [];
  lv.forEach(([t, hw]) => {
    const c = base.clone().lerp(tip, t);
    pos.push(-hw, t, 0, hw, t, 0);
    col.push(c.r, c.g, c.b, c.r, c.g, c.b);
  });
  pos.push(0, 1, 0);
  col.push(tip.r, tip.g, tip.b);
  const normal = [];
  for (let i = 0; i < pos.length; i += 3) normal.push(0, 0, 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  g.setIndex(
    verts === 7 ? [0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5, 4, 6, 5] : [0, 2, 1],
  );
  return g;
}
export const grass = new THREE.Group();
/**
 * @param {number} seed
 */
function seededRandom(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * @param {GrassRing} ring
 * @param {number} k
 */
function ringGeometry(ring, k) {
  const blade = makeBlade(ring.verts);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = blade.index;
  geo.setAttribute("position", blade.attributes.position);
  geo.setAttribute("color", blade.attributes.color);
  geo.setAttribute("normal", blade.attributes.normal);
  // fixed seeds: the same lawn every visit
  const random = seededRandom(0x9e3779b9 + k * 7919);
  const seed = new Float32Array(ring.n[1] * 4);
  for (let i = 0; i < seed.length; i++) seed[i] = random();
  geo.setAttribute("seed", new THREE.InstancedBufferAttribute(seed, 4));
  geo.instanceCount = ring.n[1];
  return geo;
}

/** @param {GrassRing} ring */
function ringMaterial(ring) {
  const mat = std(0xffffff, 1, GLOW, GROUND);
  mat.vertexColors = true;
  mat.side = THREE.DoubleSide;
  const lighting = mat.onBeforeCompile; // the cloud-shadow hook from std()
  const uniforms = {
    gTile: { value: ring.tile },
    gIn: { value: new THREE.Vector2(...ring.inn) },
    gOut: { value: new THREE.Vector2(...ring.out) },
    gTrail: { value: ring.trail },
  };
  // identical text for every ring (only uniforms differ): one shared program
  mat.onBeforeCompile = (shader, renderer) => {
    lighting(shader, renderer);
    Object.assign(shader.uniforms, U_GRASS, U_TRAIL, uniforms, {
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

export const grassRings = GRASS_RINGS.map((ring, k) => {
  const geo = ringGeometry(ring, k);
  /** @type {THREE.Mesh<THREE.BufferGeometry, THREE.Material>} */
  const mesh = new THREE.Mesh(geo, ringMaterial(ring));
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  mesh.renderOrder = 1; // after the buildings, before the ground it hides
  grass.add(mesh);
  return { geo, mesh, n: ring.n };
});
scene.add(grass);
