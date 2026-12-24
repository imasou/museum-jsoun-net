// @ts-check
// The grounds: cobbled paths, lamp posts, a well, a campfire, trees and flowers.
import * as THREE from "three";
import {
  BUILDINGS,
  HALL_HALF,
  PLATFORM_NORTH,
  PLATFORM_SOUTH,
  PLATFORM_WIDTH,
} from "../core/config.js";
import { scene } from "../core/renderer.js";
import { doorLamps } from "./castle.js";
import { Flat, dice } from "./decor.js";
import {
  CAMPFIRE,
  GROUND_LAMPS,
  PATHS,
  POSTS,
  POST_LIGHT,
  SQUARE,
  fromPath,
} from "./grounds.js";
import { hallX, isCircle, solid, solids } from "./halls.js";
import { flameMat, shine } from "./lamps.js";
import {
  GROUND,
  bakedMat,
  box,
  ironMat,
  paint,
  paleStoneMat,
  stoneMat,
  timberMat,
  woodMat,
} from "./materials.js";
import { merge } from "./merge.js";
import { cone, cyl, mesh, ring, turn } from "./solids.js";

const roll = dice(41),
  TAU = Math.PI * 2;
const between = (/** @type {number} */ a, /** @type {number} */ b) =>
  a + (b - a) * roll();
const LEAVES = [0x6a9a3f, 0x5b8a3a, 0x7fa648, 0x4d7d3c].map(paint),
  FIR = [0x3f6f4a, 0x356042].map(paint),
  PETALS = [0xe86a8a, 0xf6c95a, 0xf4efe2, 0xb58ad8].map(paint),
  CAP = paint(0xc8483a),
  WATER = paint(0x4f9fc0),
  ROOF = paint(0xb5653f);
const STONES = [0xb9ab93, 0xa89a83, 0xc7baa2, 0x9c917f].map(
  (c) => new THREE.Color(c),
);

/** @type {THREE.Mesh[]} */ const things = [];
/** @type {THREE.Mesh[]} */ const flames = [];
/** stand some parts at (x, z), turned `round` */
function place(
  /** @type {THREE.Object3D[]} */ parts,
  /** @type {number} */ x,
  /** @type {number} */ z,
  round = 0,
  size = 1,
) {
  const g = new THREE.Group();
  g.add(...parts);
  g.position.set(x, 0, z);
  g.rotation.y = round;
  g.scale.setScalar(size);
  g.updateMatrixWorld(true);
  g.traverse((o) => {
    if (o instanceof THREE.Mesh)
      (o.material === flameMat ? flames : things).push(o);
  });
}
/** a round thing to bump into */
function pillar(
  /** @type {number} */ cx,
  /** @type {number} */ cz,
  /** @type {number} */ r,
  /** @type {number} */ y1,
) {
  const [x0, x1, z0, z1] = [cx - r, cx + r, cz - r, cz + r];
  solids.push({ x0, x1, z0, z1, y0: 0, y1, on: true, cx, cz, r });
}

// ---- ground and paths -------------------------------------------------------------------
/** the lawn's own ground, fine enough for the lamps' pools of light */
function layLawn() {
  const [w, d] = [PLATFORM_WIDTH, PLATFORM_SOUTH - PLATFORM_NORTH];
  const lawn = mesh(
    new THREE.PlaneGeometry(w, d, Math.ceil(w), Math.ceil(d)),
    paint(GROUND),
    0,
    0,
    (PLATFORM_NORTH + PLATFORM_SOUTH) / 2,
  );
  lawn.rotation.x = -Math.PI / 2;
  return lawn;
}

/** uneven cobbles, a little apart, with the grass showing between them */
function layPaths() {
  const flat = new Flat(),
    size = 0.62;
  const x1 = Math.max(...PATHS.map((p) => Math.max(p.x0, p.x1) + p.r)),
    x0 = Math.min(...PATHS.map((p) => Math.min(p.x0, p.x1) - p.r));
  for (let j = 0; 10.8 + j * size * 0.87 < 67.4; j++)
    for (let i = 0; x0 + i * size < x1; i++) {
      const x = x0 + (i + (j % 2) / 2 + between(-0.1, 0.1)) * size,
        z = 10.8 + (j * 0.87 + between(-0.1, 0.1)) * size;
      if (fromPath(x, z) > -0.28) continue;
      const n = 6,
        start = roll() * TAU;
      const stone = Array.from({ length: n }, (_, k) => {
        const a = start + (k / n) * TAU,
          r = size * between(0.49, 0.56);
        return /** @type {[number, number]} */ ([
          x + r * Math.cos(a),
          z + r * Math.sin(a),
        ]);
      });
      flat.add(stone, 0.03, STONES[Math.floor(roll() * STONES.length)]);
    }
  return flat.mesh();
}

