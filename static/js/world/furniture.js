// @ts-check
// What the rooms are furnished with. Each piece is built round the origin,
// standing on y = 0 with its back to -z.
import * as THREE from "three";
import { dark } from "./items.js";
import { blaze, flame, smoke } from "./fire.js";
import {
  box,
  ironMat,
  paint,
  paleStoneMat,
  stoneMat,
  timberMat,
  woodMat,
} from "./materials.js";
import { bush, fern } from "./foliage.js";
import {
  brassMat,
  column,
  knob,
  quatrefoil,
  lathe,
  leafRing,
  rod,
  rosette,
  round,
  scroll,
  set,
} from "./ornament.js";
import { ball, cyl, mesh, puff, ring, turn, turned } from "./solids.js";

/** `main` and `pale` are the module's colour
 * @typedef {{ main: THREE.MeshBasicMaterial, pale: THREE.MeshBasicMaterial }} Paints */
/** @typedef {THREE.Object3D[]} Parts */

/** repeatable random numbers, 0 to 1 @param {number} seed */
const dice = (seed) => () =>
  Math.abs(Math.sin((seed += 12.9898) * 43.7585)) % 1;

const cream = paint(0xf3e6c8),
  brass = brassMat,
  clay = paint(0x9a5a40, "stone");
const SPINES = [
  0x7d3a34, 0x3c566c, 0x4d6240, 0x9c7a3c, 0x5c4663, 0xc4b491, 0x453830,
].map((c) => paint(c));
const GLASS = [0x5fb58a, 0xc65a7a, 0x6a7fd0, 0xe0a63e, 0x9a63c0].map((c) =>
  paint(c),
);

/** a candle with its flame */
export const candle = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
  h = 0.22,
) => [
  cyl(0.045, h, cream, x, y + h / 2, z, 0.05, 8),
  cyl(0.006, 0.03, timberMat, x, y + h + 0.012, z, 0.006, 5),
  ...flame(0.05, 0.17, x, y + h + 0.01, z, 0.36),
];

/** wood panelling for a stretch of wall, `long` and `high`
 * @param {number} long @param {number} high @param {THREE.Material} painted */
export function panelling(long, high, painted) {
  const n = Math.max(1, Math.round(long / 0.9));
  return [
    box(long, high, 0.05, painted, 0, high / 2, 0),
    box(long, 0.08, 0.1, timberMat, 0, high, 0.02),
    box(long, 0.16, 0.09, timberMat, 0, 0.1, 0.02),
    ...Array.from({ length: n + 1 }, (_, i) =>
      box(0.09, high, 0.08, painted, (i / n - 0.5) * long, high / 2, 0.02),
    ),
  ];
}

/** a bookcase `w` wide and `h` high */
export function bookcase(/** @type {number} */ w, /** @type {number} */ h) {
  const rows = Math.floor(h / 0.45),
    gap = h / rows;
  /** @type {Parts} */
  const parts = [
    box(w, h, 0.05, timberMat, 0, h / 2, -0.19),
    box(0.08, h, 0.42, woodMat, -w / 2, h / 2, 0),
    box(0.08, h, 0.42, woodMat, w / 2, h / 2, 0),
    box(w + 0.2, 0.06, 0.5, woodMat, 0, h + 0.03, 0),
    box(w + 0.3, 0.05, 0.56, timberMat, 0, h + 0.09, 0),
    ...[-1, 1].flatMap((s) => [
      ...column(0.035, h, timberMat, (s * w) / 2, 0, 0.23),
      // a tall one has a carved crest; a low one stands under the board
      ...(h > 3
        ? set(
            scroll(0.62, 1, timberMat, 0.022),
            s * w * 0.42,
            h + 0.12,
            0.1,
            s > 0 ? Math.PI : 0,
          )
        : []),
    ]),
    ...(h > 3 ? rosette(0.12, timberMat, 0, h + 0.2, 0.08) : []),
  ];
  for (let r = 0; r < rows; r++) {
    const y = r * gap + 0.05;
    parts.push(box(w, 0.05, 0.4, woodMat, 0, y, 0));
    let x = -w / 2 + 0.1;
    for (let i = r * 5; x < w / 2 - 0.16; i++) {
      const thick = 0.07 + ((i * 7) % 4) * 0.018,
        tall = gap * (0.58 + ((i * 11) % 5) * 0.06);
      const book = box(
        thick,
        tall,
        0.27,
        SPINES[(i * 3 + r) % 7],
        x + thick / 2,
        y + 0.03 + tall / 2,
        0.03,
      );
      if (i % 9 === 8) book.rotation.z = 0.16;
      parts.push(book);
      x += thick + (i % 9 === 7 ? 0.14 : 0.012);
    }
  }
  return parts;
}

