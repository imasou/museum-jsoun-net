// @ts-check
// The cue objects an item can be: each is a small model built from plain
// solids, standing on the table with its origin on the tabletop. `c` is the
// item's colour, `w` white and `d` a dark accent. Add a builder here and its
// name to THINGS in modules.js to make a new one.
import * as THREE from "three";
import { box } from "./materials.js";

/** @typedef {THREE.Material} M */
/** @typedef {(c: M, w: M, d: M) => THREE.Object3D[]} Build */

const TAU = Math.PI * 2;
/**
 * @param {THREE.BufferGeometry} geo
 * @param {M} m
 */
const mesh = (geo, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  return o;
};
/** a cylinder of radius r (r2 at the bottom), height h, centred at y */
const cyl = (
  /** @type {number} */ r,
  /** @type {number} */ h,
  /** @type {M} */ m,
  x = 0,
  y = 0,
  z = 0,
  r2 = r,
  seg = 20,
) => mesh(new THREE.CylinderGeometry(r, r2, h, seg), m, x, y, z);
const ball = (
  /** @type {number} */ r,
  /** @type {M} */ m,
  x = 0,
  y = 0,
  z = 0,
) => mesh(new THREE.SphereGeometry(r, 20, 14), m, x, y, z);
/** a ring standing upright, facing z */
const ring = (
  /** @type {number} */ R,
  /** @type {number} */ r,
  /** @type {M} */ m,
  x = 0,
  y = 0,
  z = 0,
  arc = TAU,
) => mesh(new THREE.TorusGeometry(R, r, 10, 28, arc), m, x, y, z);
const cone = (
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
const turn = (o, x = 0, y = 0, z = 0) => (o.rotation.set(x, y, z), o);
/**
 * @template {THREE.Object3D} T
 * @param {T} o
 */
const squash = (o, x = 1, y = 1, z = 1) => (o.scale.set(x, y, z), o);
/** a flat outline pulled out to depth t, standing on the table, facing z */
const slab = (
  /** @type {[number, number][]} */ pts,
  /** @type {number} */ t,
  /** @type {M} */ m,
) => {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false });
  return mesh(geo, m, 0, 0, -t / 2);
};
/** a tube along points */
const tube = (
  /** @type {[number, number, number][]} */ pts,
  /** @type {number} */ r,
  /** @type {M} */ m,
) => {
  const curve = new THREE.CatmullRomCurve3(
    pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  );
  return mesh(new THREE.TubeGeometry(curve, 48, r, 8, false), m);
};
const span = (/** @type {number} */ n) =>
  Array.from({ length: n }, (_, i) => i);

/** @type {Record<string, Build>} */
const kitchen = {
  mug: (c, w) => [
    cyl(0.16, 0.32, c, 0, 0.16),
    cyl(0.14, 0.01, w, 0, 0.3),
    ring(0.09, 0.025, c, 0.18, 0.17),
  ],
  kettle: (c, w) => [
    squash(ball(0.2, c, 0, 0.2), 1, 0.85, 1),
    turn(cyl(0.03, 0.22, c, 0.24, 0.26, 0, 0.045), 0, 0, -0.9),
    ring(0.12, 0.02, w, 0, 0.36),
    cyl(0.06, 0.04, w, 0, 0.37),
  ],
  flask: (c, w) => [
    cyl(0.06, 0.34, w, 0, 0.17, 0, 0.22),
    cyl(0.05, 0.16, w, 0, 0.42),
    cyl(0.17, 0.12, c, 0, 0.07, 0, 0.21),
  ],
  bucket: (c, w) => [
    cyl(0.2, 0.34, c, 0, 0.17, 0, 0.15),
    ring(0.2, 0.012, w, 0, 0.34, 0, Math.PI),
  ],
  candle: (c, w) => [
    cyl(0.16, 0.03, w, 0, 0.015),
    cyl(0.06, 0.4, w, 0, 0.22),
    cone(0.035, 0.1, c, 0, 0.48),
  ],
  donut: (c, w) => [
    turn(ring(0.18, 0.08, w, 0, 0.08), Math.PI / 2),
    turn(ring(0.18, 0.075, c, 0, 0.1), Math.PI / 2),
  ],
  mushroom: (c, w) => [
    cyl(0.07, 0.3, w, 0, 0.15),
    mesh(
      new THREE.SphereGeometry(0.24, 20, 10, 0, TAU, 0, Math.PI / 2),
      c,
      0,
      0.28,
    ),
  ],
  cactus: (c, w) => [
    cyl(0.16, 0.2, w, 0, 0.1, 0, 0.12),
    cyl(0.07, 0.5, c, 0, 0.45),
    cyl(0.04, 0.2, c, 0.13, 0.5),
    cyl(0.04, 0.16, c, -0.12, 0.42),
    box(0.1, 0.04, 0.06, c, 0.08, 0.41, 0),
    box(0.08, 0.04, 0.06, c, -0.08, 0.34, 0),
  ],
};

