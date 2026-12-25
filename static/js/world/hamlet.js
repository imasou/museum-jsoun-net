// @ts-check
// A small village: thatched cottages with smoking chimneys, a windmill, a garden,
// carts, fences and signposts. Every part stands at 0 and looks to +z; track.js
// puts it on a planet.
import * as THREE from "three";
import { boxSolid, roundSolid } from "./bumps.js";
import { flame, halo, smoke } from "./fire.js";
import { bush, flower, log } from "./foliage.js";
import {
  box,
  glowPaint,
  ironMat,
  paint,
  paleStoneMat,
  rockMat,
  stoneMat,
  timberMat,
  woodMat,
} from "./materials.js";
import { finial, lantern, rod, round, set } from "./ornament.js";
import { share, tiledRoof } from "./roof.js";
import { TAU, cone, cyl, mesh, ring, slab, squash, turn } from "./solids.js";

/** @typedef {import("./bumps.js").Solid} Solid */
/** @typedef {() => number} Roll */
/** @typedef {{ parts: THREE.Mesh[], solids: Solid[] }} Thing */

const STRAW = [0xb99a5c, 0xa98a4e, 0xc4a769, 0x9c7f47].map((c) =>
    paint(c, "earth"),
  ),
  PLASTER = [0xdccfb2, 0xd6c3a0, 0xcfc6b4].map((c) => paint(c, "plaster")),
  WARM = glowPaint(0xffc270),
  SOIL = paint(0x5d4632, "earth"),
  HAY = paint(0xcbb068, "earth");
export const pick = (/** @type {any[]} */ list, /** @type {Roll} */ roll) =>
  list[Math.floor(roll() * list.length)];

/** a thatched roof: thick rows of straw over each other, its ridge along x
 * @param {{ wide: number, deep: number, y: number, rise: number }} o @param {Roll} roll */
function thatch({ wide, deep, y, rise }, roll) {
  const slope = Math.atan2(rise, deep),
    long = Math.hypot(rise, deep),
    n = Math.round(long / 0.46);
  const parts = [];
  for (const s of [-1, 1])
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      // bundles side by side, each row a little flatter than the roof
      const m = Math.round(wide / 0.55);
      for (let k = 0; k < m; k++) {
        const x = ((k + 0.5 + (i % 2 ? 0.2 : -0.2)) / m - 0.5) * wide;
        const bundle = box(
          ...[wide / m + 0.05, 0.27 + roll() * 0.09],
          (long / n) * (1.6 + roll() * 0.25),
          pick(STRAW, roll),
          ...[x, y + rise * t + 0.05, s * deep * (1 - t)],
        );
        parts.push(turn(bundle, s * (slope - 0.13 + roll() * 0.04)));
      }
    }
  // the ridge, held down with rods
  parts.push(box(wide + 0.24, 0.3, 0.62, STRAW[3], 0, y + rise + 0.1, 0));
  for (let x = -wide / 2 + 0.5; x < wide / 2; x += 0.9)
    for (const s of [-1, 1])
      parts.push(
        turn(
          box(0.05, 0.05, 0.6, timberMat, x, y + rise + 0.02, s * 0.32),
          s * slope,
        ),
      );
  return parts;
}
/** a lit window with a box of flowers under it, in a wall that faces +z */
function lattice(/** @type {number} */ w, /** @type {number} */ h) {
  return [
    box(w, h, 0.05, WARM, 0, 0, 0.02),
    ...[-1, 1].flatMap((s) => [
      box(0.11, h + 0.2, 0.16, timberMat, (s * w) / 2, 0, 0.05),
      box(w + 0.2, 0.11, 0.16, timberMat, 0, (s * h) / 2, 0.05),
      // shutters
      box(0.36, h, 0.06, woodMat, s * (w / 2 + 0.26), 0, 0.05),
    ]),
    box(0.05, h, 0.09, timberMat, 0, 0, 0.05),
    box(w, 0.05, 0.09, timberMat, 0, 0, 0.05),
    box(w + 0.5, 0.2, 0.26, woodMat, 0, -h / 2 - 0.2, 0.16),
  ];
}
const blooms = (
  /** @type {Roll} */ roll,
  /** @type {number} */ w,
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
) =>
  set(
    [-0.36, 0, 0.36].flatMap((u, i) =>
      flower(roll, u * w, 0, 0.3, i * 3 + 1, 0.1),
    ),
    ...[x, y, z],
  );
