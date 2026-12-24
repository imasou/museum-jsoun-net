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
import { dice } from "./decor.js";
import {
  boulder,
  bush,
  firTree,
  flower,
  leafyTree,
  toadstool,
} from "./foliage.js";
import {
  CAMPFIRE,
  GROUND_LAMPS,
  PATHS,
  POSTS,
  POST_LIGHT,
  SQUARE,
  fromPath,
} from "./grounds.js";
import { BANK, MIDDLE, groundHeight, heightOf, inland } from "./island.js";
import { hallX, isCircle, solid, solids } from "./halls.js";
import { flameMat, shine } from "./lamps.js";
import {
  bakedMat,
  box,
  ironMat,
  paint,
  paleStoneMat,
  rockMat,
  stoneMat,
  timberMat,
  woodMat,
} from "./materials.js";
import { bake, merge } from "./merge.js";
import { cone, cyl, mesh, ring, tongue, turn } from "./solids.js";

const roll = dice(41),
  TAU = Math.PI * 2;
const between = (/** @type {number} */ a, /** @type {number} */ b) =>
  a + (b - a) * roll();
const WATER = paint(0x3f7f9c),
  ROOF = paint(0x9a5438, "wood");
const STONES = [0x9c9484, 0x958d7e, 0xa39b8b, 0x8f8778].map(
  (c) => new THREE.Color(c),
);

/** @type {THREE.Mesh[]} */ const things = [];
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
    if (o instanceof THREE.Mesh) things.push(o);
  });
}
/** a round thing to bump into */
function pillar(
  /** @type {number} */ cx,
  /** @type {number} */ cz,
  /** @type {number} */ r,
  /** @type {number} */ y1,
) {
  solids.push({ ...circle(cx, cz, r, y1), y0: 0 });
}
/** a round solid standing on the sea floor @type {(cx: number, cz: number, r: number, y1: number) => import("./halls.js").Solid} */
const circle = (cx, cz, r, y1) => ({
  ...{ x0: cx - r, x1: cx + r, z0: cz - r, z1: cz + r },
  ...{ y0: -9, y1, on: true, cx, cz, r },
});

// ---- ground and paths -------------------------------------------------------------------
/** the island: meadow, bank and beach, fine enough for the lamps' pools of light */
function layLand() {
  const [w, d] = [PLATFORM_WIDTH + 16, PLATFORM_SOUTH - PLATFORM_NORTH + 16];
  const geo = new THREE.PlaneGeometry(w, d, Math.ceil(w), Math.ceil(d));
  geo.rotateX(-Math.PI / 2).translate(0, 0, MIDDLE);
  const p = geo.attributes.position,
    color = new Float32Array(p.count * 3);
  const tones = [0x4a6a34, 0xcbb78e, 0x96845f].map((c) => new THREE.Color(c)),
    [grass, sand, wet] = tones,
    { smoothstep } = THREE.MathUtils;
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const [x, z] = [p.getX(i), p.getZ(i)],
      far = inland(x, z),
      wave = Math.sin(x * 0.4 + z * 0.23) * Math.sin(z * 0.37 - x * 0.19);
    // small dunes on the beach, none where it meets the meadow or the water
    const dune = smoothstep(far, 1, 5) * (1 - smoothstep(far, 9, BANK));
    p.setY(i, heightOf(far) + 0.16 * wave * dune);
    c.copy(wet)
      .lerp(sand, smoothstep(far, 0.4, 3.5))
      .lerp(grass, smoothstep(far + wave * 1.2, BANK - 2.6, BANK));
    c.toArray(color, i * 3);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(color, 3));
  geo.computeVertexNormals();
  return mesh(geo, paint(0xffffff, "earth"));
}

/** @param {Record<string, number[]>} corners @param {number[]} index */
function surface(corners, index) {
  const geo = new THREE.BufferGeometry();
  for (const [name, list] of Object.entries(corners))
    geo.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
  geo.setIndex(index);
  return mesh(geo, paint(0xffffff, "stone"));
}