/** seats for `n`, cushioned */
export function sofa(/** @type {Paints} */ p, /** @type {number} */ n) {
  const w = n * 0.75;
  /** @type {Parts} */
  const parts = [
    box(w + 0.3, 0.16, 0.74, woodMat, 0, 0.22, 0),
    // a carved rail along the back, its ends curling over
    ...[-1, 1].flatMap((s) => [
      ...set(
        scroll(w * 0.3, 1, woodMat, 0.022),
        s * w * 0.36,
        1.14,
        -0.36,
        s > 0 ? Math.PI : 0,
      ),
      ...rosette(0.085, woodMat, s * (w / 2 + 0.1), 0.7, 0.42),
      ...knob(0.045, woodMat, s * (w / 2 + 0.13), 1.12, -0.36),
    ]),
    box(w + 0.3, 0.06, 0.09, woodMat, 0, 1.13, -0.36),
    ...rosette(0.1, woodMat, 0, 1.24, -0.36),
    turn(puff(w + 0.34, 0.8, 0.28, p.main, 0, 0.78, -0.3), -0.12),
    turn(
      puff(0.42, 0.42, 0.16, cream, -w / 2 + 0.27, 0.72, -0.06),
      -0.3,
      0,
      0.2,
    ),
  ];
  for (const s of [-1, 1]) {
    parts.push(puff(0.26, 0.56, 0.84, p.main, s * (w / 2 + 0.1), 0.52, 0.01));
    for (const z of [-0.28, 0.28])
      parts.push(turned(0.045, 0.16, timberMat, s * (w / 2 + 0.05), 0, z));
  }
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.75;
    parts.push(puff(0.76, 0.24, 0.72, p.pale, x, 0.42, 0.07));
  }
  return parts;
}

/** a small round table with candles */
export const sideTable = () => [
  cyl(0.32, 0.05, woodMat, 0, 0.6, 0),
  turned(0.07, 0.56, timberMat, 0, 0.03, 0, 12),
  cyl(0.2, 0.04, timberMat, 0, 0.02, 0, 0.23),
  ...candle(-0.08, 0.62, 0.05),
  ...candle(0.1, 0.62, -0.04, 0.14),
  box(0.2, 0.04, 0.26, SPINES[0], 0.08, 0.645, 0.15),
];

/** a chest with a rounded lid */
export const chest = () => [
  box(1.1, 0.45, 0.6, woodMat, 0, 0.24, 0),
  mesh(
    new THREE.CylinderGeometry(0.3, 0.3, 1.1, 14, 1, false, 0, Math.PI),
    woodMat,
    0,
    0.46,
    0,
  ).rotateZ(Math.PI / 2),
  ...[-0.4, 0.4].flatMap((x) => [
    box(0.08, 0.47, 0.63, brass, x, 0.24, 0),
    ring(0.305, 0.02, brass, x, 0.46, 0, Math.PI).rotateY(Math.PI / 2),
  ]),
  box(0.14, 0.18, 0.05, brass, 0, 0.44, 0.31),
  ...rosette(0.09, brass, 0, 0.24, 0.31),
  ...[-0.5, 0.5].flatMap((x) =>
    [-0.25, 0.25].map((z) => turned(0.06, 0.1, timberMat, x, -0.04, z)),
  ),
];

