// @ts-check
// Light shafts through windows and doorways.
import { CLOUD_MAP_GLSL, shareCloud } from "./clouds.js";
import * as THREE from "three";
import { SUNDIR, U_RAYCOL, U_RAYK } from "../core/config.js";
import { scene } from "../core/renderer.js";

// ---- light shafts: a soft prism for each sunlit window or doorway, drawn only where the sun's shadow map says light arrives ----
// the WebGPU build has no uniform helpers: it draws gpu/shafts.js instead
const mergeUniforms =
  THREE.UniformsUtils?.merge ??
  ((/** @type {any} */ list) => Object.assign({}, ...list));

export const shaftMat = shareCloud(
  new THREE.ShaderMaterial({
    uniforms: mergeUniforms([
      THREE.UniformsLib?.lights ?? {},
      {
        col: { value: new THREE.Color(1.0, 0.96, 0.86) },
        k: { value: 0.5 },
        lo: { value: new THREE.Vector3(-1e5, -1e5, -1e5) },
        hi: { value: new THREE.Vector3(1e5, 1e5, 1e5) },
      },
    ]),
    lights: true, // so the sun's shadow map is available: a beam is drawn only where that map says the sun really arrives
    vertexShader: `#include <common>
    #include <shadowmap_pars_vertex>
    attribute float along, fade; varying float vF; varying float vA; varying vec3 vN; varying vec3 vV; varying vec3 vW;
    void main() {
      vA = along; vF = fade; vec4 worldPosition = modelMatrix * vec4(position, 1.0);
      vN = normalize(mat3(modelMatrix) * normal); vW = worldPosition.xyz; vV = normalize(cameraPosition - worldPosition.xyz);
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
        vDirectionalShadowCoord[ 0 ] = directionalShadowMatrix[ 0 ] * worldPosition;
      #endif
      gl_Position = projectionMatrix * viewMatrix * worldPosition;
    }`,
    fragmentShader: `#include <common>
    #include <packing>
    #include <shadowmap_pars_fragment>
    ${CLOUD_MAP_GLSL}
    uniform vec3 col; uniform float k; uniform vec3 lo, hi; varying float vF; varying float vA; varying vec3 vN; varying vec3 vV; varying vec3 vW;
    void main() {
      if (any(lessThan(vW, lo)) || any(greaterThan(vW, hi))) discard;   // a beam only exists inside its own room
      float lit = 1.0;
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
        lit = getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowIntensity, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] );
      #endif
      float f = pow(abs(dot(normalize(vN), normalize(vV))), 1.2);
      float near = smoothstep(1.5, 6.0, distance(cameraPosition, vW));   // faces right next to the eye vanish
      gl_FragColor = vec4(col, f * (1.0 - vA) * smoothstep(0.0, 0.15, vA) * near * lit * cloudOver(vW) * k * vF);
    }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  }),
);
shaftMat.uniforms.k = U_RAYK;
shaftMat.uniforms.col = U_RAYCOL;
export const rays = new THREE.Group();
scene.add(rays);
// an opening in a wall: corner (ox, oy, oz), running (ux, uz) along the wall, h tall, (nx, nz) pointing into the room.
// The prism is swept away from the sun until its top edge reaches the floor, and re-swept as the sun moves.
/**
 * @typedef {{ ox: number, oy: number, oz: number, ux: number, uz: number,
 *   h: number, nx: number, nz: number }} Beam
 */
const sweep = new THREE.Vector3();
/** the beams of each room, which share its material @type {Map<THREE.Material, Beam[]>} */
const waiting = new Map();
/**
 * @param {number} ox
 * @param {number} oy
 * @param {number} oz
 * @param {number} ux
 * @param {number} uz
 * @param {number} h
 * @param {number} nx
 * @param {number} nz
 */
export function beam(ox, oy, oz, ux, uz, h, nx, nz, mat = shaftMat) {
  const list = waiting.get(mat) ?? [];
  waiting.set(mat, list);
  list.push({ ox, oy, oz, ux, uz, h, nx, nz });
}

const unit = new THREE.BoxGeometry(1, 1, 1), // swept into each beam's shape
  UNIT = unit.attributes.position.array,
  CORNERS = unit.attributes.position.count;
/**
 * `lit`: how much light enters each beam; `stale`: the sun has moved since it was swept
 * @typedef {{ m: THREE.Mesh, beams: Beam[], lit: number[], stale: boolean }} Room
 */
/** @type {Room[]} */
const rooms = [];
/** put the beams made so far in the scene, one mesh per room */
export function settleBeams() {
  for (const [mat, beams] of waiting) {
    const count = beams.length * CORNERS,
      along = new Float32Array(count),
      index = beams.flatMap((_, b) =>
        Array.from(unit.index?.array ?? [], (i) => i + b * CORNERS),
      );
    for (let i = 0; i < count; i++)
      along[i] = UNIT[(i % CORNERS) * 3 + 2] + 0.5;
    const geo = new THREE.BufferGeometry();
    const empty = (/** @type {number} */ size) =>
      new THREE.BufferAttribute(new Float32Array(count * size), size);
    geo.setAttribute("position", empty(3));
    geo.setAttribute("along", new THREE.BufferAttribute(along, 1));
    geo.setAttribute("fade", empty(1));
    geo.setIndex(index);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    m.receiveShadow = true;
    rays.add(m);
    rooms.push({ m, beams, lit: [], stale: true });
  }
  waiting.clear();
}

const SHAFT_INSET = 0.12; // the prism sits this far inside its opening: faces lying exactly on the shadow's edge flicker as the sun moves
let low = -Infinity,
  high = Infinity;
/** only the beams between these heights are drawn: indoors no others show */
export function limitBeams(/** @type {number} */ y0, /** @type {number} */ y1) {
  low = y0;
  high = y1;
}

/** how much light comes in at a beam's opening: it eases in, so a shaft never pops or lies along its wall */
const facing = (/** @type {Beam} */ b) =>
  THREE.MathUtils.smoothstep(sweep.x * b.nx + sweep.z * b.nz, 0.05, 0.35);

/**
 * Shape one beam, from corner `first` on. One the light does not enter shrinks to nothing.
 * @param {Beam} b
 * @param {number} lit
 * @param {THREE.BufferGeometry} geo
 * @param {number} first
 */
function sweepBeam(b, lit, geo, first) {
  const { position: pos, fade } = geo.attributes;
  const width = Math.hypot(b.ux, b.uz),
    len = lit ? ((b.oy + b.h) / SUNDIR.y) * 1.02 : 0;
  const inset = (/** @type {number} */ x, /** @type {number} */ size) =>
    lit && SHAFT_INSET / size + (x + 0.5) * (1 - (2 * SHAFT_INSET) / size);
  for (let i = 0; i < CORNERS; i++) {
    const u = inset(UNIT[i * 3], width),
      v = inset(UNIT[i * 3 + 1], b.h),
      t = (UNIT[i * 3 + 2] + 0.5) * len; // across, up, along the beam
    fade.setX(first + i, lit);
    pos.setXYZ(
      first + i,
      b.ox + b.ux * u + sweep.x * t,
      b.oy + v * b.h + sweep.y * t,
      b.oz + b.uz * u + sweep.z * t,
    );
  }
}

const SWEEP_STEP = 0.0005; // radians the sun moves between sweeps (about 0.1 s): 5 mm at the end of a 10 m beam
const toSun = new THREE.Vector3();
/** Reshape the beams on show once the sun has moved far enough to tell. */
export function sweepBeams() {
  toSun.copy(SUNDIR).negate();
  if (toSun.distanceTo(sweep) > SWEEP_STEP) {
    sweep.copy(toSun);
    for (const room of rooms) {
      room.lit = room.beams.map(facing);
      room.stale = true;
    }
  }
  for (const room of rooms) {
    const { m, beams, lit } = room;
    const y = beams[0].oy;
    m.visible = y >= low && y <= high && lit.some((x) => x > 0);
    if (!m.visible || !room.stale) continue;
    room.stale = false;
    beams.forEach((b, i) => sweepBeam(b, lit[i], m.geometry, i * CORNERS));
    m.geometry.attributes.position.needsUpdate = true;
    m.geometry.attributes.fade.needsUpdate = true;
    m.geometry.computeVertexNormals();
  }
}