/** @type {Record<string, Build>} */
const tools = {
  hammer: (c, w) => [
    cyl(0.025, 0.6, w, 0, 0.3),
    box(0.34, 0.1, 0.1, c, 0, 0.62, 0),
  ],
  ladder: (c, w) => [
    box(0.04, 1, 0.04, c, -0.18, 0.5, 0),
    box(0.04, 1, 0.04, c, 0.18, 0.5, 0),
    ...span(5).map((i) => box(0.36, 0.03, 0.03, w, 0, 0.12 + i * 0.19, 0)),
  ],
  key: (c, w) => [
    turn(ring(0.1, 0.03, c, -0.22, 0.03), Math.PI / 2),
    box(0.36, 0.04, 0.05, c, 0.04, 0.03, 0),
    box(0.04, 0.04, 0.1, w, 0.16, 0.03, 0.06),
    box(0.04, 0.04, 0.07, w, 0.08, 0.03, 0.05),
  ],
  magnet: (c, w) => [
    turn(ring(0.17, 0.06, c, 0, 0.36, 0, Math.PI), 0, 0, Math.PI),
    box(0.12, 0.16, 0.12, c, -0.17, 0.28, 0),
    box(0.12, 0.16, 0.12, c, 0.17, 0.28, 0),
    box(0.12, 0.12, 0.12, w, -0.17, 0.12, 0),
    box(0.12, 0.12, 0.12, w, 0.17, 0.12, 0),
  ],
  spring: (c, w) => [
    cyl(0.18, 0.03, w, 0, 0.015),
    ...span(7).map((i) =>
      turn(ring(0.13, 0.02, c, 0, 0.07 + i * 0.07), Math.PI / 2 + 0.12),
    ),
    cyl(0.18, 0.03, w, 0, 0.56),
  ],
  pencil: (c, w, d) => [
    turn(cyl(0.04, 0.6, c, 0, 0.04, 0, 0.04, 6), 0, 0, Math.PI / 2),
    turn(cone(0.04, 0.12, w, 0.36, 0.04), 0, 0, -Math.PI / 2),
    turn(cone(0.012, 0.04, d, 0.43, 0.04), 0, 0, -Math.PI / 2),
    turn(cyl(0.04, 0.06, w, -0.33, 0.04), 0, 0, Math.PI / 2),
  ],
  magnifier: (c, w) => [
    turn(ring(0.16, 0.025, c, 0, 0.45), 0, 0, 0),
    turn(cyl(0.15, 0.01, w, 0, 0.45), Math.PI / 2),
    cyl(0.03, 0.28, c, 0, 0.15),
    cyl(0.12, 0.02, w, 0, 0.01),
  ],
  thermometer: (c, w) => [
    cyl(0.12, 0.03, w, 0, 0.015),
    cyl(0.04, 0.8, w, 0, 0.45),
    ball(0.07, c, 0, 0.09),
    cyl(0.022, 0.45, c, 0, 0.32),
  ],
  battery: (c, w) => [
    cyl(0.12, 0.42, c, 0, 0.21),
    cyl(0.121, 0.1, w, 0, 0.37),
    cyl(0.04, 0.04, w, 0, 0.44),
  ],
  resistor: (c, w, d) => [
    turn(cyl(0.008, 0.9, w, 0, 0.1), 0, 0, Math.PI / 2),
    turn(cyl(0.08, 0.34, c, 0, 0.1), 0, 0, Math.PI / 2),
    ...[-0.1, -0.03, 0.04].map((x) =>
      turn(cyl(0.082, 0.03, d, x, 0.1), 0, 0, Math.PI / 2),
    ),
  ],
  capacitor: (c, w) => [
    box(0.04, 0.4, 0.3, c, -0.06, 0.28, 0),
    box(0.04, 0.4, 0.3, c, 0.06, 0.28, 0),
    turn(cyl(0.008, 0.3, w, -0.22, 0.28), 0, 0, Math.PI / 2),
    turn(cyl(0.008, 0.3, w, 0.22, 0.28), 0, 0, Math.PI / 2),
  ],
  switch: (c, w) => [
    box(0.3, 0.42, 0.05, w, 0, 0.21, 0),
    turn(box(0.07, 0.18, 0.07, c, 0, 0.24, 0.08), 0.5),
  ],
  bulb: (c, w) => [ball(0.16, w, 0, 0.36), cyl(0.07, 0.16, c, 0, 0.12)],
};