/** a bubbling cauldron */
export const cauldron = () => [
  ball(0.45, ironMat, 0, 0.62, 0),
  cyl(0.44, 0.14, ironMat, 0, 0.92, 0, 0.36),
  cyl(0.38, 0.02, GLASS[0], 0, 1.0, 0),
  ...[0, 1, 2].map((i) =>
    ball(
      0.05 + i * 0.02,
      GLASS[0],
      0.16 * Math.cos(i * 2.2),
      1.02,
      0.16 * Math.sin(i * 2.2),
    ),
  ),
  ...[0, 1, 2].map((i) =>
    cyl(
      0.04,
      0.3,
      ironMat,
      0.3 * Math.cos(i * 2.1),
      0.15,
      0.3 * Math.sin(i * 2.1),
      0.04,
      6,
    ),
  ),
  ...[0, 1, 2, 3].map((i) =>
    turn(
      cyl(0.06, 0.6, timberMat, 0, 0.07, 0, 0.06, 7),
      Math.PI / 2,
      0,
      i * 0.8,
    ),
  ),
  ...blaze(0.24, 0.42, 0, 0.06, 0),
  ...smoke(0.2, 1.5, 0, 1.02, 0, 7),
];

/** a potion bottle */
const bottle = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
  /** @type {number} */ i,
) => [
  i % 3 === 0
    ? ball(0.09, GLASS[i % 5], x, y + 0.09, z)
    : cyl(0.06, 0.16, GLASS[i % 5], x, y + 0.08, z, 0.08, 10),
  cyl(0.025, 0.1, GLASS[i % 5], x, y + 0.2, z, 0.03, 8),
  cyl(0.03, 0.04, timberMat, x, y + 0.26, z, 0.03, 8),
];

/** open shelves of potions, hanging on the wall */
export const potionShelf = () => [
  ...[0.9, 1.5, 2.1].flatMap((y, r) => [
    box(2.0, 0.07, 0.34, woodMat, 0, y, 0),
    ...[-0.8, 0.8].map((x) =>
      box(0.06, 0.2, 0.28, timberMat, x, y - 0.12, -0.02),
    ),
    ...Array.from({ length: 7 }, (_, i) =>
      bottle(-0.84 + i * 0.28, y + 0.035, 0, i * 2 + r),
    ).flat(),
  ]),
];

/** a long table for brewing: bottles, a book and candles */
export const workbench = () => [
  box(2.8, 0.09, 0.7, woodMat, 0, 0.9, 0),
  ...[-1.25, 1.25].flatMap((x) =>
    [-0.25, 0.25].map((z) => turned(0.07, 0.86, timberMat, x, 0, z)),
  ),
  box(2.6, 0.12, 0.56, timberMat, 0, 0.82, 0),
  box(2.4, 0.06, 0.5, timberMat, 0, 0.3, 0),
  ...[0, 1, 2, 3].flatMap((i) =>
    bottle(-1.2 + i * 0.24, 0.945, -0.15 + (i % 2) * 0.2, i + 1),
  ),
  turn(box(0.34, 0.03, 0.46, cream, 0.05, 0.98, 0.05), 0.1, 0.2, 0),
  turn(box(0.34, 0.03, 0.46, cream, 0.38, 0.98, 0.0), 0.1, 0.2, 0),
  ...candle(0.8, 0.945, 0.1),
  ...candle(0.95, 0.945, -0.1, 0.3),
  cyl(0.16, 0.12, stoneMat, 1.2, 1.0, 0, 0.12),
  ...[-0.8, 0.1, 0.8].flatMap((x, i) => bottle(x, 0.33, 0, i * 3)),
];

