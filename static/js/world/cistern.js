// @ts-check
// The room of properties and statics: an old cistern. You come in below its stone
// deck and go up two steps to a pool. The notes stand along the way round it: on
// the pantry shelf, the stove, the channel that feeds the pool, the steps down
// into it, the sluice gate and the jetty. The pool is as deep as the deck is high,
// so the notes on pressure really do go down into the water.
import * as THREE from "three";
import { HALL_HALF, HALL_HEIGHT, WALL_THICKNESS } from "../core/config.js";
import { blaze } from "./fire.js";
import { U_CLOUD } from "./clouds.js";
import { DARK, flameMat } from "./lamps.js";
import { merge } from "./merge.js";
import * as furniture from "./furniture.js";
import {
  bakedMat,
  box,
  floorMat,
  ironMat,
  paint,
  paleStoneMat,
  stoneMat,
  timberMat,
  woodMat,
} from "./materials.js";
import { arch, brassMat, column } from "./ornament.js";
import { lociCount } from "./plans.js";
import { indoorWater, ripplesOver } from "./pool.js";
import { cyl, ring, span, turn } from "./solids.js";
import { Tiles, boards, shades } from "./tiles.js";

const { PI } = Math,
  WALL = HALL_HALF - WALL_THICKNESS / 2, // the inner faces of the walls
  DECK = 0.9, // metres above the doorstep
  WATER = 0.72;
const POOL = { x0: -4.5, x1: 4.5, z0: -5.2, z1: 4.6 },
  DOOR = 1.8; // half as wide as the way in
/** the deck round the pool, the steps up from the door, those down into the water
 * and the jetty: [x0, z0, x1, z1, height] */
const LEVELS = /** @type {const} */ ([
  [-WALL, -WALL, POOL.x0, WALL, DECK],
  [POOL.x1, -WALL, WALL, WALL, DECK],
  [POOL.x0, -WALL, POOL.x1, POOL.z0, DECK],
  [POOL.x0, POOL.z1, -DOOR, WALL, DECK],
  [DOOR, POOL.z1, POOL.x1, WALL, DECK],
  [-DOOR, POOL.z1, DOOR, 6.6, DECK],
  [-DOOR, 6.6, DOOR, 7.05, 0.6],
  [-DOOR, 7.05, DOOR, 7.5, 0.3],
  [1.9, POOL.z0, POOL.x1, -4.1, 0.6],
  [1.9, -4.1, POOL.x1, -3, 0.3],
]);
const JETTY = { x0: -0.6, x1: POOL.x1, z0: 1.75, z1: 3.35 };
/** where the lamps hang: over each station, clear of the way between them
 * @type {[number, number][]} */
export const LIGHTS = [
  [-5.7, 6.6],
  [-6.6, 0],
  [-3.4, -7.1],
  [3.2, -6.6],
  [6.7, 0],
  [5.7, 6.6],
];

const brick = paint(0xb0694c, "stone"),
  copper = paint(0xb9764a),
  moss = paint(0x6f8a55, "stone"),
  clay = paint(0xc98a5e, "stone"),
  cream = paint(0xf3e6c8);

// ---- the stands of the notes --------------------------------------------------------
/** where a note stands: its place, which place it faces, how high you stand there,
 * how high its top is above that, and what it is made of, facing +z
 * @typedef {{ x: number, z: number, to: [number, number], up: number, high: number,
 *   parts: () => THREE.Object3D[] }} Stand */