/** a door of planks with a step before it and a lantern beside it */
const door = (/** @type {number} */ z) => [
  ...[-0.36, -0.12, 0.12, 0.36].map((x) =>
    box(0.23, 1.95, 0.09, woodMat, x, 1.0, z),
  ),
  ...[0.45, 1.5].map((y) => box(0.86, 0.09, 0.05, ironMat, -0.02, y, z + 0.06)),
  ...[-0.56, 0.56].map((x) => box(0.16, 2.15, 0.2, timberMat, x, 1.07, z)),
  box(1.34, 0.18, 0.24, timberMat, 0, 2.16, z),
  turn(ring(0.07, 0.014, ironMat, 0.3, 1.02, z + 0.07), 0, 0),
  box(1.6, 0.3, 0.7, paleStoneMat, 0, -0.1, z + 0.3),
  rod(
    [
      [0.95, 2.05, z],
      [0.95, 2.15, z + 0.2],
      [0.95, 2.1, z + 0.36],
    ],
    0.02,
    ironMat,
    5,
  ),
  ...set(lantern(0.7), 0.95, 1.8, z + 0.36),
];
/** the posts, rails and braces of a wall that faces +z, `w` long and `h` high */
function framing(
  /** @type {number} */ w,
  /** @type {number} */ h,
  /** @type {number} */ z,
) {
  const parts = [h, 0.72].map((y) =>
    box(w + 0.16, 0.17, 0.14, timberMat, 0, y, z),
  );
  for (const s of [-1, 1]) {
    parts.push(
      box(0.2, h, 0.2, timberMat, s * (w / 2 - 0.02), h / 2, z - 0.02),
    );
    const brace = box(0.13, 1.25, 0.1, timberMat, s * (w / 2 - 0.42), 1.42, z);
    brace.rotation.z = s * 0.42;
    parts.push(brace);
  }
  return parts;
}
/** the walls with their gables, the ridge along x */
function walls(
  /** @type {number} */ w,
  /** @type {number} */ d,
  /** @type {number} */ h,
  /** @type {number} */ rise,
  /** @type {THREE.Material} */ wall,
) {
  const half = d / 2;
  const body = slab(
    [
      ...[
        [-half, -0.4],
        [half, -0.4],
        [half, h],
      ],
      ...[
        [0, h + rise * 0.96],
        [-half, h],
      ],
    ].map(([a, b]) => /** @type {[number, number]} */ ([a, b])),
    ...[w, wall],
  );
  // slab() pulls it out along z
  const house = turn(body, 0, Math.PI / 2);
  house.position.set(-w / 2, 0, 0);
  return house;
}
/** a chimney outside an end wall, smoking */
const stack = (/** @type {number} */ x, /** @type {number} */ top) => [
  box(0.95, top + 0.4, 1.25, stoneMat, x, top / 2 - 0.2, 0),
  box(1.3, 1.5, 1.7, stoneMat, x, 0.5, 0),
  box(1.15, 0.2, 1.45, paleStoneMat, x, top, 0),
  ...set([cyl(0.22, 0.5, paint(0xa8583a), 0, 0, 0, 0.27, 12)], x, top + 0.3),
  ...smoke(0.34, 6, x, top + 0.5, 0, 9),
];
/** @param {{ w: number, d: number, h?: number, roll: Roll }} o a cottage w wide
 * and d deep, its walls h high @returns {Thing} */