/** uneven cobbles, each with a rounded top, and the grass showing between them */
function layPaths() {
  /** @type {number[]} */ const position = [],
    /** @type {number[]} */ normal = [],
    /** @type {number[]} */ color = [],
    /** @type {number[]} */ index = [];
  const size = 0.56,
    sides = 9;
  const x1 = Math.max(...PATHS.map((p) => Math.max(p.x0, p.x1) + p.r)),
    x0 = Math.min(...PATHS.map((p) => Math.min(p.x0, p.x1) - p.r));
  /** one stone: rings from its foot to the middle of its top */
  const cobble = (/** @type {number} */ x, /** @type {number} */ z) => {
    const first = position.length / 3,
      start = roll() * TAU,
      tone = STONES[Math.floor(roll() * STONES.length)],
      high = between(0.05, 0.1),
      [long, wide] = [between(0.5, 0.6), between(0.42, 0.5)];
    const lumps = Array.from({ length: sides }, () => between(0.9, 1.06));
    const put = (
      /** @type {number} */ k,
      /** @type {number} */ r,
      /** @type {number} */ y,
      /** @type {number} */ tilt,
      /** @type {number} */ shade,
    ) => {
      const a = (k / sides) * TAU,
        [u, v] = [Math.cos(a) * long, Math.sin(a) * wide];
      const [dx, dz] = [
        u * Math.cos(start) - v * Math.sin(start),
        u * Math.sin(start) + v * Math.cos(start),
      ];
      const s = size * r * lumps[k % sides];
      position.push(x + dx * s, y, z + dz * s);
      const n = Math.hypot(dx * tilt, 1, dz * tilt);
      normal.push((dx * tilt) / n, 1 / n, (dz * tilt) / n);
      color.push(tone.r * shade, tone.g * shade, tone.b * shade);
    };
    for (let k = 0; k < sides; k++) {
      put(k, 1.04, -0.01, 3, 0.4);
      put(k, 0.9, high * 0.75, 1.6, 0.85);
      put(k, 0.62, high, 0.4, 1.06);
    }
    put(0, 0, high * 1.05, 0, 1.06);
    for (let k = 0; k < sides; k++) {
      const [a, b] = [first + k * 3, first + ((k + 1) % sides) * 3];
      index.push(a, a + 1, b, b, a + 1, b + 1);
      index.push(a + 1, a + 2, b + 1, b + 1, a + 2, b + 2);
      index.push(a + 2, first + sides * 3, b + 2);
    }
  };
  for (let j = 0; 10.8 + j * size * 0.87 < 75.6; j++)
    for (let i = 0; x0 + i * size < x1; i++) {
      const x = x0 + (i + (j % 2) / 2 + between(-0.12, 0.12)) * size,
        z = 10.8 + (j * 0.87 + between(-0.12, 0.12)) * size;
      if (z > 12 && fromPath(x, z) < -0.22) cobble(x, z);
    }
  return surface({ position, normal, color }, index);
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
  cone(0.34, 0.28, ironMat, 0, POST_LIGHT + 0.35, 0, 4).rotateY(Math.PI / 4),
  cyl(0.03, 0.12, ironMat, 0, POST_LIGHT + 0.52, 0, 0.05, 8),
  cyl(0.11, 0.1, ironMat, 0, 0.32, 0, 0.17, 12),
  cyl(0.09, 0.06, ironMat, 0, POST_LIGHT - 0.5, 0, 0.09, 12),
];

const well = () => [
  cyl(1.05, 0.9, rockMat, 0, 0.45, 0, 1.14, 32),
  cyl(1.2, 0.14, paleStoneMat, 0, 0.07, 0, 1.22, 32),
  turn(ring(1.08, 0.13, paleStoneMat, 0, 0.92, 0), Math.PI / 2),
  cyl(0.96, 0.02, WATER, 0, 0.91, 0, 0.96, 32),
  ...[-1, 1].map((s) => box(0.16, 2.4, 0.16, timberMat, s * 1.05, 1.5, 0)),
  cyl(0.09, 2.1, woodMat, 0, 2.0, 0, 0.09, 8).rotateZ(Math.PI / 2),
  box(0.03, 0.7, 0.03, timberMat, 0, 1.65, 0),
  cyl(0.18, 0.28, woodMat, 0, 1.25, 0, 0.14, 10),
  ...[-1, 1].map((s) =>
    turn(box(2.9, 0.1, 1.35, ROOF, 0, 2.95, s * 0.52), s * 0.62),
  ),
];

const bench = () => [
  ...[-0.17, 0, 0.17].map((z) => box(1.8, 0.07, 0.14, woodMat, 0, 0.42, z)),
  ...[0.66, 0.86].map((y) =>
    turn(box(1.8, 0.15, 0.06, woodMat, 0, y, -0.1 - y * 0.2), -0.18),
  ),
  ...[-0.75, 0.75].map((x) =>
    turn(box(0.08, 0.6, 0.08, timberMat, x, 0.68, -0.28), -0.18),
  ),
  ...[-0.75, 0.75].map((x) => box(0.1, 0.4, 0.42, timberMat, x, 0.2, 0)),
];