const JARS = [clay, cream, copper, moss];
const shelf = (/** @type {number} */ k) => () => [
  box(1.42, 0.08, 0.9, woodMat, 0, 0.91, 0),
  box(1.42, 0.06, 0.8, woodMat, 0, 0.36, -0.03),
  box(0.09, 0.88, 0.8, timberMat, -0.66, 0.44, -0.02),
  box(1.42, 0.12, 0.05, timberMat, 0, 0.82, 0.41),
  ...span(4).flatMap((i) => {
    const [r, h] = [
        0.12 + ((i * 7 + k) % 3) * 0.02,
        0.24 + ((i + k) % 3) * 0.05,
      ],
      x = -0.42 + i * 0.32;
    return [
      cyl(r, h, JARS[(i + k) % 4], x, 0.39 + h / 2, 0.08, r * 0.8, 12),
      cyl(r * 0.7, 0.05, timberMat, x, 0.41 + h, 0.08, r * 0.7, 10),
    ];
  }),
];
const range = (/** @type {number} */ k) => () => [
  box(1.36, 0.82, 0.95, k === 2 ? stoneMat : brick, 0, 0.41, -0.05),
  box(1.4, 0.1, 1.04, ironMat, 0, 0.87, -0.03),
  // an oven door, or the fire
  ...(k === 2
    ? [
        box(0.8, 0.5, 0.05, flameMat, 0, 0.42, 0.42),
        ...span(5).map((i) =>
          box(0.035, 0.5, 0.05, ironMat, (i - 2) * 0.17, 0.42, 0.47),
        ),
      ]
    : [
        box(0.8, 0.5, 0.06, ironMat, 0, 0.42, 0.43),
        cyl(0.02, 0.5, brassMat, 0, 0.6, 0.5, 0.02, 8).rotateZ(PI / 2),
      ]),
];
const rim = () => [
  box(1.38, 0.76, 0.78, stoneMat, 0, 0.38, 0),
  box(1.42, 0.12, 0.92, paleStoneMat, 0, 0.8, 0),
];
const pillar = () => [
  cyl(0.36, 0.7, paleStoneMat, 0, 0.35, 0, 0.4, 16),
  cyl(0.44, 0.1, stoneMat, 0, 0.66, 0, 0.38, 16),
  box(0.98, 0.12, 0.98, paleStoneMat, 0, 0.76, 0),
];
const sill = () => [
  box(1.42, 0.1, 0.95, woodMat, 0, 0.85, 0),
  box(1.3, 0.8, 0.7, timberMat, 0, 0.4, -0.08),
  ...[-0.52, 0.52].map((x) => box(0.09, 0.82, 0.05, ironMat, x, 0.4, 0.29)),
];
const mooring = () => [
  ...[
    [-0.24, -0.24],
    [0.24, -0.24],
    [-0.24, 0.24],
    [0.24, 0.24],
  ].map(([x, z]) => cyl(0.16, 1.6, timberMat, x, -0.1, z, 0.18, 10)),
  turn(ring(0.4, 0.045, cream, 0, 0.42, 0), PI / 2),
  turn(ring(0.4, 0.045, cream, 0, 0.32, 0), PI / 2),
  box(0.96, 0.1, 0.96, woodMat, 0, 0.75, 0),
];
/** a row of stands
 * @param {number} n @param {(k: number) => [number, number]} at @param {[number, number]} way they face
 * @param {number} high @param {(k: number) => () => THREE.Object3D[]} parts @returns {Stand[]} */
const row = (
  n,
  at,
  way,
  high,
  parts,
  up = /** @type {(k: number) => number} */ (() => DECK),
) =>
  span(n).map((k) => {
    const [x, z] = at(k);
    return {
      ...{ x, z, to: [x + way[0], z + way[1]], up: up(k), high },
      parts: parts(k),
    };
  });
/** the stands in the order of plans.js, then the spare ones @type {Stand[]} */
export const STANDS = [
  ...row(4, (k) => [-3.3 - k * 1.42, 9.2], [0, -1], 0.95, shelf),
  ...row(5, (k) => [-9.12, 2.8 - k * 1.4], [1, 0], 0.92, range),
  ...row(
    6,
    (k) => [-7.1 + k * 1.42, -8.6],
    [0, 1],
    0.86,
    () => rim,
  ),
  ...row(
    4,
    (k) => [4, -5.8 + k * 1.15],
    [-1, 0],
    0.82,
    () => pillar,
    (k) => DECK - k * 0.3,
  ),
  ...row(
    4,
    (k) => [9.1, -2.13 + k * 1.42],
    [-1, 0],
    0.9,
    () => sill,
  ),
  ...row(
    2,
    (k) => [3 - k * 1.5, 1.15],
    [0, 1],
    0.8,
    () => mooring,
  ),
  ...row(
    1,
    () => [-1.2, 2.55],
    [1, 0],
    0.8,
    () => mooring,
  ),
  ...row(4, (k) => [3.3 + k * 1.42, 9.2], [0, -1], 0.95, shelf),
];

// ---- the stone ----------------------------------------------------------------------
const FLAGS = shades(new THREE.Color(0xe6d6b8), [1, 0.95, 1.04, 0.98]),
  TILES = (/** @type {number} */ hue) =>
    shades(
      new THREE.Color().setHSL(hue, 0.34, 0.5, THREE.SRGBColorSpace),
      [1, 0.9, 1.1, 0.96],
    );
/** the deck, its steps and the floor of the pool. What you stand on is there from
 * the start; the rest comes later.
 * @param {number} base @param {number} hue
 * @param {(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number) => void} solid */