export function cottage({ w, d, h = 2.6, roll }) {
  const rise = d * 0.62,
    wall = pick(PLASTER, roll),
    chimney = roll() < 0.5 ? -1 : 1,
    top = h + rise + 1.1;
  const side = w * 0.29;
  const parts = [
    walls(w, d, h, rise, wall),
    box(w + 0.24, 1.0, d + 0.24, stoneMat, 0, 0.08, 0),
    ...framing(w, h, d / 2 + 0.02),
    ...set(framing(w, h, d / 2 + 0.02), 0, 0, 0, Math.PI),
    ...[1, -1].flatMap((s) =>
      set(framing(d, h, w / 2 + 0.02), 0, 0, 0, (s * Math.PI) / 2),
    ),
    ...door(d / 2 + 0.02),
    ...[-side, side].flatMap((x) => [
      ...set(lattice(0.85, 0.95), x, 1.62, d / 2 + 0.02),
      ...blooms(roll, 0.85, x, 1.0, d / 2 + 0.2),
    ]),
    ...[-1, 1].flatMap((s) =>
      set(lattice(0.8, 0.9), (s * w) / 2, 1.62, 0, (s * Math.PI) / 2),
    ),
    ...set(
      lattice(0.6, 0.6),
      (-chimney * w) / 2,
      h + 0.75,
      0,
      -chimney * 1.571,
    ),
    ...thatch(
      { wide: w + 0.9, deep: d / 2 + 0.55, y: h - 0.32, rise: rise + 0.42 },
      roll,
    ),
    ...stack(chimney * (w / 2 + 0.3), top),
  ];
  const solids = [
    boxSolid(-w / 2 - 0.1, -d / 2 - 0.1, w / 2 + 0.1, d / 2 + 0.1, -2, h),
    boxSolid(...ends(chimney * (w / 2 + 0.3), 0.6, 0.8), -2, top),
    ...eaves(w / 2 + 0.45, d / 2 + 0.6, h - 0.2, rise + 0.5),
  ];
  return { parts, solids };
}
const ends = (
  /** @type {number} */ x,
  /** @type {number} */ a,
  /** @type {number} */ b,
) => /** @type {[number, number, number, number]} */ ([x - a, -b, x + a, b]);
/** a roof you slide off to either side of the ridge */
function eaves(
  /** @type {number} */ x,
  /** @type {number} */ z,
  /** @type {number} */ y,
  /** @type {number} */ rise,
) {
  const n = 7;
  return Array.from({ length: n }, (_, i) => {
    const wide = z * (1 - (i + 0.4) / n);
    return Object.assign(
      boxSolid(
        ...[-x, -wide, x, wide],
        y + (rise * i) / n,
        y + (rise * (i + 1)) / n,
      ),
      { slip: true },
    );
  });
}

// ---- the windmill -----------------------------------------------------------------------
export const SAILS_AT = [0, 9.1, 2.5];
/** a tower mill, without its sails @param {THREE.MeshBasicMaterial} tile @param {Roll} roll @returns {Thing} */
export function windmill(tile, roll) {
  const cap = { x: 0, y: 8.5, z: 0, r: 2.35, h: 2.6, rows: 6, sides: 8 };
  const parts = [
    cyl(2.75, 1.6, stoneMat, 0, 0.4, 0, 2.95, 8),
    cyl(1.85, 7.6, PLASTER[0], 0, 4.9, 0, 2.6, 8),
    ...[1.2, 4.6, 8.5].map((y) =>
      cyl(2.68 - y * 0.085, 0.24, timberMat, 0, y, 0, 2.7 - y * 0.085, 8),
    ),
    // timbers up its corners
    ...round(
      8,
      () => {
        const post = box(0.17, 7.5, 0.17, timberMat, 0, 4.9, 2.25);
        return [turn(post, -0.1)];
      },
      Math.PI / 8,
    ),
    ...tiledRoof({ ...cap, turned: Math.PI / 8 }, tile, roll),
    finial(0.8, ironMat, 0, 11.1, 0),
    ...door(2.62),
    ...set(lattice(0.7, 0.8), 0, 5.6, 2.0),
    ...[1, -1].flatMap((s) =>
      set(set(lattice(0.6, 0.7), 0, 3.6, 2.28), 0, 0, 0, (s * TAU) / 4),
    ),
    turn(cyl(0.2, 1.6, timberMat, 0, SAILS_AT[1], 1.75), Math.PI / 2),
  ];
  const solids = [
    roundSolid(0, 0, 2.7, -2, 5),
    roundSolid(0, 0, 2.2, 5, 8.6),
    ...Array.from({ length: 6 }, (_, i) =>
      Object.assign(
        roundSolid(
          0,
          0,
          2.6 * share((i + 0.5) / 6),
          8.6 + i * 0.43,
          9.03 + i * 0.43,
        ),
        { slip: true },
      ),
    ),
  ];
  return { parts, solids };
}
/** four lattice sails round an axle along z, half covered with cloth */
export function sails() {
  const canvas = paint(0xd9cfb8, "cloth");
  return [0, 1, 2, 3]
    .flatMap((k) => {
      /** @type {THREE.Mesh[]} */ const arm = [
        box(0.17, 5.6, 0.15, timberMat, 0, 2.8, 0),
        box(0.07, 4.5, 0.07, woodMat, 1.05, 3.2, 0.06),
        box(1.0, 4.4, 0.035, canvas, 0.52, 3.2, 0.03),
        ...Array.from({ length: 8 }, (_, i) =>
          box(1.1, 0.06, 0.07, woodMat, 0.52, 1.02 + i * 0.62, 0.08),
        ),
      ];
      const way = new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(0, 0, 1),
        (k * Math.PI) / 2,
      );
      for (const o of arm) {
        o.position.applyQuaternion(way);
        o.quaternion.premultiply(way);
      }
      return arm;
    })
    .concat(turn(cyl(0.34, 0.4, ironMat, 0, 0, 0, 0.34, 12), Math.PI / 2));
}