const BARREL = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8].map(
  (y) => new THREE.Vector2(0.385 - 0.4 * (y - 0.4) ** 2, y),
);
/** two barrels */
export const barrels = () => [
  ...[
    [-0.32, 0],
    [0.4, 0.05],
  ].flatMap(([x, z]) => [
    mesh(new THREE.LatheGeometry(BARREL, 20), woodMat, x, 0, z),
    ...[0.12, 0.27, 0.53, 0.68].map((y) =>
      cyl(0.395 - 0.35 * (y - 0.4) ** 2, 0.045, ironMat, x, y, z),
    ),
    cyl(0.3, 0.02, timberMat, x, 0.77, z),
  ]),
];

/** a globe on a stand */
export const globe = (/** @type {Paints} */ p) => [
  cyl(0.28, 0.06, timberMat, 0, 0.03, 0),
  turned(0.075, 0.58, timberMat, 0, 0.05, 0, 12),
  ...round(3, () => set(scroll(0.32, -1, timberMat, 0.024), 0.02, 0.3, 0)),
  ...knob(0.03, brass, 0, 1.4, 0),
  ball(0.36, p.pale, 0, 1.02, 0),
  turn(ring(0.42, 0.025, brass, 0, 1.02, 0), 0, 0.6, 0.4),
];

/** a tall stand of candles */
export const candelabra = () => [
  ...round(3, () => set(scroll(0.3, -1, ironMat, 0.02), 0.02, 0.3, 0)),
  lathe(
    [
      [0.05, 0.28],
      [0.07, 0.34],
      [0.03, 0.42],
      [0.03, 0.8],
      [0.06, 0.84],
      [0.03, 0.88],
      [0.025, 1.3],
      [0.06, 1.36],
      [0.03, 1.42],
      [0.09, 1.52],
    ],
    ironMat,
    0,
    0,
    0,
    8,
  ),
  ...[0, Math.PI].flatMap((a) => set(scroll(0.42, -1), 0, 1.38, 0, a)),
  ...[-0.32, 0, 0.32].flatMap((x) => [
    cyl(0.075, 0.025, ironMat, x, x ? 1.42 : 1.53, 0, 0.04, 8),
    ...candle(x, x ? 1.43 : 1.54, 0),
  ]),
];

/** a leafy plant in a clay pot; `kind` 0 to 2 */
export function plant(/** @type {number} */ kind) {
  const pot = [
    // a thrown pot with a rolled rim and a garland
    lathe(
      [
        [0.2, 0],
        [0.24, 0.02],
        [0.22, 0.06],
        [0.29, 0.22],
        [0.32, 0.34],
        [0.3, 0.4],
        [0.35, 0.43],
        [0.35, 0.48],
        [0.3, 0.48],
        [0.29, 0.42],
      ],
      clay,
      0,
      0,
      0,
      22,
    ),
    ...leafRing(9, 0.3, 0.14, clay, 0.2, 0.2),
    cyl(0.29, 0.02, dark, 0, 0.44, 0),
  ];
  const roll = dice(kind);
  const clumpAt = (
    /** @type {number} */ r,
    /** @type {number} */ x,
    /** @type {number} */ y,
    /** @type {number} */ z,
    shades = 0,
  ) => bush(r, roll, x, y, z, shades);
  if (kind === 0)
    return [
      ...pot,
      ...clumpAt(0.42, 0, 0.85, 0),
      ...clumpAt(0.3, 0.22, 1.18, 0.12, 1),
      ...clumpAt(0.26, -0.2, 1.12, -0.1),
    ];
  if (kind === 1)
    return [
      ...pot,
      cyl(0.05, 0.9, timberMat, 0, 0.85, 0, 0.06, 8),
      ...clumpAt(0.46, 0, 1.6, 0, 1),
      ...[0, 1, 2, 3, 4].map((i) =>
        ball(
          0.06,
          GLASS[3],
          0.44 * Math.cos(i * 1.3),
          1.45 + (i % 3) * 0.16,
          0.44 * Math.sin(i * 1.3),
        ),
      ),
    ];
  return [...pot, fern(roll, 0.85, 0, 0.44, 0)];
}