/** @type {Record<string, Build>} */
const play = {
  die: (c, w) => [
    box(0.36, 0.36, 0.36, w, 0, 0.18, 0),
    ...[
      [0, 0],
      [-0.1, -0.1],
      [0.1, 0.1],
      [-0.1, 0.1],
      [0.1, -0.1],
    ].map(([x, z]) => cyl(0.03, 0.01, c, x, 0.36, z)),
    ...[-0.1, 0, 0.1].map((x) =>
      turn(cyl(0.03, 0.01, c, x, 0.18 + x, 0.18), Math.PI / 2),
    ),
  ],
  coins: (c, w) => [
    ...span(5).map((i) =>
      cyl(0.15, 0.03, c, (i % 2) * 0.02, 0.015 + i * 0.032),
    ),
    turn(cyl(0.15, 0.03, w, 0.3, 0.15), Math.PI / 2),
  ],
  cards: (c, w) =>
    span(5).map((i) =>
      turn(
        box(0.25, 0.36, 0.006, i % 2 ? c : w, 0, 0.2, -i * 0.01),
        0,
        0,
        (i - 2) * 0.25,
      ),
    ),
  lottery: (c, w) => [
    mesh(
      new THREE.SphereGeometry(0.28, 20, 10, 0, TAU, Math.PI / 2, Math.PI / 2),
      w,
      0,
      0.28,
    ),
    ...span(6).map((i) =>
      ball(
        0.07,
        i % 2 ? c : w,
        Math.cos(i) * 0.14,
        0.14 + (i % 3) * 0.05,
        Math.sin(i) * 0.14,
      ),
    ),
  ],
  abacus: (c, w) => [
    box(0.7, 0.04, 0.06, w, 0, 0.02, 0),
    box(0.7, 0.04, 0.06, w, 0, 0.5, 0),
    box(0.04, 0.5, 0.06, w, -0.35, 0.26, 0),
    box(0.04, 0.5, 0.06, w, 0.35, 0.26, 0),
    ...span(4).map((r) =>
      turn(cyl(0.008, 0.66, w, 0, 0.1 + r * 0.11), 0, 0, Math.PI / 2),
    ),
    ...span(12).map((i) =>
      ball(
        0.04,
        c,
        -0.25 + (i % 3) * 0.09 + Math.floor(i / 3) * 0.05,
        0.1 + Math.floor(i / 3) * 0.11,
      ),
    ),
  ],
  dominoes: (c, w) =>
    span(5).map((i) =>
      turn(
        box(0.06, 0.3, 0.16, i % 2 ? c : w, -0.32 + i * 0.16, 0.15, 0),
        0,
        0,
        -Math.min(i, 3) * 0.25,
      ),
    ),
  target: (c, w) => [
    ...[0.3, 0.22, 0.14, 0.06].map((r, i) =>
      turn(cyl(r, 0.03, i % 2 ? w : c, 0, 0.34, i * 0.01), Math.PI / 2),
    ),
    box(0.04, 0.3, 0.04, w, 0, 0.12, -0.05),
  ],
  kite: (c, w) => [
    turn(box(0.38, 0.38, 0.02, c, 0, 0.6, 0), 0, 0, Math.PI / 4),
    tube(
      [
        [0, 0.33, 0],
        [0.08, 0.22, 0.02],
        [-0.05, 0.1, 0],
        [0.04, 0.01, 0],
      ],
      0.01,
      w,
    ),
  ],
  drum: (c, w) => [
    cyl(0.24, 0.3, c, 0, 0.15),
    cyl(0.245, 0.02, w, 0, 0.3),
    turn(cyl(0.012, 0.4, w, 0.1, 0.4, 0.05), 0, 0, 0.8),
    turn(cyl(0.012, 0.4, w, -0.1, 0.4, -0.05), 0, 0, -0.8),
  ],
  guitar: (c, w, d) => [
    squash(ball(0.22, c, 0, 0.22), 1, 1, 0.35),
    squash(ball(0.16, c, 0, 0.46), 1, 1, 0.35),
    turn(cyl(0.05, 0.01, d, 0, 0.32, 0.08), Math.PI / 2),
    box(0.06, 0.42, 0.04, w, 0, 0.78, 0),
    box(0.1, 0.12, 0.04, c, 0, 1.03, 0),
  ],
  seesaw: (c, w) => [
    cone(0.1, 0.18, w, 0, 0.09, 0, 3),
    turn(box(0.9, 0.03, 0.14, c, 0, 0.19, 0), 0, 0, 0.15),
  ],
  trophy: (c, w) => [
    box(0.24, 0.06, 0.24, w, 0, 0.03, 0),
    cyl(0.03, 0.2, c, 0, 0.16),
    cyl(0.18, 0.26, c, 0, 0.39, 0, 0.07),
    ring(0.08, 0.02, c, -0.19, 0.4),
    ring(0.08, 0.02, c, 0.19, 0.4),
  ],
  crown: (c) => [
    cyl(0.2, 0.14, c, 0, 0.07, 0, 0.2, 24),
    ...span(6).map((i) =>
      cone(
        0.04,
        0.12,
        c,
        Math.cos((i * TAU) / 6) * 0.18,
        0.2,
        Math.sin((i * TAU) / 6) * 0.18,
      ),
    ),
  ],
};

