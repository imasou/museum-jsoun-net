// @ts-check
// With ?webgpu: swaps every GLSL shader for its node (TSL) twin, which WebGPU
// (or the WebGL 2 backend it falls back to) can draw.
import * as THREE from "three";
import { camera, gpuRenderer, scene } from "../core/renderer.js";
import { GRASS_RINGS, grassRings } from "../grass/blades.js";
import { land, sky } from "../world/sky.js";
import { moteGeo, motes } from "../grass/motes.js";
import { rays } from "../world/shafts.js";
import { grassMaterial } from "./grass.js";
import { moteMesh } from "./motes.js";
import { seaMaterial, skyMaterial } from "./sky.js";
import { swapShafts } from "./shafts.js";
import { shadeSunByClouds } from "./sunshade.js";
import { SkyFillNode } from "./skyfill.js";

import { syncUniforms } from "./uniforms.js";
import { U_LAMP, glowMats } from "../core/config.js";
import { flameMat } from "../world/lamps.js";
import { bakedMat } from "../world/materials.js";
import { RELIEF, U_SKINS } from "../world/skins.js";
export { drawWide } from "./panini.js";

// only loaded with ?webgpu, where the renderer is the WebGPURenderer
const renderer = /** @type {import("three").WebGPURenderer} */ (gpuRenderer);

/** @type {THREE.Mesh | null} */
let pollen = null;

// once a frame: the shared sky values, and the pollen follows the quality settings
export function syncNodes() {
  syncUniforms();
  if (!pollen) return;
  pollen.visible = motes.visible;
  pollen.geometry.setDrawRange(0, moteGeo.drawRange.count * 6);
}

// Three r170 does not notice a changed emissiveIntensity, so the halls kept the
// glow of the hour the page loaded: too dull by day or too bright at night. A
// material with a node of its own is looked at every frame; this is the node it
// would have used anyway.
function dimGlow() {
  for (const material of [...glowMats, flameMat])
    material.emissiveNode = THREE.materialEmissive;
  skinTwin();
  // the twin of addLamplight() in world/clouds.js
  const lamp = THREE.uniform(U_LAMP.value).mul(
    THREE.attribute("lamp", "float"),
  );
  bakedMat.emissiveNode = THREE.materialEmissive
    .add(lamp)
    .mul(THREE.diffuseColor.rgb);
}

// the painted surfaces: the twin of SKIN_GLSL in world/skins.js
function skinTwin() {
  const skin = THREE.varying(THREE.attribute("skin", "vec3")),
    layer = THREE.int(skin.z.add(0.5)),
    map = U_SKINS.skins.value;
  const at = (/** @type {TSLNode} */ uv) => THREE.texture(map, uv).depth(layer);
  const tone = at(skin.xy).rgb;
  bakedMat.colorNode = THREE.vec4(tone.mul(tone).mul(1.7), 1);
  const right = at(skin.xy.add(THREE.dFdx(skin.xy))).g.sub(tone.g),
    up = at(skin.xy.add(THREE.dFdy(skin.xy))).g.sub(tone.g);
  // a list of numbers by layer, as a chain of choices
  const deep = RELIEF.reduce(
    (rest, r, i) => THREE.select(layer.equal(i), THREE.float(r), rest),
    /** @type {TSLNode} */ (THREE.float(0)),
  );
  const n = THREE.normalView,
    px = THREE.dFdx(THREE.positionView),
    py = THREE.dFdy(THREE.positionView);
  const a = THREE.cross(py, n),
    b = THREE.cross(n, px),
    det = THREE.dot(px, a).mul(THREE.faceDirection);
  const tilt = a.mul(right).add(b.mul(up)).mul(THREE.sign(det)).mul(deep);
  bakedMat.normalNode = THREE.normalize(THREE.abs(det).mul(n).sub(tilt));
}

export function useNodeShaders() {
  renderer.library.lightNodes.set(
    THREE.HemisphereLight,
    /** @type {any} */ (SkyFillNode),
  );
  dimGlow(); // before the lawn joins the list: its material follows by itself
  sky.material = skyMaterial;
  land.material = seaMaterial;
  const lawn = grassMaterial();
  grassRings.forEach(({ mesh }, k) => {
    mesh.userData.ring = GRASS_RINGS[k];
    mesh.material = lawn;
  });
  motes.layers.set(1); // the camera draws layer 0 only, whatever sets .visible
  pollen = moteMesh();
  swapShafts(rays);
  shadeSunByClouds();
}

// Build every pipeline before the first frame. WebGPU compiles them in parallel
// and off the main thread this way; left to the first frames, each new material
// stalls a frame of its own, and the slow frames also make the automatic
// graphics settings give up detail that was never too slow.
export async function warmUp() {
  syncNodes();
  const t0 = performance.now();
  // Three r170's compileAsync passes the wrong arguments for transparent
  // objects, so those few (pollen, light shafts) build on the first frame
  renderer.transparent = false;
  await renderer.compileAsync(scene, camera);
  renderer.transparent = true;
  console.info(
    `[renderer] shaders ready in ${Math.round(performance.now() - t0)} ms`,
  );
}