/** a stone fireplace with its fire lit, 2.4 m wide, its chimney going up `h` */
export const fireplace = (/** @type {Paints} */ p, /** @type {number} */ h) => [
  box(2.8, 0.12, 1.1, stoneMat, 0, 0.06, 0.15),
  ...[-0.95, 0.95].flatMap((x) => [
    box(0.55, 1.4, 0.6, stoneMat, x, 0.75, -0.05),
    ...column(0.09, 1.24, paleStoneMat, x, 0.12, 0.36, { twist: 1.5, cuts: 4 }),
  ]),
  box(2.45, 0.35, 0.7, paleStoneMat, 0, 1.5, 0),
  ...[-0.95, 0, 0.95].flatMap((x) => rosette(0.12, stoneMat, x, 1.5, 0.35)),
  ...[-0.48, 0.48].flatMap((x) => [
    ...set(scroll(0.3, 1, stoneMat, 0.022), x, 1.42, 0.35),
    ...set(scroll(0.3, 1, stoneMat, 0.022), x, 1.42, 0.35, Math.PI),
  ]),
  box(2.62, 0.07, 0.8, paleStoneMat, 0, 1.68, 0.03),
  box(2.8, 0.08, 0.92, timberMat, 0, 1.75, 0.03),
  // iron dogs hold the logs
  ...[-0.42, 0.42].flatMap((x) => [
    ...set(scroll(0.3, -1), x, 0.36, 0.2, -Math.PI / 2),
    ...knob(0.035, brassMat, x, 0.42, 0.24),
  ]),
  box(1.4, 1.3, 0.1, dark, 0, 0.75, -0.3),
  box(1.7, h - 1.75, 0.45, stoneMat, 0, 1.75 + (h - 1.75) / 2, -0.12),
  ...[-0.25, 0, 0.25].map((z, i) =>
    turn(
      cyl(
        0.08,
        0.9,
        timberMat,
        0,
        0.22 + (i === 1 ? 0.14 : 0),
        z * 0.6,
        0.08,
        8,
      ),
      0,
      z,
      Math.PI / 2,
    ),
  ),
  ...blaze(0.46, 0.95, 0, 0.24, 0.02, 0.35),
  ...[-1.05, -0.85, 0.95].flatMap((x, i) =>
    candle(x, 1.78, 0.05, 0.16 + i * 0.06),
  ),
  cyl(0.1, 0.2, clay, 0.6, 1.88, 0.05, 0.07, 10),
  // the module's banner over the mantel
  box(1.0, 1.5, 0.04, p.main, 0, 3.1, 0.13),
  ...quatrefoil(0.36, brass, 0, 3.2, 0.16, 0.022),
  ...rosette(0.16, brass, 0, 3.2, 0.15),
  cyl(0.028, 1.2, timberMat, 0, 3.86, 0.15, 0.028, 8).rotateZ(Math.PI / 2),
  ...[-0.63, 0.63].flatMap((x) => knob(0.04, brass, x, 3.8, 0.15)),
  ...Array.from({ length: 13 }, (_, i) =>
    cyl(0.012, 0.12, brass, (i - 6) * 0.078, 2.3, 0.13, 0.022, 5),
  ),
];

