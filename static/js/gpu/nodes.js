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
import { drawnWith, fireMat } from "../world/fire.js";
import { fireTwin } from "./fire.js";
import { flameMat } from "../world/lamps.js";
import { FIT, KINDS, NOISE } from "../world/grain.js";
import { bakedMat, leafMat } from "../world/materials.js";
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
  grainTwin();
  leafMat.normalNode = THREE.transformNormalToView(THREE.normalLocal).mul(
    THREE.faceDirection,
  );
  // the twin of addLamplight() in world/clouds.js
  const lamp = THREE.uniform(U_LAMP.value).mul(
    THREE.attribute("lamp", "float"),
  );
  for (const material of [bakedMat, leafMat])
    material.emissiveNode = THREE.materialEmissive
      .add(lamp)
      .mul(THREE.diffuseColor.rgb);
}

// the unevenness of stone and wood: the twin of GRAIN_GLSL in world/grain.js
function grainTwin() {
  const grain = THREE.varying(THREE.attribute("grain", "vec4")),
    kind = THREE.int(grain.w.mul(8).add(0.5));
  /** one of a list by kind, as a chain of choices */
  const pick = (/** @type {(k: typeof KINDS[0]) => TSLNode} */ read) =>
    KINDS.reduce(
      (rest, k, i) => THREE.select(kind.equal(i), read(k), rest),
      read(KINDS[0]),
    );
  const often = pick((k) => THREE.vec3(...k.often)),
    strong = pick((k) => THREE.vec3(...k.strong)),
    rough = pick((k) => THREE.float(k.rough)),
    tint = pick((k) => THREE.float(k.tint));
  const p = grain.xyz.mul(FIT),
    wide = THREE.fwidth(p),
    most = THREE.max(wide.x, THREE.max(wide.y, wide.z));
  const seen = THREE.oneMinus(
    THREE.smoothstep(THREE.vec3(0.02), THREE.vec3(0.09), often.mul(most)),
  );
  const at = (/** @type {TSLNode} */ uvw) => {
    const p = uvw.mul(64).add(0.5),
      f = THREE.fract(p),
      eased = f.mul(f).mul(f.mul(-2).add(3));
    return THREE.texture3D(
      NOISE.value,
      THREE.floor(p).add(eased).sub(0.5).div(64),
      THREE.int(0),
    ).r;
  };
  const n = THREE.vec3(
    at(p.mul(often.x)),
    at(p.mul(often.y).add(0.37)),
    at(p.mul(often.z).add(0.71)),
  )
    .sub(0.5)
    .mul(seen)
    .toVar();
  const t = n.x.mul(tint);
  bakedMat.colorNode = THREE.vec4(
    THREE.vec3(t, t.mul(0.2), t.negate())
      .add(1)
      .mul(THREE.dot(n, strong).add(1)),
    1,
  );
  const high = n.y.mul(0.6).add(n.z.mul(0.5)),
    view = THREE.normalView,
    px = THREE.dFdx(THREE.positionView),
    py = THREE.dFdy(THREE.positionView);
  const a = THREE.cross(py, view),
    b = THREE.cross(view, px),
    det = THREE.dot(px, a).mul(THREE.faceDirection);
  const tilt = a.mul(THREE.dFdx(high)).add(b.mul(THREE.dFdy(high)));
  bakedMat.normalNode = THREE.normalize(
    THREE.abs(det)
      .mul(view)
      .sub(tilt.mul(THREE.sign(det)).mul(rough)),
  );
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
  const fire = fireTwin();
  drawnWith.material = fire;
  scene.traverse((o) => {
    if (o instanceof THREE.Mesh && o.material === fireMat) o.material = fire;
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
