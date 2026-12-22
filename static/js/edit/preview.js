// @ts-check
// A small turning view of one object, for the edit page.
import * as THREE from "three";
import { REDUCED_MOTION } from "../core/config.js";
import { U_CLOUD } from "../world/clouds.js";
import { dark, makeObj } from "../world/items.js";
import { pageMat } from "../world/materials.js";

U_CLOUD.cloudSteps.value = 0; // no clouds in here
const scene = new THREE.Scene(),
  camera = new THREE.PerspectiveCamera(35, 1, 0.1, 20),
  holder = new THREE.Group(),
  sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(2, 3, 2);
scene.add(new THREE.HemisphereLight(0xffffff, 0xb8b4aa, 1.6), sun, holder);
camera.position.set(0, 1.1, 2.6);
camera.lookAt(0, 0, 0);

/** @param {string} shape @param {string} color */
export function showShape(shape, color) {
  holder.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    if (o.material !== pageMat && o.material !== dark) o.material.dispose();
  });
  const object = makeObj(shape, color),
    ball = new THREE.Box3()
      .setFromObject(object)
      .getBoundingSphere(new THREE.Sphere());
  object.scale.setScalar(0.75 / ball.radius);
  object.position.sub(ball.center).multiplyScalar(0.75 / ball.radius);
  holder.clear();
  holder.add(object);
}

/** @param {HTMLCanvasElement} canvas */
export function startPreview(canvas) {
  /** @type {THREE.WebGLRenderer} */
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
    });
  } catch (e) {
    canvas.hidden = true; // no WebGL: the rest of the page still works
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setAnimationLoop((now) => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const size = renderer.getSize(new THREE.Vector2());
    if (size.x !== w || size.y !== h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    holder.rotation.y = REDUCED_MOTION ? 0.4 : now / 1400;
    renderer.render(scene, camera);
  });
}