/** a chandelier: the candles' height is y = 0, the ceiling `up` above */
export const chandelier = (/** @type {number} */ up) => [
  turn(ring(0.5, 0.035, ironMat), Math.PI / 2),
  // arms curling from a turned stem, and chains to the ring
  ...round(6, (i) =>
    i % 2
      ? [
          rod(
            [
              [0.5, 0, 0],
              [0.24, 0.42, 0],
              [0.03, 0.8, 0],
            ],
            0.008,
            ironMat,
            5,
            4,
          ),
        ]
      : set(scroll(0.5, -1, ironMat, 0.016), 0.02, 0.1, 0),
  ),
  lathe(
    [
      [0, -0.3],
      [0.045, -0.24],
      [0.02, -0.17],
      [0.09, -0.06],
      [0.06, 0.06],
      [0.03, 0.16],
      [0.05, 0.3],
      [0.02, 0.4],
      [0.015, up],
    ],
    ironMat,
    0,
    0,
    0,
    8,
  ),
  ...Array.from({ length: 6 }, (_, i) =>
    candle(
      0.5 * Math.sin((i * Math.PI) / 3),
      0.02,
      0.5 * Math.cos((i * Math.PI) / 3),
      0.16,
    ),
  ).flat(),
];

/** a flat shape cut from metal, facing z */
const cut = (
  /** @type {THREE.Shape} */ shape,
  /** @type {THREE.Material} */ m,
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
) =>
  mesh(
    new THREE.ExtrudeGeometry(shape, {
      ...{ depth: 0.012, bevelEnabled: false, curveSegments: 20 },
    }),
    m,
    x,
    y,
    z,
  );
const star = (
  /** @type {number} */ r,
  /** @type {THREE.Material} */ m,
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
) => {
  const points = Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5,
      far = i % 2 ? r * 0.42 : r;
    return new THREE.Vector2(far * Math.sin(a), far * Math.cos(a));
  });
  return cut(new THREE.Shape(points), m, x, y, z);
};
const crescent = (
  /** @type {number} */ r,
  /** @type {THREE.Material} */ m,
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
) => {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, r, 0.75, Math.PI * 2 - 0.75, false);
  shape.absarc(r * 0.42, 0, r * 0.74, Math.PI * 2 - 1.17, 1.17, true);
  return cut(shape, m, x, y, z);
};

/** a long cloth on the wall, with a moon and stars */
export const tapestry = (/** @type {Paints} */ p) => [
  cyl(0.035, 1.5, timberMat, 0, 2.5, 0.05, 0.035, 8).rotateZ(Math.PI / 2),
  box(1.25, 2.2, 0.03, p.main, 0, 1.38, 0.03),
  box(1.05, 2.0, 0.03, p.pale, 0, 1.38, 0.04),
  // a border, a crescent moon and stars, and tassels
  ...[-0.49, 0.49].map((x) => box(0.025, 1.92, 0.02, brass, x, 1.38, 0.052)),
  ...[0.43, 2.33].map((y) => box(1, 0.025, 0.02, brass, 0, y, 0.052)),
  crescent(0.32, brass, 0, 1.6, 0.052),
  ...[
    [-0.32, 2.1],
    [0.3, 2.15],
    [0.16, 1.66],
    [-0.25, 0.95],
    [0.28, 0.8],
    [0, 0.6],
  ].map(([x, y]) => star(0.085, brass, x, y, 0.052)),
  ...[-0.75, 0.75].flatMap((x) => knob(0.045, brass, x, 2.44, 0.05)),
  ...Array.from({ length: 13 }, (_, i) =>
    cyl(0.012, 0.13, brass, (i - 6) * 0.1, 0.23, 0.03, 0.024, 5),
  ),
];

/** a bench with a cushion */
export const bench = (/** @type {Paints} */ p) => [
  box(1.9, 0.07, 0.5, woodMat, 0, 0.42, 0),
  puff(1.82, 0.12, 0.5, p.main, 0, 0.48, 0),
  ...[-0.8, 0.8].flatMap((x) =>
    [-0.17, 0.17].map((z) => turned(0.05, 0.39, timberMat, x, 0, z)),
  ),
  box(1.56, 0.05, 0.06, timberMat, 0, 0.12, 0),
];