export function buildCistern(base, hue, solid) {
  const flags = new Tiles(),
    tiles = new Tiles(),
    parts = [];
  for (const [x0, z0, x1, z1, high] of LEVELS) {
    const [w, d] = [x1 - x0, z1 - z0];
    parts.push(
      box(
        w,
        high,
        d,
        stoneMat,
        (x0 + x1) / 2,
        base + high / 2 - 0.02,
        (z0 + z1) / 2,
      ),
    );
    boards(flags, { x0, z0, x1, z1 }, base + high - 0.02, FLAGS, 1, 0.9, 1.15);
    solid(x0, z0, x1, z1, base, base + high);
  }
  const { x0, x1, z0, z1 } = POOL;
  boards(tiles, { x0, z0, x1, z1 }, base + 0.015, TILES(hue), 1, 0.5, 0.5);
  boards(
    flags,
    { x0: -DOOR, z0: 7.5, x1: DOOR, z1: WALL },
    ...[base + 0.015, FLAGS, 1, 0.9, 1.15],
  );
  // a lip of pale stone round the water, open at the steps and the jetty
  for (const [a, b, c, d] of [
    [x0 - 0.3, z0 - 0.3, 1.9, z0],
    [x0 - 0.3, z1, x1 + 0.3, z1 + 0.3],
    [x0 - 0.3, z0, x0, z1],
    [x1, z0, x1 + 0.3, JETTY.z0],
    [x1, JETTY.z1, x1 + 0.3, z1],
  ])
    parts.push(
      box(
        c - a,
        0.1,
        d - b,
        paleStoneMat,
        (a + c) / 2,
        base + DECK + 0.01,
        (b + d) / 2,
      ),
    );
  const j = JETTY;
  solid(j.x0, j.z0, j.x1, j.z1, base, base + DECK);
  const stone = paint(0xffffff, "stone");
  return [...parts, flags.mesh(stone, 2), tiles.mesh(paint(0xffffff), 2)];
}

/** the water wheel outside the big window, turning slowly. Gives the wheel, and
 * what holds it.
 * @param {(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number) => void} solid */
export function waterWheel(solid) {
  const [r, wide, y, z] = [2.45, 0.85, 2.95, -HALL_HALF - 1.55],
    /** @type {THREE.Mesh[]} */ parts = [];
  for (const s of [-1, 1]) {
    for (const [at, thick] of [
      [r - 0.1, 0.1],
      [r - 0.62, 0.06],
    ])
      parts.push(ring(at, thick, woodMat, 0, 0, (s * wide) / 2));
    for (let i = 0; i < 4; i++)
      parts.push(
        turn(
          box(0.14, 2 * r - 0.2, 0.1, timberMat, 0, 0, (s * wide) / 2),
          ...[0, 0, (i * PI) / 4],
        ),
      );
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * 2 * PI,
      paddle = box(0.07, 0.72, wide, woodMat);
    paddle.position.set(Math.sin(a) * (r - 0.36), Math.cos(a) * (r - 0.36), 0);
    paddle.rotation.z = -a + 0.35;
    parts.push(paddle);
  }
  parts.push(cyl(0.2, wide + 0.3, ironMat, 0, 0, 0, 0.2, 12).rotateX(PI / 2));
  const wheel = merge(parts, bakedMat, DARK, false);
  wheel.position.set(0, y, z);
  wheel.userData.moves = true;
  wheel.onBeforeRender = () => {
    wheel.rotation.z = -0.32 * U_CLOUD.cloudTime.value;
    wheel.updateMatrixWorld();
  };
  solid(-r, z - 0.6, r, z + 0.6, 0, y + r);
  const hold = [-1, 1].flatMap((s) => [
    turn(
      box(0.24, 3.2, 0.2, timberMat, s * 0.62, 1.45, z - 0.75),
      0,
      0,
      s * 0.4,
    ),
    box(0.3, 0.3, 1.9, timberMat, 0, y, z),
  ]);
  return { wheel, hold };
}

