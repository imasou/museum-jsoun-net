// @ts-check
// What need not be drawn: whatever is beyond the horizon of a planet, your own or
// another; what is far away is drawn with fewer triangles (simplify.js); and another
// planet is a few simple meshes until you come close (far.js).
// (three.js itself leaves out what is outside the view.)
import * as THREE from "three";
import { PLANETS, fromSpace, toSpace } from "../core/planets.js";
import { MODULES } from "../../data.js";
import { fireMat } from "./fire.js";
import { makeFar, partOfFar } from "./far.js";
import { bakedMat } from "./materials.js";
import { worlds } from "./place.js";

/** @typedef {{ list: THREE.BufferAttribute, from: number }} Level drawn from so many metres off */
/** a still mesh, with the ball it fits in as its planet has it
 * inside: whether it is only drawn on the floor you are on
 * @typedef {{ mesh: THREE.Mesh, at: import("../core/planets.js").Vec, r: number, inside: boolean }} Still */

const FROM = [90, 210], // metres
  CELLS = [0.15, 0.4, 0.45], // how wide the cubes are from there on, and for another planet
  OTHER = 130, // so far from its ground, a planet is another
  FEWEST = 3000; // triangles, for a simpler version to be worth it
/** the versions of a mesh, the full one first @type {WeakMap<THREE.BufferGeometry, Level[]>} */
const levels = new WeakMap();
/** the still meshes on each planet @type {Still[][]} */
const still = PLANETS.map(() => []);

/** the triangles for another planet @type {WeakMap<THREE.BufferGeometry, THREE.BufferAttribute>} */
const least = new WeakMap();
/** each planet from afar, and which meshes it was made of
 * @type {{ meshes: THREE.Mesh[], of: string, busy: boolean, seen: string }[]} */
const afar = PLANETS.map(() => ({ meshes: [], of: "", busy: false, seen: "" }));

/** @type {Map<number, THREE.BufferGeometry>} */
const asked = new Map();
/** @type {THREE.BufferGeometry[]} */
const queue = [];
const worker = new Worker(new URL("./simplify.js", import.meta.url), {
  type: "module",
});
/** while you walk, one at a time, so that copying the corners is never much work;
 * behind the loading screen, several, so that the worker never waits */
let atOnce = 1;
function ask() {
  const geo = asked.size >= atOnce ? undefined : queue.shift();
  if (!geo) return;
  const { position, normal } = geo.attributes,
    id = geo.id;
  asked.set(id, geo);
  const [p, n, i] = [position, normal, geo.index].map((o) =>
    /** @type {THREE.BufferAttribute} */ (o).array.slice(),
  );
  worker.postMessage(
    { id, position: p, normal: n, index: i, cells: CELLS },
    [p, n, i].map((o) => /** @type {ArrayBuffer} */ (o.buffer)),
  );
  ask();
}
worker.onmessage = (/** @type {MessageEvent} */ { data }) => {
  const geo = asked.get(data.id);
  asked.delete(data.id);
  if (geo) {
    const lists = data.lists.map(
      (/** @type {Uint32Array} */ list) => new THREE.BufferAttribute(list, 1),
    );
    least.set(geo, lists.pop());
    FROM.forEach((from, k) => levels.get(geo)?.push({ from, list: lists[k] }));
  }
  ask();
};

/** make planet i from afar, once all that is on it is there and has been simplified */
function remake(/** @type {number} */ i) {
  const far = afar[i],
    parts = still[i].filter(({ mesh, inside }) => !inside && partOfFar(mesh)),
    now = parts.map(({ mesh }) => mesh.geometry.id).join();
  const settled = now === far.seen;
  far.seen = now;
  if (!settled || far.busy || now === far.of || queue.length || asked.size)
    return;
  far.busy = true;
  const all = parts.map(({ mesh }) => ({
    mesh,
    list:
      mesh.geometry.userData.fewer ??
      least.get(mesh.geometry) ??
      /** @type {THREE.BufferAttribute} */ (mesh.geometry.index),
  }));
  makeFar(i, all, (made) => {
    for (const mesh of far.meshes) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
    }
    Object.assign(far, { meshes: made, of: now, busy: false });
    fresh.push(...made);
  });
}

/** meshes that were never drawn: the graphics card has to be given each of them,
 * one in a frame, so that it doesn't get all of a planet when you turn to it
 * @type {THREE.Mesh[]} */
const fresh = [];
const known = new WeakSet();
/** @type {THREE.Mesh | undefined} */
let given;
function give() {
  if (given) given.frustumCulled = true;
  given = fresh.shift();
  if (!given) return;
  given.visible = true;
  given.frustumCulled = false;
  // its floor may be out of sight: showFloors hides it again
  if (given.parent?.userData.floor) given.parent.visible = true;
}

const own = new THREE.Matrix4(),
  ball = new THREE.Sphere();