/** @type {Record<string, Build>} */
const places = {
  house: (c, w) => [
    box(0.5, 0.36, 0.44, w, 0, 0.18, 0),
    turn(cyl(0.31, 0.5, c, 0, 0.46, 0, 0.31, 3), 0, 0, Math.PI / 2),
    box(0.1, 0.18, 0.02, c, 0, 0.09, 0.225),
  ],
  door: (c, w) => [
    box(0.06, 0.9, 0.08, w, -0.25, 0.45, 0),
    box(0.06, 0.9, 0.08, w, 0.25, 0.45, 0),
    box(0.56, 0.06, 0.08, w, 0, 0.93, 0),
    turn(box(0.44, 0.86, 0.04, c, -0.06, 0.43, 0.18), 0, 0.8),
  ],
  stairs: (c, w) => [
    cyl(0.03, 0.9, w, 0, 0.45),
    ...span(8).map((i) =>
      turn(box(0.3, 0.03, 0.1, c, 0, 0.1 + i * 0.1, 0), 0, (i * TAU) / 10),
    ),
  ],
  tree: (c, w) => [cyl(0.05, 0.24, w, 0, 0.12), cone(0.3, 0.7, c, 0, 0.59)],
  bridge: (c, w) => [
    turn(ring(0.4, 0.03, c, 0, 0, 0, Math.PI), 0, 0, 0),
    box(0.9, 0.03, 0.2, w, 0, 0.32, 0),
    ...[-0.25, 0, 0.25].map((x) =>
      box(
        0.02,
        0.32 - Math.abs(x) * 0.6,
        0.02,
        c,
        x,
        0.16 + Math.abs(x) * 0.3,
        0,
      ),
    ),
  ],
  tower: (c, w) => [
    box(0.12, 0.9, 0.12, w, 0, 0.45, 0),
    ...[0.3, 0.55, 0.8].map((y) =>
      turn(ring(0.1, 0.012, c, 0, y), Math.PI / 2),
    ),
    ball(0.05, c, 0, 0.94),
  ],
  pyramid: (c, w) => [
    ...span(3).flatMap((i) =>
      span(3 - i).map((j) =>
        box(
          0.16,
          0.16,
          0.16,
          (i + j) % 2 ? c : w,
          (j - (2 - i) / 2) * 0.17,
          0.08 + i * 0.16,
          0,
        ),
      ),
    ),
  ],
  bathtub: (c, w) => [
    box(0.7, 0.26, 0.38, c, 0, 0.16, 0),
    box(0.62, 0.02, 0.3, w, 0, 0.26, 0),
    ...[-0.3, 0.3].flatMap((x) =>
      [-0.15, 0.15].map((z) => ball(0.04, c, x, 0.03, z)),
    ),
    turn(ring(0.06, 0.015, w, 0.36, 0.34, 0, Math.PI), 0, 0, Math.PI / 2),
  ],
  chair: (c, w) => [
    box(0.36, 0.04, 0.36, c, 0, 0.26, 0),
    box(0.36, 0.34, 0.04, c, 0, 0.45, -0.16),
    ...[-0.15, 0.15].flatMap((x) =>
      [-0.15, 0.15].map((z) => box(0.04, 0.26, 0.04, w, x, 0.13, z)),
    ),
  ],
  lamp: (c, w) => [
    cyl(0.14, 0.03, w, 0, 0.015),
    cyl(0.02, 0.5, w, 0, 0.27),
    cyl(0.1, 0.22, c, 0, 0.6, 0, 0.22),
  ],
  umbrella: (c, w) => [
    cone(0.42, 0.2, c, 0, 0.75, 0, 8),
    cyl(0.015, 0.75, w, 0, 0.38),
    ring(0.05, 0.015, w, 0.05, 0.02, 0, Math.PI),
  ],
  busstop: (c, w) => [
    cyl(0.12, 0.03, w, 0, 0.015),
    cyl(0.02, 0.85, w, 0, 0.44),
    turn(cyl(0.15, 0.03, c, 0, 0.8), Math.PI / 2),
    box(0.16, 0.24, 0.03, w, 0, 0.55, 0.02),
  ],
  slide: (c, w) => [
    slab(
      [
        [-0.4, 0],
        ...span(9).map(
          (i) =>
            /** @type {[number, number]} */ ([
              -0.4 + i * 0.1,
              0.06 + 0.6 * Math.exp(-i / 2.5),
            ]),
        ),
        [0.4, 0],
      ],
      0.2,
      c,
    ),
    box(0.04, 0.02, 0.24, w, 0.38, 0.06, 0),
  ],
};