// ---- and what stands on it ----------------------------------------------------------
/** @typedef {import("./decor.js").Room} Room */
/** four columns with arches from one to the next round the pool, and the ceiling */
function vault(/** @type {Room} */ room) {
  const [x, near, far] = [4.95, 5.05, -5.65],
    tall = 2.7;
  for (const cx of [-x, x])
    for (const cz of [near, far]) {
      room.place(column(0.2, tall, paleStoneMat, 0, 0, 0), cx, DECK, cz);
      room.stop(cx, cz, 0.5, 0.5, DECK + tall);
    }
  const over = (/** @type {number} */ wide) =>
    arch({ wide: wide - 0.5, rise: 0.95, thick: 0.26, n: 21 });
  const [mid, long] = [(near + far) / 2, near - far];
  for (const cz of [near, far]) room.place(over(2 * x), 0, DECK + tall, cz);
  for (const cx of [-x, x])
    room.place(over(long), cx, DECK + tall, mid, PI / 2);
  for (const z of [-7.6, -2.6, 2.6, 7.6])
    room.place([box(2 * WALL, 0.3, 0.3, timberMat)], 0, 4.86, z);
  const planks = new Tiles(),
    all = { x0: -WALL, z0: -WALL, x1: WALL, z1: WALL };
  const pale = shades(new THREE.Color(0xeadfc8), [1, 0.97, 1.02]);
  boards(planks, all, HALL_HEIGHT - 0.005, pale, -1, 0.5, 2.1);
  room.place([planks.mesh(paint(0xffffff, "wood"), 2)]);
}
/** the hood over the stove, its pots and the wood beside it */
function kitchen(/** @type {Room} */ room) {
  const hood = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 1, 1.15, 4, 1).rotateY(PI / 4),
    copper,
  );
  hood.scale.set(1.9, 1, 0.72);
  hood.position.y = 2.95;
  room.place(
    [
      hood,
      box(2.76, 0.12, 1.1, brassMat, 0, 2.36, 0),
      box(0.95, HALL_HEIGHT - DECK - 3.4, 0.5, brick, 0, 3.85, -0.1),
      ...span(7).map((i) =>
        turn(
          cyl(
            0.13 + (i % 3) * 0.03,
            0.05,
            i % 2 ? copper : ironMat,
            (i - 3) * 0.36,
            1.98,
            0.4,
          ),
          PI / 2,
        ),
      ),
      ...span(7).map((i) =>
        cyl(0.012, 0.24, ironMat, (i - 3) * 0.36, 2.2, 0.4, 0.012, 6),
      ),
    ],
    ...[-WALL + 0.5, DECK, 0],
    PI / 2,
  );
  room.place(blaze(0.24, 0.34, 0, 0, 0, 0.2), -8.6, DECK + 0.2, 0, PI / 2);
  room.place(furniture.barrels(), -WALL + 0.6, DECK, 5.2, PI / 2);
  room.stop(-WALL + 0.5, 5.2, 1, 1.7, DECK + 0.85);
  room.place(furniture.plant(2), -WALL + 0.7, DECK, -5.4);
  room.stop(-WALL + 0.7, -5.4, 0.8, 0.8, DECK + 0.9);
}
/** jars on the wall over the pantry shelf, and the bench across from it */
function pantry(
  /** @type {Room} */ room,
  /** @type {import("./furniture.js").Paints} */ p,
) {
  for (const y of [1.95, 2.55])
    room.place(
      [
        box(5.4, 0.07, 0.34, woodMat, 0, 0, 0),
        ...span(15).flatMap((i) => {
          const h = 0.2 + ((i * 5 + Math.round(y * 10)) % 4) * 0.05;
          return [
            cyl(
              0.11,
              h,
              JARS[(i * 3 + 1) % 4],
              (i - 7) * 0.35,
              0.035 + h / 2,
              0,
              0.09,
              10,
            ),
          ];
        }),
      ],
      ...[-5.45, DECK + y, WALL - 0.2],
      PI,
    );
  if (lociCount(room.floor.b, room.floor.w) > STANDS.length - 4) return; // the spare stands are in use
  room.place(furniture.bench(p), 4.6, DECK, WALL - 0.35, PI);
  room.stop(4.6, WALL - 0.3, 1.9, 0.6, DECK + 0.5, PI);
  room.place(furniture.tapestry(p), 4.6, DECK + 1.35, WALL - 0.03, PI);
  room.place(furniture.globe(p), 7.8, DECK, WALL - 0.8);
  room.stop(7.8, WALL - 0.8, 0.9, 0.9, DECK + 1.2);
}
/** the sluice gate: boards in an iron frame, and a wheel to raise them */
function sluice(/** @type {Room} */ room) {
  const parts = [
    ...[-1.75, 1.75].flatMap((x) => [
      box(0.42, 3.5, 0.5, timberMat, x, 1.75, 0),
      box(0.5, 0.14, 0.58, ironMat, x, 1.2, 0),
      box(0.5, 0.14, 0.58, ironMat, x, 2.9, 0),
    ]),
    box(4.3, 0.42, 0.56, timberMat, 0, 3.55, 0),
    ...span(6).map((i) =>
      box(3.1, 0.27, 0.16, woodMat, 0, 1.5 + i * 0.28, -0.05),
    ),
    ...[-0.9, 0.9].map((x) => box(0.14, 1.75, 0.08, ironMat, x, 2.2, 0.06)),
    // the screw that lifts it, and the wheel
    cyl(0.06, 1.5, ironMat, 0, 3.0, 0.16, 0.06, 10),
    ring(0.52, 0.05, brassMat, 0, 2.75, 0.3),
    cyl(0.11, 0.16, brassMat, 0, 2.75, 0.3, 0.11, 12).rotateX(PI / 2),
    ...span(4).map((i) =>
      turn(
        cyl(0.028, 1.02, brassMat, 0, 2.75, 0.3, 0.028, 8),
        0,
        0,
        (i * PI) / 4,
      ),
    ),
  ];
  room.place(parts, WALL - 0.3, DECK, 0, -PI / 2);
}
/** the channel along the north wall, and the gutter from it to the pool */
function channel(/** @type {Room} */ room) {
  const [x0, x1] = [-7.85, 1.45];
  room.place(
    [
      box(x1 - x0, 0.62, 0.16, stoneMat, 0, 0.31, 0.28),
      box(x1 - x0, 0.5, 0.62, moss, 0, 0.25, -0.05),
      box(0.16, 0.8, 0.8, paleStoneMat, (x1 - x0) / 2, 0.4, 0),
    ],
    ...[(x0 + x1) / 2, DECK, -WALL + 0.36],
  );
  // it runs out under the lip of the pool
  room.place(
    [
      box(0.5, 0.04, 3.1, moss, 0, 0.02, 0),
      ...[-0.3, 0.3].map((x) => box(0.12, 0.07, 3.1, paleStoneMat, x, 0.03, 0)),
    ],
    ...[1.05, DECK, -6.75],
  );
}
/** boards on posts */
function jetty(/** @type {Room} */ room) {
  const { x0, x1, z0, z1 } = JETTY,
    planks = new Tiles();
  const wood = shades(floorMat.color, [1, 0.93, 1.06, 0.97]);
  boards(planks, JETTY, DECK - 0.02, wood, 1, 0.34, 1.6);
  room.place([
    planks.mesh(paint(0xffffff, "wood"), 2),
    ...[z0 + 0.12, z1 - 0.12].flatMap((z) => [
      box(x1 - x0, 0.14, 0.12, timberMat, (x0 + x1) / 2, DECK - 0.1, z),
      ...[0.2, 2.2, 4.2].map((x) =>
        cyl(
          0.09,
          1.25,
          timberMat,
          x0 + x,
          0.62,
          z + (z > 2.5 ? 0.16 : -0.16),
          0.1,
          10,
        ),
      ),
    ]),
  ]);
}

