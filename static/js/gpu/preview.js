// WebGPU preview: hides what still depends on GLSL and adds a plain sea.
import * as THREE from "three";
import { OCEAN_Y } from "../core/config.js";
import { renderer, scene } from "../core/renderer.js";

function showBackend() {
  const gpu = renderer.backend?.isWebGPUBackend;
  const name = gpu ? "WebGPU" : "WebGL 2 (WebGPU unavailable)";
  console.info("palace renderer:", name);
  const label = document.createElement("div");
  label.textContent = name;
  label.style.cssText =
    "position:fixed;left:1rem;top:5rem;z-index:9;font-size:0.8rem";
  document.body.append(label);
}

export function preparePreview() {
  showBackend();
  scene.traverse((object) => {
    // the camera only draws layer 0, so these stay hidden whatever sets .visible
    const glsl = object.material?.isShaderMaterial;
    if (glsl || object.geometry?.isInstancedBufferGeometry)
      object.layers.set(1);
  });
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(1600, 1600),
    new THREE.MeshLambertMaterial({ color: 0x6f9fc4 }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = OCEAN_Y;
  scene.add(sea);
}