// ---- small things ------------------------------------------------------------------------
/** rows of earth with cabbages, pumpkins and flowers, 6 m by 4.6 */
export function garden(/** @type {Roll} */ roll) {
  const pumpkin = paint(0xc8712e),
    parts = [];
  for (let row = 0; row < 4; row++) {
    const z = -1.8 + row * 1.2;
    const bank = mesh(new THREE.SphereGeometry(1, 18, 8), SOIL, 0, 0, z);
    parts.push(squash(bank, 3.0, 0.2, 0.42));
    for (let x = -2.4; x <= 2.5; x += row % 2 ? 0.95 : 0.8) {
      const at = [x + (roll() - 0.5) * 0.2, 0.16, z];
      if (row === 1)
        parts.push(
          ...round(5, () => [
            squash(
              mesh(
                new THREE.SphereGeometry(0.17, 10, 8),
                pumpkin,
                0,
                at[1] + 0.08,
                0.1,
              ),
              0.8,
              0.9,
              1,
            ),
          ]).map((o) => (o.position.add(new THREE.Vector3(at[0], 0, z)), o)),
          cyl(0.02, 0.12, woodMat, at[0], at[1] + 0.26, z, 0.035, 6),
        );
      else if (row === 3)
        parts.push(
          ...set(
            flower(roll, 0, 0, 0.7, Math.floor(x + 9), 0.13),
            at[0],
            0.1,
            z,
          ),
        );
      else
        parts.push(
          .../** @type {THREE.Mesh[]} */ (bush(0.26, roll, ...at, 0, row * 2)),
        );
    }
  }
  return parts;
}
/** a wheel in the yz plane, r across, with its middle at (x, y, z) */
const wheel = (
  /** @type {number} */ r,
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
) => {
  const hub = [
    turn(ring(r, 0.055, woodMat), 0, Math.PI / 2),
    turn(ring(r + 0.045, 0.025, ironMat), 0, Math.PI / 2),
    turn(cyl(0.12, 0.3, timberMat, 0, 0, 0, 0.12, 10), 0, 0, Math.PI / 2),
    ...[0, 1, 2, 3].map((i) =>
      turn(box(0.05, 2 * r, 0.06, woodMat), (i * Math.PI) / 4),
    ),
  ];
  return set(hub, x, y, z);
};
/** a hay cart with its shafts on the ground @returns {Thing} */
export function cart(/** @type {Roll} */ roll) {
  const bed = [
    ...[-0.6, -0.3, 0, 0.3, 0.6].map((x) =>
      box(0.28, 0.07, 2.5, woodMat, x, 0.92, 0),
    ),
    ...[-0.78, 0.78].flatMap((x) => [
      ...[1.12, 1.38].map((y) => box(0.05, 0.17, 2.5, woodMat, x, y, 0)),
      ...[-1.15, 0, 1.15].map((z) =>
        box(0.08, 0.75, 0.08, timberMat, x, 1.2, z),
      ),
      turn(box(0.09, 0.09, 2.2, timberMat, x * 0.75, 0.48, 2.15), 0.42),
    ]),
    box(1.6, 0.5, 0.05, woodMat, 0, 1.25, -1.23),
    turn(cyl(0.05, 2.1, timberMat, 0, 0.72, -0.1, 0.05, 8), 0, 0, Math.PI / 2),
  ];
  const hay = Array.from({ length: 5 }, (_, i) =>
    squash(
      mesh(
        new THREE.IcosahedronGeometry(1, 2),
        i % 2 ? HAY : STRAW[2],
        (roll() - 0.5) * 0.4,
        1.35 + (i % 2) * 0.2,
        -0.85 + i * 0.42,
      ),
      ...[0.72, 0.42, 0.55],
    ),
  );
  return {
    parts: [
      ...bed,
      ...hay,
      ...wheel(0.68, -0.98, 0.72, -0.1),
      ...wheel(0.68, 0.98, 0.72, -0.1),
    ],
    solids: [boxSolid(-0.85, -1.3, 0.85, 1.3, -1, 1.6)],
  };
}
/** a stack of hay round a pole @returns {Thing} */
export const haystack = () => ({
  parts: [
    ...[
      [1.35, 0.5, 0.25],
      [1.42, 0.55, 0.75],
      [1.25, 0.5, 1.25],
      [0.92, 0.5, 1.7],
      [0.5, 0.5, 2.1],
    ].map(([r, h, y], i) =>
      cyl(r * 0.88, h + 0.1, i % 2 ? HAY : STRAW[2], 0, y, 0, r, 18),
    ),
    cyl(0.05, 3.1, timberMat, 0, 1.4, 0, 0.06, 6),
  ],
  solids: [roundSolid(0, 0, 1.3, -1, 1.4), roundSolid(0, 0, 0.8, 1.4, 2.2)],
});
/** firewood under a little roof @returns {Thing} */
export const woodpile = () => ({
  parts: [
    ...[0, 1, 2, 3].flatMap((row) =>
      Array.from({ length: 7 - (row % 2) }, (_, i) =>
        set(log(0.13, 0.9), 0, 0, 0, Math.PI / 2).map((o) => {
          o.position.add(
            new THREE.Vector3(
              -0.85 + (i + (row % 2) / 2) * 0.28,
              0.14 + row * 0.24,
              0,
            ),
          );
          return o;
        }),
      ).flat(),
    ),
    ...[-1.1, 1.1].flatMap((x) =>
      [-0.4, 0.4].map((z) =>
        box(0.1, 1.6 - z * 0.4, 0.1, timberMat, x, 0.75, z),
      ),
    ),
    turn(box(2.7, 0.08, 1.35, woodMat, 0, 1.6, 0), 0.2),
  ],
  solids: [boxSolid(-1.15, -0.5, 1.15, 0.5, -1, 1.65)],
});
/** one bay of a fence along x, `long` metres, with a post at its left end @returns {Thing} */
export const fence = (
  /** @type {number} */ long,
  /** @type {Roll} */ roll,
) => ({
  parts: [
    cyl(0.07, 1.25, timberMat, -long / 2, 0.42, 0, 0.09, 7),
    ...[0.42, 0.82].map((y) => {
      const rail = box(
        long + 0.16,
        0.11,
        0.07,
        woodMat,
        0,
        y + (roll() - 0.5) * 0.05,
        0.06,
      );
      rail.rotation.z = (roll() - 0.5) * 0.05;
      return rail;
    }),
  ],
  solids: [boxSolid(-long / 2, -0.08, long / 2, 0.12, -1, 0.95)],
});
/** a wooden post with a lantern on its arm, beside the track; its flame is LAMP high */
export const LAMP = 2.45;
export const postLamp = () => [
  cyl(0.075, 3.2, timberMat, 0, 1.35, 0, 0.1, 8),
  cyl(0.24, 0.3, rockMat, 0, 0.02, 0, 0.34, 9),
  box(0.09, 0.1, 0.95, timberMat, 0, 2.86, 0.32),
  turn(box(0.07, 0.07, 0.62, timberMat, 0, 2.62, 0.24), -0.8),
  cone(0.11, 0.16, timberMat, 0, 3.02, 0, 8),
  cyl(0.012, 0.16, ironMat, 0, 2.76, 0.66, 0.012, 5),
  ...set(lantern(0.95), 0, LAMP, 0.66),
];
/** the post of a signpost, for boards at 1.7 m and up */
export const signpost = (/** @type {number} */ arms) => [
  cyl(0.085, 2.1 + arms * 0.42, timberMat, 0, 0.7 + arms * 0.21, 0, 0.11, 8),
  ...Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * TAU;
    return squash(
      mesh(
        new THREE.IcosahedronGeometry(0.2, 1),
        rockMat,
        0.24 * Math.cos(a),
        0.04,
        0.24 * Math.sin(a),
      ),
      1,
      0.75,
      1,
    );
  }),
  cone(0.14, 0.2, ironMat, 0, 1.85 + arms * 0.42, 0, 8),
];
export { WARM, PLASTER, door, eaves, flame, halo, lattice, thatch };