/** everything in the cistern but its stone; gives what moves: the water, and its
 * light on the ceiling
 * @param {Room} room @param {import("./furniture.js").Paints} p @param {THREE.Material} painted */
export function furnishCistern(room, p, painted) {
  vault(room);
  kitchen(room);
  pantry(room, p);
  sluice(room);
  channel(room);
  jetty(room);
  for (const [x, z] of LIGHTS)
    room.place(furniture.chandelier(HALL_HEIGHT - 4), x, 4, z);
  const lined = (
    /** @type {number} */ x,
    /** @type {number} */ z,
    /** @type {number} */ long,
    /** @type {number} */ round,
  ) => room.place(furniture.panelling(long, 1.02, painted), x, DECK, z, round);
  const wall = WALL - 0.02;
  lined(0, -wall, 2 * WALL, 0);
  lined(-wall, 0, 2 * WALL, PI / 2);
  lined(wall, 0, 2 * WALL, -PI / 2);
  for (const s of [-1, 1])
    lined((s * (WALL + DOOR)) / 2, wall, WALL - DOOR, PI);
  const { base } = room.floor,
    { x0, x1, z0, z1 } = POOL;
  const pool = indoorWater(x1 - x0, z1 - z0),
    stream = indoorWater(9.1, 0.5, [0.9, 0]),
    gutter = indoorWater(0.44, 3.1, [0, 0.9]),
    ripples = ripplesOver(13, 14);
  pool.position.set(0, base + WATER, (z0 + z1) / 2);
  stream.position.set(-3.25, base + DECK + 0.56, -WALL + 0.32);
  gutter.position.set(1.05, base + DECK + 0.05, -6.75);
  ripples.position.set(0, base + HALL_HEIGHT - 0.04, (z0 + z1) / 2);
  return [pool, stream, gutter, ripples];
}