// ---- things ------------------------------------------------------------------------------
const lampPost = () => [
  cyl(0.2, 0.25, stoneMat, 0, 0.12, 0, 0.26, 10),
  cyl(0.06, POST_LIGHT - 0.3, timberMat, 0, POST_LIGHT / 2, 0, 0.09, 8),
  box(0.4, 0.05, 0.4, ironMat, 0, POST_LIGHT - 0.24, 0),
  box(0.28, 0.4, 0.28, flameMat, 0, POST_LIGHT, 0),
  ...[-1, 1].flatMap((s) =>
    [-1, 1].map((t) =>
      box(0.04, 0.44, 0.04, ironMat, s * 0.15, POST_LIGHT, t * 0.15),
    ),
  ),
  cone(0.34, 0.32, ironMat, 0, POST_LIGHT + 0.37, 0, 6),
];

const well = () => [
  cyl(1.1, 0.9, stoneMat, 0, 0.45, 0, 1.2, 16),
  turn(ring(1.08, 0.13, paleStoneMat, 0, 0.92, 0), Math.PI / 2),
  cyl(0.96, 0.02, WATER, 0, 0.91, 0, 0.96, 16),
  ...[-1, 1].map((s) => box(0.16, 2.4, 0.16, timberMat, s * 1.05, 1.5, 0)),
  cyl(0.09, 2.1, woodMat, 0, 2.0, 0, 0.09, 8).rotateZ(Math.PI / 2),
  box(0.03, 0.7, 0.03, timberMat, 0, 1.65, 0),
  cyl(0.18, 0.28, woodMat, 0, 1.25, 0, 0.14, 10),
  ...[-1, 1].map((s) =>
    turn(box(2.9, 0.1, 1.35, ROOF, 0, 2.95, s * 0.52), s * 0.62),
  ),
];

const bench = () => [
  box(1.8, 0.08, 0.45, woodMat, 0, 0.42, 0),
  turn(box(1.8, 0.4, 0.07, woodMat, 0, 0.8, -0.26), -0.15),
  ...[-0.75, 0.75].map((x) => box(0.1, 0.4, 0.42, timberMat, x, 0.2, 0)),
];

const campfire = () => [
  ...Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * TAU;
    const stone = new THREE.IcosahedronGeometry(0.2, 0);
    return mesh(stone, stoneMat, 0.62 * Math.cos(a), 0.1, 0.62 * Math.sin(a));
  }),
  ...[0, 1, 2, 3].map((i) =>
    turn(cyl(0.07, 0.95, timberMat, 0, 0.14, 0, 0.07, 7), 1.35, i * 0.8, 0),
  ),
  ...[0, 1, 2, 3].map((i) =>
    cone(
      0.15,
      0.6 - i * 0.07,
      flameMat,
      0.14 * Math.cos(i * 1.7),
      0.4,
      0.14 * Math.sin(i * 1.7),
      6,
    ),
  ),
];

/** a leafy tree, or a fir */
function tree(/** @type {boolean} */ fir) {
  const tall = between(2.3, 3.2);
  if (fir)
    return [
      cyl(0.2, 2.2, timberMat, 0, 1.1, 0, 0.3, 8),
      ...[0, 1, 2, 3].map((i) =>
        cone(1.8 - i * 0.38, 1.9, FIR[i % 2], 0, 3.0 + i * 1.05, 0, 9),
      ),
    ];
  const blob = (
    /** @type {number} */ r,
    /** @type {number} */ x,
    /** @type {number} */ y,
    /** @type {number} */ z,
  ) =>
    mesh(
      new THREE.IcosahedronGeometry(r, 1),
      LEAVES[Math.floor(roll() * LEAVES.length)],
      x,
      y,
      z,
    );
  return [
    cyl(0.2, tall + 0.8, timberMat, 0, tall / 2 + 0.3, 0, 0.34, 8),
    blob(1.6, 0, tall + 1.5, 0),
    ...[0, 1, 2, 3].map((i) => {
      const a = i * 1.6 + roll();
      const y = tall + 1.1 + roll() * 1.3;
      return blob(
        between(0.85, 1.15),
        1.15 * Math.cos(a),
        y,
        1.15 * Math.sin(a),
      );
    }),
  ];
}

/** a clump of flowers taller than the grass */
const flowers = () =>
  Array.from({ length: 7 }, (_, i) => {
    const [x, z] = [between(-0.6, 0.6), between(-0.6, 0.6)],
      tall = between(0.6, 0.95);
    const petal = PETALS[Math.floor(roll() * PETALS.length)];
    return [
      cyl(0.015, tall, LEAVES[i % 4], x, tall / 2, z, 0.02, 5),
      mesh(new THREE.IcosahedronGeometry(0.11, 0), petal, x, tall, z),
    ];
  }).flat();

const mushrooms = () =>
  [
    [0, 0, 1],
    [0.45, 0.2, 0.7],
    [-0.25, 0.42, 0.55],
  ].flatMap(([x, z, s]) => [
    cyl(0.1 * s, 0.8 * s, PETALS[2], x, 0.4 * s, z, 0.14 * s, 8),
    mesh(
      new THREE.SphereGeometry(0.4 * s, 12, 6, 0, TAU, 0, Math.PI / 2),
      CAP,
      x,
      0.72 * s,
      z,
    ),
  ]);

