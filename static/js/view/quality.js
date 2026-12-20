// @ts-check
// Resolution, settings and automatic graphics scaling.
import { settings } from "../core/config.js";
import { state } from "../core/state.js";
import { GPU, camera, renderer } from "../core/renderer.js";
import { post, renderTarget } from "./panini.js";
import { sun } from "../world/light.js";
import { rays } from "../world/shafts.js";
import { skyMat } from "../world/sky.js";
import { U_CLOUD } from "../world/clouds.js";
import { grass, grassRings } from "../grass/blades.js";
import { moteGeo, motes } from "../grass/motes.js";

// automatic graphics: while frames are slow, give up one thing at a time (never saved; touching a setting starts again)
const STEPS = [
  { scale: 0.85 },
  { scale: 0.7, shadows: 1 },
  { clouds: 1, grass: 1 },
  { scale: 0.6, rays: false },
  { clouds: 0, grass: 0 },
  { scale: 0.5, shadows: 0 },
];
export let drawn = { ...settings };
function quality() {
  /** @type {Record<string, any>} */
  const next = { ...settings };
  for (const step of STEPS.slice(0, state.tier))
    for (const [k, v] of Object.entries(step))
      next[k] = typeof v === "boolean" ? next[k] && v : Math.min(next[k], v);
  drawn = /** @type {typeof settings} */ (next);
}
let slowT = 0,
  slowN = 0,
  settle = 5000;
/**
 * @param {number} ms
 */
export function watchSpeed(ms) {
  if (!drawn.auto || document.hidden || ms > 1500) return; // a stall or a background tab says nothing about speed
  if (settle > 0) {
    settle -= ms;
    return;
  }
  slowT += ms;
  slowN++;
  if (slowT < 3000) return;
  if (slowT / slowN > 28 && state.tier < STEPS.length) {
    state.tier++;
    applySettings();
  } // under about 36 frames a second
  slowT = slowN = 0;
}
/**
 * @param {number} wait
 */
function resetWatch(wait) {
  settle = wait;
  slowT = slowN = 0;
}
function resize() {
  const dpr = renderer.getPixelRatio(),
    asp = innerWidth / innerHeight,
    d = settings.panini,
    u = post.uniforms;
  renderer.setSize(innerWidth, innerHeight, false);
  // increase render scale when zoomed to maintain clarity
  const zoomScale = state.zoom > 1 ? state.zoom : 1;
  renderTarget.setSize(
    Math.max(2, Math.floor(innerWidth * dpr * drawn.scale * zoomScale)),
    Math.max(2, Math.floor(innerHeight * dpr * drawn.scale * zoomScale)),
  );
  // xe: the field of view at the centre of the screen. tm: how wide the flat render must be to cover the edges
  const xe = Math.tan((settings.fov * Math.PI) / 360),
    k = xe / (d + 1);
  const tm = Math.tan(
    Math.atan(k) + Math.asin(Math.min(1, (k * d) / Math.sqrt(1 + k * k))),
  );
  u.aspect.value = asp;
  u.d.value = d;
  u.xe.value = xe;
  u.tm.value = tm;
  camera.aspect = asp;
  camera.fov = Math.min(150, (2 * Math.atan(tm / asp) * 180) / Math.PI);
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);

export function applySettings() {
  quality();
  resetWatch(1500);
  sun.castShadow = drawn.shadows > 0;
  const size = drawn.shadows === 1 ? 2048 : 4096;
  // with WebGPU the map keeps its first size: the lit materials stay bound to the
  // first map, and a resized one leaves them reading a deleted texture
  const fixed = GPU && sun.shadow.map;
  if (sun.shadow.mapSize.x !== size && !fixed) {
    sun.shadow.mapSize.set(size, size);
    if (sun.shadow.map) {
      sun.shadow.map.dispose();
      sun.shadow.map = null;
    }
  }
  rays.visible = drawn.rays;
  skyMat.uniforms.steps.value = [0, 6, 12][drawn.clouds] ?? 12;
  U_CLOUD.cloudSteps.value = [0, 3, 5][drawn.clouds] ?? 5;
  grass.visible = drawn.grass > 0;
  grassRings.forEach((r) => {
    r.geo.instanceCount = r.n[Math.max(drawn.grass - 1, 0)] ?? r.n[1];
  });
  motes.visible = drawn.grass > 0;
  moteGeo.setDrawRange(0, [0, 250, 600][drawn.grass] ?? 600);
  post.uniforms.expo.value = settings.bright;
  resize();
}

export function updateRenderTargetForZoom() {
  resize();
}