/** @type {Record<string, Build>} */
const science = {
  scales: (c, w) => [
    cyl(0.12, 0.04, w, 0, 0.02),
    cyl(0.02, 0.6, w, 0, 0.32),
    box(0.7, 0.03, 0.03, c, 0, 0.62, 0),
    ...[-0.33, 0.33].flatMap((x) => [
      cyl(0.004, 0.2, w, x, 0.52),
      cyl(0.12, 0.02, c, x, 0.42),
    ]),
  ],
  hourglass: (c, w) => [
    cyl(0.2, 0.03, w, 0, 0.015),
    cyl(0.2, 0.03, w, 0, 0.6),
    turn(cone(0.15, 0.28, c, 0, 0.16), Math.PI),
    cone(0.15, 0.28, c, 0, 0.44),
    ...[0, 2.1, 4.2].map((a) =>
      cyl(0.012, 0.6, w, Math.cos(a) * 0.18, 0.3, Math.sin(a) * 0.18),
    ),
  ],
  clock: (c, w, d) => [
    turn(cyl(0.28, 0.06, c, 0, 0.33), Math.PI / 2),
    turn(cyl(0.24, 0.02, w, 0, 0.33, 0.035), Math.PI / 2),
    turn(box(0.02, 0.16, 0.01, d, 0, 0.39, 0.05), 0, 0, 0),
    turn(box(0.02, 0.12, 0.01, d, 0.04, 0.34, 0.05), 0, 0, -1.2),
    box(0.3, 0.06, 0.12, w, 0, 0.03, 0),
  ],
  telescope: (c, w) => [
    turn(cyl(0.06, 0.6, c, 0, 0.55, 0, 0.08), 0, 0, 1.1),
    ...[0, 2.1, 4.2].map((a) =>
      turn(
        cyl(0.012, 0.55, w, Math.cos(a) * 0.12, 0.26, Math.sin(a) * 0.12),
        Math.sin(a) * 0.4,
        0,
        -Math.cos(a) * 0.4,
      ),
    ),
  ],
  globe: (c, w) => [
    cyl(0.12, 0.04, w, 0, 0.02),
    cyl(0.015, 0.2, w, 0, 0.12),
    ball(0.22, c, 0, 0.42),
    turn(ring(0.25, 0.012, w, 0, 0.42), 0, 0.4, 0.3),
  ],
  antenna: (c, w) => [
    cone(0.18, 0.7, w, 0, 0.35, 0, 4),
    ball(0.05, c, 0, 0.75),
    ...[0.1, 0.18, 0.26].map((r) =>
      turn(ring(r, 0.01, c, 0, 0.75, 0, Math.PI / 2), 0, 0, -Math.PI / 4),
    ),
  ],
  bellcurve: (c, w) => [
    slab(
      [
        [-0.45, 0],
        ...span(19).map((i) => {
          const x = -0.45 + i * 0.05;
          return /** @type {[number, number]} */ ([
            x,
            0.02 + 0.55 * Math.exp(-(x * x) / 0.03),
          ]);
        }),
        [0.45, 0],
      ],
      0.06,
      c,
    ),
    box(0.95, 0.02, 0.1, w, 0, 0.01, 0),
  ],
  bars: (c, w) => [
    box(0.8, 0.02, 0.2, w, 0, 0.01, 0),
    ...[0.12, 0.3, 0.5, 0.38, 0.2, 0.08].map((h, i) =>
      box(0.11, h, 0.16, i % 2 ? c : w, -0.3 + i * 0.12, h / 2 + 0.02, 0),
    ),
  ],
  wave: (c, w) => [
    box(0.9, 0.04, 0.06, w, 0, 0.02, 0),
    box(0.04, 0.4, 0.06, w, -0.45, 0.2, 0),
    box(0.04, 0.4, 0.06, w, 0.45, 0.2, 0),
    tube(
      span(17).map((i) => [
        -0.43 + i * 0.054,
        0.3 + 0.12 * Math.sin((i / 16) * TAU),
        0,
      ]),
      0.015,
      c,
    ),
  ],
  heatbar: (c, w) => [
    box(0.6, 0.1, 0.1, c, 0, 0.12, 0),
    box(0.16, 0.24, 0.24, w, -0.38, 0.12, 0),
    box(0.16, 0.24, 0.24, w, 0.38, 0.12, 0),
  ],
  plate: (c, w) => [
    box(0.6, 0.03, 0.6, c, 0, 0.02, 0),
    ...[-0.31, 0.31].map((x) => box(0.02, 0.06, 0.62, w, x, 0.03, 0)),
    box(0.62, 0.06, 0.02, w, 0, 0.03, -0.31),
    box(0.62, 0.12, 0.02, c, 0, 0.06, 0.31),
  ],
  rocket: (c, w) => [
    cyl(0.1, 0.5, w, 0, 0.35),
    cone(0.1, 0.2, c, 0, 0.7),
    ...[0, 2.1, 4.2].map((a) =>
      turn(
        box(0.02, 0.18, 0.14, c, Math.cos(a) * 0.1, 0.12, Math.sin(a) * 0.1),
        0,
        -a,
        0,
      ),
    ),
  ],
  funnel: (c, w) => [
    turn(cone(0.24, 0.3, c, 0, 0.42, 0, 24), Math.PI),
    cyl(0.03, 0.26, w, 0, 0.14),
  ],
  chain: (c, w) =>
    span(4).map((i) =>
      turn(
        ring(0.1, 0.025, i % 2 ? w : c, -0.27 + i * 0.18, 0.1 + (i % 2) * 0.0),
        i % 2 ? 0 : Math.PI / 2,
      ),
    ),
};

