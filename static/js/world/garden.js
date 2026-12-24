// @ts-check
// The grounds: cobbled paths, lamp posts, a well, a campfire, trees and flowers.
import * as THREE from "three";
import {
  HALL_HALF,
  PLATFORM_NORTH,
  PLATFORM_SOUTH,
  PLATFORM_WIDTH,
} from "../core/config.js";
import { scene } from "../core/renderer.js";
import { SITES } from "./sites.js";
import { allDoorLamps } from "./castle.js";
import { dice } from "./decor.js";
import {
  boulder,
  bush,
  dune,
  fern,
  firTree,
  flower,
  leafyTree,
  log,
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
import {
  LAND,
  fromTrail,
  groundHeight,
  inland,
  noise,
  sandAt,
  uphill,
} from "./island.js";
import { layLand } from "./terrain.js";
import { isCircle, solid, solids } from "./halls.js";
import { DARK, shine } from "./lamps.js";
import { later } from "../core/later.js";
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
import { blaze, smoke } from "./fire.js";
import {
  arch,
  column,
  finial,
  knob,
  lampPost,
  lathe,
  rod,
  rosette,
  round,
  scroll,
  set,
} from "./ornament.js";
import { tiledRoof } from "./roof.js";
import { bake, merge } from "./merge.js";
import { cyl, mesh, ring, turn } from "./solids.js";

const roll = dice(41),
  TAU = Math.PI * 2;
const between = (/** @type {number} */ a, /** @type {number} */ b) =>
  a + (b - a) * roll();
const WATER = paint(0x3f7f9c),
  ROOF = paint(0x9a5438, "wood"),
  ROPE = paint(0xb59a6a);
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
  g.position.set(x, groundHeight(x, z), z);
  g.rotation.y = round;
  g.scale.setScalar(size);
  g.updateMatrixWorld(true);
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) things.push(o);
  });
}
/** a round thing to bump into, `y1` high */
function pillar(
  /** @type {number} */ cx,
  /** @type {number} */ cz,
  /** @type {number} */ r,
  /** @type {number} */ y1,
) {
  solids.push(circle(cx, cz, r, groundHeight(cx, cz) + y1));
}
/** a round solid standing on the sea floor @type {(cx: number, cz: number, r: number, y1: number) => import("./halls.js").Solid} */
const circle = (cx, cz, r, y1) => ({
  ...{ x0: cx - r, x1: cx + r, z0: cz - r, z1: cz + r },
  ...{ y0: -30, y1, on: true, cx, cz, r },
});

// ---- ground and paths -------------------------------------------------------------------
/** @param {Record<string, number[]>} corners @param {number[]} index */
function surface(corners, index) {
  const geo = new THREE.BufferGeometry();
  for (const [name, list] of Object.entries(corners))
    geo.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
  geo.setIndex(index);
  return mesh(geo, paint(0xffffff, "stone"));
}

const size = 0.56, // of a cobble
  sides = 9;
/** is this on a building's doorstep? */
const onStep = (/** @type {number} */ x, /** @type {number} */ z) =>
  SITES.some((s) => Math.abs(x - s.x) < 2.6 && Math.abs(z - s.z) < 12);
/** uneven cobbles, each with a rounded top, and the grass showing between them */
function layPaths() {
  /** @type {number[]} */ const position = [],
    /** @type {number[]} */ normal = [],
    /** @type {number[]} */ color = [],
    /** @type {number[]} */ index = [];
  const x1 = Math.max(...PATHS.map((p) => Math.max(p.x0, p.x1) + p.r)),
    x0 = Math.min(...PATHS.map((p) => Math.min(p.x0, p.x1) - p.r));
  const north = Math.min(...PATHS.map((p) => Math.min(p.z0, p.z1)));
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
      position.push(
        x + dx * s,
        y + groundHeight(x + dx * s, z + dz * s),
        z + dz * s,
      );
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
  for (let j = 0; north + j * size * 0.87 < 75.6; j++)
    for (let i = 0; x0 + i * size < x1; i++) {
      const x = x0 + (i + (j % 2) / 2 + between(-0.12, 0.12)) * size,
        z = north + (j * 0.87 + between(-0.12, 0.12)) * size;
      if (!onStep(x, z) && fromPath(x, z) < -0.22) cobble(x, z);
    }
  return surface({ position, normal, color }, index);
}

