// With ?webgpu: swaps every GLSL shader for its node (TSL) twin, which WebGPU
// (or the WebGL 2 backend it falls back to) can draw.
import * as THREE from "three";
import { GRASS_RINGS, grassRings } from "../grass/blades.js";
import { land, sky } from "../world/sky.js";
import { moteGeo, motes } from "../grass/motes.js";
import { rays } from "../world/shafts.js";
import { grassMaterial } from "./grass.js";
import { moteMesh } from "./motes.js";
import { seaMaterial, skyMaterial } from "./sky.js";
import { swapShafts } from "./shafts.js";
import { shadeSunByClouds } from "./sunshade.js";

import { syncUniforms } from "./uniforms.js";
export { drawWide } from "./panini.js";

let pollen = null;

// once a frame: the shared sky values, and the pollen follows the quality settings
export function syncNodes() {
  syncUniforms();
  pollen.visible = motes.visible;
  pollen.geometry.setDrawRange(0, moteGeo.drawRange.count * 6);
}

export function useNodeShaders() {
  sky.material = skyMaterial;
  land.material = seaMaterial;
  // The disc's centre vertex sits right under the camera, where WebGPU's depth
  // interpolation breaks down (the sea then covered everything). A grid with an
  // odd number of cells has no vertex there, and still reaches 880 m.
  land.geometry = new THREE.PlaneGeometry(1760, 1760, 33, 33);
  grassRings.forEach(({ mesh }, k) => {
    mesh.material = grassMaterial(GRASS_RINGS[k]);
  });
  motes.layers.set(1); // the camera draws layer 0 only, whatever sets .visible
  pollen = moteMesh();
  swapShafts(rays);
  shadeSunByClouds();
}