const campfire = () => [
  ...Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * TAU;
    const stone = boulder(0.24, roll);
    stone.position.set(0.66 * Math.cos(a), 0.07, 0.66 * Math.sin(a));
    return turn(stone, 0, i, 0);
  }),
  ...[0, 1, 2, 3].map((i) =>
    turn(cyl(0.07, 0.95, timberMat, 0, 0.14, 0, 0.07, 7), 1.35, i * 0.8, 0),
  ),
  ...[0, 1, 2, 3].map((i) =>
    tongue(
      0.19,
      0.95 - i * 0.15,
      flameMat,
      0.15 * Math.cos(i * 1.7),
      0.12,
      0.15 * Math.sin(i * 1.7),
    ),
  ),
];

/** a clump of flowers taller than the grass */
const flowers = () => {
  const kind = Math.floor(roll() * 4);
  return Array.from({ length: 8 }, (_, i) =>
    flower(
      roll,
      between(-0.6, 0.6),
      between(-0.6, 0.6),
      between(0.6, 0.95),
      i % 3 ? kind : kind + 1,
      between(0.12, 0.17),
    ),
  ).flat();
};

const mushrooms = () =>
  [
    [0, 0, 0.6],
    [0.35, 0.15, 0.42],
    [-0.15, 0.35, 0.34],
  ].flatMap(([x, z, s]) => toadstool(x, z, s, roll));

/** a raised bed under the windows, `long` metres of it */
const bed = (/** @type {number} */ long) => [
  box(long, 0.32, 0.8, timberMat, 0, 0.16, 0),
  box(long - 0.14, 0.04, 0.66, paint(0x4a3526, "earth"), 0, 0.33, 0),
  ...Array.from({ length: Math.round(long * 1.7) }, (_, i) => {
    const x = ((i + 0.5) / Math.round(long * 1.7) - 0.5) * (long - 0.4);
    return i % 2
      ? bush(0.27, roll, x, 0.5, 0, i)
      : [-0.18, 0, 0.18].flatMap((z, k) =>
          flower(
            roll,
            x + between(-0.15, 0.15),
            z,
            between(0.55, 0.8),
            i / 2 + k,
            0.12,
          ),
        );
  }).flat(),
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
  if (fromPath(x, z) < path || inland(x, z) < BANK + r * 0.6) return false;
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
  scatter(78, 3.6, 3.2, (x, z) => {
    place(
      roll() < 0.35 ? firTree(roll) : leafyTree(roll),
      x,
      z,
      roll() * TAU,
      between(0.9, 1.25),
    );
    pillar(x, z, 0.42, 6);
    if (roll() < 0.4) place(mushrooms(), x + 0.9, z + 0.5, roll() * TAU);
  });
  scatter(26, 2, 1.8, (x, z) => {
    const r = between(0.7, 1.7);
    place([boulder(r, roll)], x, z, roll() * TAU);
    pillar(x, z, r * 0.8, r * 0.85);
  });
  scatter(95, 0.8, 0.5, (x, z) => place(flowers(), x, z, roll() * TAU));
}

/** rocks along the shore, and a few standing in the water */
function rocks() {
  for (let i = 0, left = 34; left && i < 4000; i++) {
    const x = between(-1, 1) * (PLATFORM_WIDTH / 2),
      z = between(PLATFORM_NORTH, PLATFORM_SOUTH),
      far = inland(x, z);
    if (far > 6 || far < -9 || Math.abs(x) < 7) continue;
    left--;
    const r = far < 0 ? between(1.2, 3.4) : between(0.5, 1.6),
      y = groundHeight(x, z);
    for (const [dx, k] of [
      [0, 1],
      [r * 1.1, 0.5],
    ]) {
      const stone = boulder(r * k, roll);
      stone.scale.y = between(1, 1.5);
      stone.position.y += y;
      place([stone], x + dx, z + dx * 0.4, roll() * TAU);
      solids.push(circle(x + dx, z + dx * 0.4, r * k * 0.8, y + r * k * 0.95));
    }
  }
}

furnish();
plant();
rocks();
const light = shine([
  ...GROUND_LAMPS,
  ...Array.from({ length: BUILDINGS }, (_, b) => doorLamps(hallX(b))).flat(),
]);
const lawn = merge([layLand()], bakedMat, light, false),
  paths = merge([layPaths()], bakedMat, light);
lawn.castShadow = paths.castShadow = false;
lawn.renderOrder = 2; // after the grass, which hides most of it
scene.add(lawn, paths);
scene.add(...bake(things, light, false));