// ---- things ------------------------------------------------------------------------------
/** the windlass, its rope and the bucket */
const windlass = () => [
  cyl(0.1, 1.9, woodMat, 0, 1.95, 0, 0.1, 10).rotateZ(Math.PI / 2),
  ...Array.from({ length: 9 }, (_, i) =>
    turn(ring(0.115, 0.018, ROPE, -0.16 + i * 0.04, 1.95, 0), 0, TAU / 4),
  ),
  cyl(0.018, 0.5, ROPE, 0, 1.68, 0.11, 0.018, 6),
  cyl(0.17, 0.27, woodMat, 0, 1.24, 0.11, 0.13, 12),
  ...[1.17, 1.32].map((y) => cyl(0.172, 0.025, ironMat, 0, y, 0.11, 0.165, 12)),
  ring(0.16, 0.012, ironMat, 0, 1.37, 0.11, Math.PI),
  ...[-1, 1].map((s) => box(0.1, 0.14, 0.14, ironMat, s * 0.94, 1.95, 0)),
  rod(
    [
      [0.95, 1.95, 0],
      [1.08, 1.95, 0],
      [1.1, 1.72, 0.08],
      [1.24, 1.7, 0.08],
    ],
    0.02,
    ironMat,
  ),
];
/** a small arcade round the basin, a flower in every arch */
const arcade = () => [
  ...round(12, () => [
    ...column(0.05, 0.56, paleStoneMat, 0, 0.28, 1.1),
    ...set(
      [
        ...arch({ wide: 0.44, rise: 0.17, thick: 0.05, deep: 0.08, n: 5 }),
        ...rosette(0.1, paleStoneMat, 0, -0.14, -0.03),
      ],
      1.1 * Math.sin(TAU / 24),
      0.76 - 0.14,
      1.1 * Math.cos(TAU / 24),
      TAU / 24,
    ),
  ]),
];
/** a carved basin under a tiled roof on four columns, with a windlass */
const well = () => {
  const roof = { x: 0, y: 2.72, z: 0, r: 1.95, h: 1.7 };
  return [
    cyl(1.62, 0.14, paleStoneMat, 0, 0.07, 0, 1.68, 8),
    cyl(1.4, 0.14, paleStoneMat, 0, 0.2, 0, 1.45, 8),
    cyl(1.02, 0.72, rockMat, 0, 0.6, 0, 1.06, 32),
    // the rim, moulded inside and out
    lathe(
      [
        [1.05, 0.86],
        [1.2, 0.93],
        [1.24, 1.0],
        [1.18, 1.07],
        [0.98, 1.08],
        [0.92, 1.0],
        [0.92, 0.7],
      ],
      paleStoneMat,
      0,
      0,
      0,
      32,
    ),
    cyl(0.93, 0.02, WATER, 0, 0.86, 0, 0.93, 32),
    ...arcade(),
    ...round(
      4,
      () =>
        column(0.1, 2.5, paleStoneMat, 0, 0.24, 1.36, {
          twist: 1.5,
          cuts: 4,
          deep: 0.3,
        }),
      TAU / 8,
    ),
    // the beams, scrolls in their corners, and the roof
    ...round(
      4,
      () => [
        box(2.3, 0.18, 0.2, timberMat, 0, 2.74, 0.96),
        ...[0, Math.PI].flatMap((a) =>
          set(scroll(0.4, 1), a ? 0.8 : -0.8, 2.28, 0.96, a),
        ),
      ],
      0,
    ),
    ...tiledRoof({ ...roof, rows: 7, sides: 8, turned: TAU / 16 }, ROOF, roll),
    finial(0.5, ironMat, 0, 4.35, 0),
    ...windlass(),
  ];
};

/** oak slats between cast iron ends full of scrolls */
const bench = () => {
  const end = (/** @type {number} */ x) => [
    // back leg and back in one sweep, front leg, arm
    rod(
      [
        [x, 0, -0.34],
        [x, 0.22, -0.2],
        [x, 0.46, -0.2],
        [x, 0.98, -0.42],
      ],
      0.028,
      ironMat,
    ),
    rod(
      [
        [x, 0, 0.3],
        [x, 0.14, 0.2],
        [x, 0.3, 0.24],
        [x, 0.4, 0.2],
      ],
      0.028,
      ironMat,
    ),
    rod(
      [
        [x, 0.72, -0.31],
        [x, 0.76, -0.05],
        [x, 0.7, 0.24],
        [x, 0.58, 0.25],
        [x, 0.59, 0.15],
      ],
      0.024,
      ironMat,
    ),
    rod(
      [
        [x, 0.4, -0.2],
        [x, 0.4, 0],
        [x, 0.4, 0.22],
      ],
      0.024,
      ironMat,
      4,
    ),
    ...set(scroll(0.32, 1), x, 0.43, 0.2, TAU / 4),
    ...set(scroll(0.32, -1), x, 0.37, -0.18, -TAU / 4),
    ...knob(0.035, ironMat, x, 0.97, -0.42),
  ];
  return [
    ...[-0.17, -0.06, 0.05, 0.16].map((z) =>
      box(1.8, 0.05, 0.09, woodMat, 0, 0.44, z),
    ),
    ...[0.58, 0.7, 0.82].map((y) =>
      turn(box(1.8, 0.09, 0.04, woodMat, 0, y, -0.02 - y * 0.42), -0.38),
    ),
    ...[-0.86, 0.86].flatMap(end),
  ];
};