/** a raised bed under the windows, `long` metres of it */
const bed = (/** @type {number} */ long) => [
  box(long, 0.32, 0.8, timberMat, 0, 0.16, 0),
  box(long - 0.14, 0.04, 0.66, paint(0x4a3526), 0, 0.33, 0),
  ...Array.from({ length: Math.round(long * 3) }, (_, i) => {
    const green = i % 2,
      x = ((i + 0.5) / Math.round(long * 3) - 0.5) * (long - 0.3);
    return mesh(
      new THREE.IcosahedronGeometry(green ? 0.2 : 0.13, 0),
      green ? LEAVES[i % 4] : PETALS[(i >> 1) % 4],
      x,
      green ? 0.42 : 0.52,
      between(-0.2, 0.2),
    );
  }),
];

// ---- where it all goes -----------------------------------------------------------------
/** along the paths, on the square and at the doors */
function furnish() {
  for (const [x, z] of POSTS) {
    place(lampPost(), x, z);
    pillar(x, z, 0.2, POST_LIGHT + 0.4);
  }
  place(well(), SQUARE.x, SQUARE.z);
  pillar(SQUARE.x, SQUARE.z, 1.25, 1.05);
  for (const s of [-1, 1])
    solid(s * 1.05 - 0.1, SQUARE.z - 0.1, s * 1.05 + 0.1, SQUARE.z + 0.1, 1, 3);
  for (const s of [-1, 1]) {
    place(bench(), s * 4.2, SQUARE.z - 1.8, (-s * Math.PI) / 2);
    const [x, z] = [s * 4.3, SQUARE.z - 1.8];
    solid(x - 0.3, z - 0.95, x + 0.3, z + 0.95, 0, 0.5);
  }
  place(campfire(), CAMPFIRE.x, CAMPFIRE.z);
  pillar(CAMPFIRE.x, CAMPFIRE.z, 0.75, 0.6);
  for (const a of [2.4, 3.9, 5.4]) {
    const [x, z] = [
      CAMPFIRE.x + 1.95 * Math.sin(a),
      CAMPFIRE.z + 1.95 * Math.cos(a),
    ];
    const log = cyl(0.24, 1.7, woodMat, 0, 0.24, 0, 0.24, 10);
    place([log.rotateZ(Math.PI / 2)], x, z, a);
    pillar(x, z, 0.45, 0.45);
  }
  for (let b = 0; b < BUILDINGS; b++)
    for (const s of [-1, 1]) {
      const x = hallX(b) + s * 5.9,
        z = HALL_HALF + 1.25;
      place(bed(4.4), x, z);
      solid(x - 2.2, z - 0.4, x + 2.2, z + 0.4, 0, 0.34);
    }
}

/** is there room for something `r` wide at (x, z)? */
function isFree(
  /** @type {number} */ x,
  /** @type {number} */ z,
  /** @type {number} */ r,
  /** @type {number} */ path,
) {
  if (fromPath(x, z) < path) return false;
  return solids.every((s) => {
    if (s.y0 > 6) return true;
    if (isCircle(s)) return Math.hypot(x - s.cx, z - s.cz) > s.r + r;
    const dx = Math.max(s.x0 - x, x - s.x1, 0),
      dz = Math.max(s.z0 - z, z - s.z1, 0);
    return Math.hypot(dx, dz) > r;
  });
}
/** scatter `n` things over the free lawn */
function scatter(
  /** @type {number} */ n,
  /** @type {number} */ r,
  /** @type {number} */ path,
  /** @type {(x: number, z: number) => void} */ put,
) {
  for (let i = 0, left = n; left && i < n * 40; i++) {
    const x = between(-1, 1) * (PLATFORM_WIDTH / 2 - 2.5),
      z = between(PLATFORM_NORTH + 2.5, PLATFORM_SOUTH - 2.5);
    if (!isFree(x, z, r, path)) continue;
    put(x, z);
    left--;
  }
}
function plant() {
  scatter(56, 3.6, 3.2, (x, z) => {
    place(tree(roll() < 0.35), x, z, roll() * TAU, between(0.9, 1.25));
    pillar(x, z, 0.42, 6);
    if (roll() < 0.4) place(mushrooms(), x + 0.9, z + 0.5, roll() * TAU);
  });
  scatter(70, 0.8, 0.5, (x, z) => place(flowers(), x, z, roll() * TAU));
}

furnish();
plant();
const light = shine([
  ...GROUND_LAMPS,
  ...Array.from({ length: BUILDINGS }, (_, b) => doorLamps(hallX(b))).flat(),
]);
const lawn = merge([layLawn()], bakedMat, light),
  paths = merge([layPaths()], bakedMat, light);
lawn.castShadow = paths.castShadow = false;
lawn.renderOrder = 2; // after the grass, which hides most of it
scene.add(lawn, paths);
scene.add(merge(things, bakedMat, light), merge(flames, flameMat));