/** @type {Record<string, Build>} */
const creatures = {
  fish: (c, w, d) => [
    squash(ball(0.2, c, 0, 0.22), 1.6, 1, 0.5),
    turn(cone(0.12, 0.18, c, -0.38, 0.22, 0, 4), 0, 0, Math.PI / 2),
    ball(0.03, d, 0.22, 0.26, 0.08),
    box(0.04, 0.2, 0.04, w, 0, 0.08, 0),
  ],
  snowman: (c, w, d) => [
    ball(0.2, w, 0, 0.18),
    ball(0.14, w, 0, 0.48),
    cyl(0.09, 0.14, d, 0, 0.66),
    cyl(0.14, 0.02, d, 0, 0.6),
    turn(cone(0.025, 0.12, c, 0, 0.48, 0.18), Math.PI / 2),
  ],
  boat: (c, w) => [
    cyl(0.32, 0.14, c, 0, 0.07, 0, 0.22, 4),
    cyl(0.015, 0.6, w, 0, 0.42),
    turn(box(0.26, 0.4, 0.01, w, 0.12, 0.45, 0), 0, Math.PI / 2, 0),
  ],
  anchor: (c, w) => [
    cyl(0.03, 0.6, c, 0, 0.36),
    ring(0.06, 0.02, c, 0, 0.72),
    box(0.3, 0.04, 0.04, c, 0, 0.56, 0),
    turn(ring(0.24, 0.03, c, 0, 0.3, 0, Math.PI), 0, 0, Math.PI),
    box(0.04, 0.1, 0.04, w, 0, 0.03, 0),
  ],
  heart: (c) => {
    const pts = span(24).map((i) => {
      const t = (i / 24) * TAU;
      const x = 16 * Math.sin(t) ** 3,
        y =
          13 * Math.cos(t) -
          5 * Math.cos(2 * t) -
          2 * Math.cos(3 * t) -
          Math.cos(4 * t);
      return /** @type {[number, number]} */ ([x * 0.022, y * 0.022 + 0.38]);
    });
    return [slab(pts, 0.1, c)];
  },
  star: (c) => {
    const pts = span(10).map((i) => {
      const a = (i / 10) * TAU,
        r = i % 2 ? 0.14 : 0.34;
      return /** @type {[number, number]} */ ([
        Math.sin(a) * r,
        Math.cos(a) * r + 0.36,
      ]);
    });
    return [slab(pts, 0.1, c)];
  },
  crate: (c, w) => [
    box(0.6, 0.44, 0.5, w, 0, 0.22, 0),
    ...[0.08, 0.22, 0.36].map((y) => box(0.62, 0.05, 0.52, c, 0, y, 0)),
  ],
  net: (c, w) => [
    turn(cyl(0.02, 0.5, w, -0.3, 0.32), 0, 0, -1.1),
    ring(0.18, 0.02, c, 0, 0.42),
    turn(cone(0.17, 0.3, w, 0, 0.42, -0.16), -Math.PI / 2),
  ],
  wheel: (c, w) => [
    ring(0.3, 0.045, c, 0, 0.34),
    ...span(6).map((i) =>
      turn(box(0.02, 0.58, 0.02, w, 0, 0.34, 0), 0, 0, (i * Math.PI) / 6),
    ),
    turn(cyl(0.06, 0.08, c, 0, 0.34), Math.PI / 2),
  ],
  bell: (c, w) => [
    cyl(0.06, 0.34, c, 0, 0.21, 0, 0.24),
    ball(0.05, w, 0, 0.06),
    ring(0.05, 0.015, c, 0, 0.42),
  ],
};

/** every cue object by name */
export const BUILDS = {
  ...kitchen,
  ...tools,
  ...play,
  ...places,
  ...science,
  ...creatures,
};