const campfire = () => [
  ...Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * TAU;
    const stone = boulder(0.24, roll);
    stone.position.set(0.66 * Math.cos(a), 0.07, 0.66 * Math.sin(a));
    return turn(stone, 0, i, 0);
  }),
  ...[0, 1, 2, 3].flatMap((i) =>
    set(log(0.075, 0.9), 0, 0.09 + i * 0.05, 0, i * 0.8),
  ),
  ...blaze(0.5, 1.35, 0, 0.1, 0),
  ...smoke(0.32, 6, 0, 0.9, 0, 14),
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
    place(lampPost(POST_LIGHT, stoneMat), x, z);
    pillar(x, z, 0.2, POST_LIGHT + 0.4);
  }
  place(well(), SQUARE.x, SQUARE.z);
  pillar(SQUARE.x, SQUARE.z, 1.5, 1.05);
  pillar(SQUARE.x, SQUARE.z, 1.62, 0.14);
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
    place(set(log(0.24, 1.7), 0, 0.24, 0), x, z, a);
    pillar(x, z, 0.45, 0.45);
  }
  for (const site of SITES)
    for (const s of [-1, 1]) {
      const x = site.x + s * 5.9,
        y = site.y,
        z = site.z + HALL_HALF + 1.25;
      place(bed(4.4), x, z);
      solid(x - 2.2, z - 0.4, x + 2.2, z + 0.4, y, y + 0.34);
    }
}