/** look again at what stands on planet i: more is built all the time */
function survey(/** @type {number} */ i, view = true) {
  worlds[i].updateMatrixWorld();
  own.copy(worlds[i].matrixWorld).invert();
  still[i] = [];
  worlds[i].traverse((o) => {
    const mesh = /** @type {THREE.Mesh} */ (o);
    if (!mesh.isMesh || mesh.userData.moves) return;
    const geo = mesh.geometry;
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    ball.copy(/** @type {THREE.Sphere} */ (geo.boundingSphere));
    ball.applyMatrix4(mesh.matrixWorld).applyMatrix4(own);
    const { x, y, z } = ball.center;
    const inside = Boolean(mesh.parent?.userData.floor);
    still[i].push({ mesh, at: [x, y, z], r: ball.radius + 1, inside });
    if (!known.has(mesh)) fresh.push(mesh);
    known.add(mesh);
    if (levels.has(geo) || mesh.material !== bakedMat || !geo.index) return;
    if (geo.userData.fewer) return;
    if (geo.index.count < FEWEST * 3) return;
    levels.set(geo, [{ list: geo.index, from: 0 }]);
    queue.push(geo);
  });
  ask();
  if (view) remake(i);
}

/** the planets there are, and what of them hides things: the ball under the hills */
const BALLS = PLANETS.slice(0, MODULES.length + 1).map((p) => ({
  p,
  r: p.r - p.hills - 2,
}));
/** is a ball (x, y, z, r) hidden behind a planet, seen from `eye`? All in space. */
function hidden(
  /** @type {import("../core/planets.js").Vec} */ eye,
  /** @type {import("../core/planets.js").Vec} */ at,
  /** @type {number} */ r,
) {
  const [x, y, z] = at.map((v, k) => v - eye[k]),
    far = Math.hypot(x, y, z);
  if (far <= r) return false;
  return BALLS.some(({ p, r: wide }) => {
    const [a, b, c] = [p.x - eye[0], p.y - eye[1], p.z - eye[2]],
      off = Math.hypot(a, b, c);
    if (off <= wide) return false;
    const along = (x * a + y * b + z * c) / off;
    // past where the view touches the planet, and wholly within its outline
    if (along - r < (off * off - wide * wide) / off) return false;
    return (
      Math.acos(Math.min(1, along / far)) + Math.asin(r / far) <
      Math.asin(wide / off)
    );
  });
}

/** draw the real things on planet p, those that can be seen from `eye` */
function drawNear(
  /** @type {import("../core/planets.js").Planet} */ p,
  /** @type {import("../core/planets.js").Vec} */ eye,
) {
  const near = fromSpace(p, ...eye);
  for (const { mesh, at, r } of still[p.i]) {
    mesh.visible = !hidden(eye, toSpace(p, ...at), r);
    const versions = mesh.visible && levels.get(mesh.geometry);
    if (!versions || versions.length < 2) continue;
    const far =
      Math.hypot(at[0] - near[0], at[1] - near[1], at[2] - near[2]) - r;
    let k = versions.length - 1;
    while (k && far < versions[k].from) k--;
    if (mesh.geometry.index !== versions[k].list)
      mesh.geometry.setIndex(versions[k].list);
  }
}

let turn = 0;
/** choose what to draw, seen from `eye` in space */
export function cull(/** @type {THREE.Vector3} */ { x, y, z }) {
  // one planet every few frames
  if (turn++ % 10 === 0) survey(Math.floor(turn / 10) % BALLS.length);
  const eye = /** @type {import("../core/planets.js").Vec} */ ([x, y, z]);
  for (const { p } of BALLS) {
    const { meshes } = afar[p.i],
      off = Math.hypot(x - p.x, y - p.y, z - p.z) - p.r,
      other = meshes.length > 0 && off > OTHER,
      seen = other && !hidden(eye, [p.x, p.y, p.z], p.r + 40);
    for (const mesh of meshes) mesh.visible = seen;
    if (!other) drawNear(p, eye);
    else
      for (const { mesh } of still[p.i])
        mesh.visible = seen && !partOfFar(mesh) && mesh.material !== fireMat;
  }
  give();
}

/** start on the simpler meshes of what is there, while more is being built */
export function simplifyAhead() {
  atOnce = 8;
  for (const { p } of BALLS) survey(p.i, false);
}

/** whether every planet has its simpler meshes and its view from afar */
export function settled() {
  for (const { p } of BALLS) survey(p.i);
  return (
    !queue.length &&
    !asked.size &&
    afar.every((f) => !f.busy && f.of === f.seen)
  );
}

/** draw everything once, seen or not, so that the graphics card has it all and
 * none of it has to be sent to it while you walk */
export function uploadAll(
  /** @type {THREE.Scene} */ scene,
  /** @type {() => void} */ draw,
) {
  /** @type {(() => void)[]} */
  const undo = [];
  scene.traverse((o) => {
    // showing a light would ask for other shaders than the ones in use
    if (/** @type {any} */ (o).isLight) return;
    const { visible, frustumCulled } = o;
    Object.assign(o, { visible: true, frustumCulled: false });
    undo.push(() => Object.assign(o, { visible, frustumCulled }));
  });
  draw();
  for (const back of undo) back();
  fresh.length = 0;
  atOnce = 1;
}
