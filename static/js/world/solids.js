// @ts-check
// The plain solids that cue objects are built from (things.js, things-more.js).
import * as THREE from "three";

/** @typedef {THREE.Material} M */
/** @typedef {(c: M, w: M, d: M) => THREE.Object3D[]} Build */

export const TAU = Math.PI * 2;
/**
 * @param {THREE.BufferGeometry} geo
 * @param {M} m
 */
export const mesh = (geo, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
};
/** a cylinder of radius r (r2 at the bottom), height h, centred at y */
export const cyl = (
  /** @type {number} */ r,
  /** @type {number} */ h,
  /** @type {M} */ m,
  x = 0,
  y = 0,
  z = 0,
  r2 = r,
  seg = 20,
) => mesh(new THREE.CylinderGeometry(r, r2, h, seg), m, x, y, z);
export const ball = (
  /** @type {number} */ r,
  /** @type {M} */ m,
  x = 0,
  y = 0,
  z = 0,
) => mesh(new THREE.SphereGeometry(r, 20, 14), m, x, y, z);
/** a ring standing upright, facing z */
export const ring = (
  /** @type {number} */ R,
  /** @type {number} */ r,
  /** @type {M} */ m,
  x = 0,
  y = 0,
  z = 0,
  arc = TAU,
) => mesh(new THREE.TorusGeometry(R, r, 10, 28, arc), m, x, y, z);
export const cone = (
  /** @type {number} */ r,
  /** @type {number} */ h,
  /** @type {M} */ m,
  x = 0,
  y = 0,
  z = 0,
  seg = 20,
) => mesh(new THREE.ConeGeometry(r, h, seg), m, x, y, z);
/**
 * @template {THREE.Object3D} T
 * @param {T} o
 */
export const turn = (o, x = 0, y = 0, z = 0) => (o.rotation.set(x, y, z), o);
/**
 * @template {THREE.Object3D} T
 * @param {T} o
 */
export const squash = (o, x = 1, y = 1, z = 1) => (o.scale.set(x, y, z), o);
/** a flat outline pulled out to depth t, standing on the table, facing z */
export const slab = (
  /** @type {[number, number][]} */ pts,
  /** @type {number} */ t,
  /** @type {M} */ m,
) => {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false });
  return mesh(geo, m, 0, 0, -t / 2);
};
/** a tube along points */
export const tube = (
  /** @type {[number, number, number][]} */ pts,
  /** @type {number} */ r,
  /** @type {M} */ m,
) => {
  const curve = new THREE.CatmullRomCurve3(
    pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  );
  return mesh(new THREE.TubeGeometry(curve, 48, r, 8, false), m);
};
export const span = (/** @type {number} */ n) =>
  Array.from({ length: n }, (_, i) => i);
/** a tongue of fire, `h` high from its foot at y, its tip blown a little aside */
export const tongue = (
  /** @type {number} */ r,
  /** @type {number} */ h,
  /** @type {M} */ m,
  x = 0,
  y = 0,
  z = 0,
) => {
  const outline = [
    [0, 0],
    [0.7, 0.05],
    [1, 0.22],
    [0.78, 0.45],
    [0.36, 0.72],
    [0, 1],
  ].map(([a, b]) => new THREE.Vector2(a * r, b * h));
  const geo = new THREE.LatheGeometry(outline, 9),
    at = geo.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const t = at.getY(i) / h;
    at.setX(i, at.getX(i) + r * 0.8 * Math.sin(t * 4 + x * 9) * t);
  }
  return mesh(geo, m, x, y, z);
};
/** a post turned on a lathe, `h` high from its foot at y */
export const turned = (
  /** @type {number} */ r,
  /** @type {number} */ h,
  /** @type {M} */ m,
  x = 0,
  y = 0,
  z = 0,
  seg = 8,
) => {
  const outline = [
    [0.8, 0],
    [1, 0.06],
    [0.55, 0.13],
    [0.75, 0.3],
    [1, 0.55],
    [0.8, 0.74],
    [0.5, 0.8],
    [1, 0.87],
    [1, 1],
  ].map(([a, b]) => new THREE.Vector2(a * r, b * h));
  return mesh(new THREE.LatheGeometry(outline, seg), m, x, y, z);
};
/** a stuffed cushion */
export const puff = (
  /** @type {number} */ w,
  /** @type {number} */ h,
  /** @type {number} */ d,
  /** @type {M} */ m,
  x = 0,
  y = 0,
  z = 0,
) => {
  const geo = new THREE.SphereGeometry(1, 20, 10),
    at = geo.attributes.position;
  const full = (/** @type {number} */ v, /** @type {number} */ k) =>
    Math.sign(v) * Math.abs(v) ** k;
  for (let i = 0; i < at.count; i++)
    at.setXYZ(
      i,
      (full(at.getX(i), 0.35) * w) / 2,
      (full(at.getY(i), 0.6) * h) / 2,
      (full(at.getZ(i), 0.35) * d) / 2,
    );
  geo.computeVertexNormals();
  return mesh(geo, m, x, y, z);
};