/** @type {import("./halls.js").Solid[]} */ const low = [];
let seen = 0; // how many solids have been looked at
/** is there room for something `r` wide at (x, z)? */
function isFree(
  /** @type {number} */ x,
  /** @type {number} */ z,
  /** @type {number} */ r,
  /** @type {number} */ path,
) {
  if (fromPath(x, z) < path) return false;
  for (; seen < solids.length; seen++)
    if (solids[seen].y0 < 16) low.push(solids[seen]); // the upper floors are in nobody's way
  return low.every((s) => {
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
  scatter(34, 0.9, 0.7, (x, z) =>
    place(
      roll() < 0.5 ? [fern(roll, 0.9)] : bush(0.6, roll, 0, 0.4, 0, 1),
      x,
      z,
    ),
  );
  scatter(70, 0.8, 0.5, (x, z) => place(flowers(), x, z, roll() * TAU));
}

/** a place on the wild part of the island, or nothing if it will not do
 * @param {(x: number, z: number) => boolean} good @returns {[number, number] | null} */
function wildPlace(good) {
  for (let i = 0; i < 300; i++) {
    const x = LAND.x0 + roll() * LAND.nx,
      z = LAND.z0 + roll() * LAND.nz;
    const level =
      Math.abs(x) < PLATFORM_WIDTH / 2 + 4 &&
      z > PLATFORM_NORTH - 4 &&
      z < PLATFORM_SOUTH + 2;
    if (!level && fromTrail(x, z) > 2.5 && good(x, z)) return [x, z];
  }
  return null;
}
const steepAt = (/** @type {number} */ x, /** @type {number} */ z) =>
  Math.hypot(...uphill(x, z));
/** where the wild trees stand, and how wide @type {number[][]} */
const trees = [];
/** a few trees of each kind, used many times over, turned and sized differently */
const kinds = [leafyTree, firTree].map((grow) =>
  Array.from({ length: 6 }, () => grow(roll)),
);
const under = [
  ...Array.from({ length: 5 }, () => fern(roll)),
  ...Array.from({ length: 5 }, (_, i) => bush(0.5, roll, 0, 0.32, 0, i)[0]),
];
const tufts = Array.from({ length: 4 }, () => dune(roll)[0]);
/** one of these again */
const copy = (/** @type {THREE.Mesh[]} */ list) =>
  list[Math.floor(roll() * list.length)].clone();
/** woods on the hills, in thickets with clearings between them */
function woods() {
  for (let i = 0; i < 150; i++) {
    const at = wildPlace(
      (x, z) =>
        inland(x, z) > 13 &&
        steepAt(x, z) < 0.6 &&
        sandAt(x, z) < 0.05 &&
        noise(x * 0.035, z * 0.035) > 0.42 &&
        isFree(x, z, 2.6, 0),
    );
    if (!at) continue;
    const [x, z] = at,
      firs = noise(x * 0.02 + 30, z * 0.02) > 0.5 ? 0.85 : 0.25;
    // ferns and bushes in its shade
    for (let k = 0; k < 3; k++) {
      const a = roll() * TAU,
        far = between(1, 2.6),
        [u, w] = [x + far * Math.cos(a), z + far * Math.sin(a)];
      place([copy(under)], u, w, a, between(0.8, 1.5));
    }
    const some = kinds[roll() < firs ? 1 : 0],
      tree = some[Math.floor(roll() * some.length)].map((o) => o.clone());
    place(tree, x, z, roll() * TAU, between(0.9, 1.5));
    trees.push([x, z, 3.4]);
    pillar(x, z, 0.45, 6);
  }
  for (let i = 0; i < 60; i++) {
    const at = wildPlace(
      (x, z) => inland(x, z) > 11 && steepAt(x, z) < 0.8 && sandAt(x, z) < 0.3,
    );
    if (at) stone(...at, between(0.6, 2.6));
  }
}
/** grass where the beach meets the land */
function dunes() {
  for (let i = 0; i < 110; i++) {
    const at = wildPlace((x, z) => {
      const sand = sandAt(x, z);
      return sand > 0.15 && sand < 0.9 && inland(x, z) > 9;
    });
    if (at) place([copy(tufts)], ...at, roll() * TAU, between(0.8, 1.4));
  }
}
/** loose stones where a cliff comes down to the beach */
function scree() {
  for (let i = 0; i < 90; i++) {
    const at = wildPlace(
      (x, z) =>
        sandAt(x, z) > 0.3 &&
        steepAt(x, z) < 0.8 &&
        [0, 1, 2, 3].some(
          (k) =>
            steepAt(x + 2 * Math.cos(k * 1.57), z + 2 * Math.sin(k * 1.57)) > 1,
        ),
    );
    if (at) stone(...at, between(0.35, 1.3));
  }
}
/** a boulder resting on the ground, `tall` times its usual height */
function stone(
  /** @type {number} */ x,
  /** @type {number} */ z,
  /** @type {number} */ r,
  tall = 1,
) {
  const rock = boulder(r, roll);
  rock.scale.y = tall;
  place([rock], x, z, roll() * TAU);
  pillar(x, z, r * 0.8, r * 0.9 * tall);
}
/** fallen rocks at the foot of the cliffs, stacks in the water, stones on the beach */
function rocks() {
  for (let i = 0; i < 90; i++) {
    const at = wildPlace((x, z) => Math.abs(inland(x, z) + 1) < 4);
    if (!at) continue;
    const beach = at[1] > 90 && Math.abs(at[0]) < 45;
    if (!beach || i % 3 === 0)
      stone(
        ...at,
        beach ? between(0.4, 1.4) : between(1.2, 3.6),
        between(1, 1.5),
      );
  }
  for (let i = 0; i < 9; i++) {
    const at = wildPlace(
      (x, z) => Math.abs(inland(x, z) + 14) < 5 && (z < 60 || Math.abs(x) > 60),
    );
    if (at) stone(...at, between(4, 6.5), between(2.2, 3.6));
  }
}

furnish();
plant();
const home = things.splice(0); // around the palace
woods();
dunes();
scree();
rocks();
const light = shine([...GROUND_LAMPS, ...allDoorLamps()]);
const lawn = merge(layLand(trees), bakedMat, light, null),
  paths = merge([layPaths()], bakedMat, light);
paths.castShadow = false;
lawn.renderOrder = 2; // after the grass, which hides most of it
scene.add(lawn, paths);
scene.add(...bake(home, light, false));
// the rest by direction, so what is behind you is not drawn
const slices = Array.from(
  { length: 10 },
  () => /** @type {THREE.Mesh[]} */ ([]),
);
for (const o of things) {
  const { x, z } = (o.parent ?? o).position;
  slices[Math.floor((Math.atan2(z - 20, x) / TAU + 0.5) * 9.99)].push(o);
}
const north = 5; // the way you look when you arrive: these come first
slices
  .map((slice, i) => ({ slice, turn: Math.abs(((i - 2.5 + 15) % 10) - north) }))
  .sort((a, b) => a.turn - b.turn)
  .forEach(({ slice }) => later(() => scene.add(...bake(slice, DARK, false))));
