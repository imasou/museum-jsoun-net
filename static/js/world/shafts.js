// @ts-check
// Light shafts through windows and doorways.
import { CLOUD_GLSL, shareCloud } from "./clouds.js";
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
    ${CLOUD_GLSL}
    uniform vec3 col; uniform float k; uniform vec3 lo, hi; varying float vF; varying float vA; varying vec3 vN; varying vec3 vV; varying vec3 vW;
    void main() {
      if (any(lessThan(vW, lo)) || any(greaterThan(vW, hi))) discard;   // a beam only exists inside its own room
      float lit = 1.0;
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
        lit = getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowIntensity, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] );
      #endif
      float f = pow(abs(dot(normalize(vN), normalize(vV))), 1.2);
      float near = smoothstep(1.5, 6.0, distance(cameraPosition, vW));   // faces right next to the eye vanish
      gl_FragColor = vec4(col, f * (1.0 - vA) * smoothstep(0.0, 0.15, vA) * near * lit * cloudT(vW) * k * vF);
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
 * @type {{ m: THREE.Mesh; unit: THREE.TypedArray; ox: number; oy: number; oz: number; ux: number; uz: number; h: number; nx: number; nz: number; }[]}
 */
const beams = [],
  sweep = new THREE.Vector3();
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
  const geo = new THREE.BoxGeometry(1, 1, 1),
    pos = geo.attributes.position,
    along = new Float32Array(pos.count);
  const unit = pos.array.slice(); // the unit box, kept to sweep from
  for (let i = 0; i < pos.count; i++) along[i] = unit[i * 3 + 2] + 0.5;
  geo.setAttribute("along", new THREE.BufferAttribute(along, 1));
  geo.setAttribute(
    "fade",
    new THREE.BufferAttribute(new Float32Array(pos.count), 1),
  );
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  m.receiveShadow = true;
  rays.add(m);
  beams.push({ m, unit, ox, oy, oz, ux, uz, h, nx, nz });
}
const SHAFT_INSET = 0.12; // the prism sits this far inside its opening: faces lying exactly on the shadow's edge flicker as the sun moves
let low = -Infinity,
  high = Infinity;
/** only the beams between these heights are drawn: indoors no others show */
export function limitBeams(/** @type {number} */ y0, /** @type {number} */ y1) {
  low = y0;
  high = y1;
}
export function sweepBeams() {
  sweep.copy(SUNDIR).negate();
  for (const b of beams) {
    const facing = THREE.MathUtils.smoothstep(
      sweep.x * b.nx + sweep.z * b.nz,
      0.05,
      0.35,
    ); // eases in, so a shaft never pops or lies along its wall
    // only openings the light actually enters
    b.m.visible = facing > 0 && b.oy >= low && b.oy <= high;
    if (!b.m.visible) continue;
    const width = Math.hypot(b.ux, b.uz),
      fade = b.m.geometry.attributes.fade;
    fade.array.fill(facing);
    fade.needsUpdate = true;
    const len = ((b.oy + b.h) / SUNDIR.y) * 1.02,
      pos = b.m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u =
          SHAFT_INSET / width +
          (b.unit[i * 3] + 0.5) * (1 - (2 * SHAFT_INSET) / width),
        v =
          SHAFT_INSET / b.h +
          (b.unit[i * 3 + 1] + 0.5) * (1 - (2 * SHAFT_INSET) / b.h),
        t = b.unit[i * 3 + 2] + 0.5; // across, up, along the beam
      pos.setXYZ(
        i,
        b.ox + b.ux * u + sweep.x * t * len,
        b.oy + v * b.h + sweep.y * t * len,
        b.oz + b.uz * u + sweep.z * t * len,
      );
    }
    pos.needsUpdate = true;
    b.m.geometry.computeVertexNormals();
  }
}
