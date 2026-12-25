// @ts-check
// On the far side of each planet, something that belongs to its subject: an
// observatory with sundials for mathematics, a watermill for the flow of water, a
// forge beside a stone bridge for the strength of materials. All of it stands at 0
// and looks to +z; track.js puts it on a planet.
import * as THREE from "three";
import { boxSolid, roundSolid } from "./bumps.js";
import { blaze, smoke } from "./fire.js";
import { barrels } from "./furniture.js";
import { PLASTER, WARM, cottage, door, lattice } from "./hamlet.js";
import {
  box,
  ironMat,
  paint,
  paleStoneMat,
  rockMat,
  stoneMat,
  timberMat,
  woodMat,
} from "./materials.js";
import {
  arch,
  brassMat,
  column,
  finial,
  lantern,
  rod,
  round,
  set,
} from "./ornament.js";
import { polar } from "./place.js";
import { share, tiledRoof } from "./roof.js";
import { TAU, ball, cyl, mesh, ring, slab, squash, turn } from "./solids.js";

/** @typedef {import("./hamlet.js").Thing} Thing */
/** @typedef {() => number} Roll */
const COPPER = paint(0x5f9484, "plaster"),
  GLASS = paint(0x9fc4d8);

// ---- mathematics ---------------------------------------------------------------------
const TOWER = { r: 4.2, high: 6.3 },
  CLIMB = 21; // steps
/** a brass telescope on a fork, looking up along -z and x */
function telescope(/** @type {number} */ y) {
  const tube = [
    cyl(0.42, 2.5, brassMat, 0, 0.9, 0, 0.34, 22),
    cyl(0.3, 1.7, brassMat, 0, -0.9, 0, 0.24, 20),
    cyl(0.13, 0.7, brassMat, 0, -1.95, 0, 0.13, 14),
    cyl(0.47, 0.16, brassMat, 0, 2.1, 0, 0.47, 22),
    cyl(0.38, 0.03, GLASS, 0, 2.16, 0, 0.38, 22),
    ...[-0.3, 0.55, 1.4].map((h) =>
      cyl(0.45, 0.07, ironMat, 0, h, 0, 0.45, 22),
    ),
  ];
  const lean = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(-0.75, 0.5, 0, "YXZ"),
  );
  for (const o of tube) {
    o.position.applyQuaternion(lean);
    o.position.y += y + 2.1;
    o.quaternion.premultiply(lean);
  }
  return [
    ...tube,
    cyl(0.75, 0.3, paleStoneMat, 0, y + 0.15, 0, 0.95, 20),
    cyl(0.2, 1.2, ironMat, 0, y + 0.8, 0, 0.32, 14),
    ...set(
      [-0.52, 0.52].map((x) => box(0.12, 1.1, 0.3, ironMat, x, y + 1.75, 0)),
      ...[0, 0, 0, 0.5],
    ),
    ...set([box(1.2, 0.16, 0.34, ironMat, 0, y + 1.32, 0)], 0, 0, 0, 0.5),
  ];
}
/** the smaller tower beside it, with a dome that is open to the sky */
function dome(/** @type {number} */ x, /** @type {number} */ z) {
  const r = 2.3,
    y = TOWER.high + 1.6;
  const shell = new THREE.SphereGeometry(
    r + 0.16,
    30,
    12,
    0.24,
    TAU - 0.48,
    0,
    TAU / 4,
  );
  const rib = (/** @type {number} */ a) =>
    turn(ring(r + 0.17, 0.06, brassMat, 0, y, 0, TAU / 4), 0, a);
  return set(
    [
      cyl(r, y + 1, PLASTER[2], 0, y / 2 - 0.5, 0, r + 0.12, 26),
      cyl(r + 0.2, 0.9, stoneMat, 0, 0.2, 0, r + 0.32, 26),
      cyl(r + 0.26, 0.3, paleStoneMat, 0, y, 0, r + 0.2, 26),
      mesh(shell, COPPER, 0, y + 0.1, 0),
      cyl(r - 0.1, 0.1, paint(0x1c2036), 0, y + 0.2, 0),
      ...[0.4, 1.4, 2.4, 3.4, 4.4, 5.4, -0.24].map(rib),
      finial(0.7, brassMat, 0, y + r + 0.2, 0),
      ...round(4, () => set(lattice(0.6, 1.0), 0, 4.6, r + 0.03), 0.6),
    ],
    ...[x, 0, z],
  );
}
/** a round tower with steps up the outside to a deck with the telescope @returns {Thing} */
export function observatory() {
  const { r, high } = TOWER,
    from = 0.5,
    by = 0.17; // rad from step to step
  const step = Array.from({ length: CLIMB }, (_, i) => {
    const a = from + i * by,
      y = ((i + 1) * high) / CLIMB,
      [x, z] = polar(a, r + 0.85);
    return { a, x, y, z };
  });
  const parts = [
    cyl(r, high + 1, stoneMat, 0, high / 2 - 0.5, 0, r + 0.1, 40),
    cyl(r + 0.16, 0.5, paleStoneMat, 0, 0.1, 0, r + 0.3, 40),
    cyl(r + 0.28, 0.28, paleStoneMat, 0, high - 0.2, 0, r + 0.12, 40),
    ...step.flatMap(({ a, x, y, z }, i) => [
      ...set(corbel(), x, y - 0.36, z, -a),
      ...set([box(1.25, 0.24, 1.75, paleStoneMat)], x, y - 0.12, z, -a),
      ...(i % 3 === 1
        ? [cyl(0.05, 1.0, ironMat, ...rail(a, y + 0.5), 0.06, 8)]
        : []),
    ]),
    rod(
      step.map(({ a, y }) => rail(a, y + 1)),
      ...[0.045, ironMat, 60],
    ),
    ...round(16, (i) =>
      open(i, 16, from + CLIMB * by)
        ? []
        : [
            box(1.62, 0.75, 0.34, stoneMat, 0, high + 0.37, r - 0.1),
            box(1.72, 0.12, 0.48, paleStoneMat, 0, high + 0.8, r - 0.1),
          ],
    ),
    ...set(door(r + 0.06), 0, 0, 0, -0.1),
    ...round(5, () => set(lattice(0.7, 1.1), 0, 4.1, r + 0.04), 1.1),
    ...telescope(high),
    ...dome(5.85, 2.4),
  ];
  const solids = [
    roundSolid(0, 0, r, -2, high),
    roundSolid(5.85, 2.4, 2.4, -2, high + 4),
    roundSolid(0, 0, 0.85, high, high + 2.5),
    ...step.map(({ x, y, z }) => roundSolid(x, z, 0.78, -2, y)),
    ...Array.from({ length: 16 }, (_, i) => i)
      .filter((i) => !open(i, 16, from + CLIMB * by))
      .map((i) => {
        const a = (i / 16) * TAU;
        return roundSolid(
          (r - 0.1) * Math.sin(a),
          (r - 0.1) * Math.cos(a),
          0.42,
          high,
          high + 0.86,
        );
      }),
  ];
  return { parts, solids };
}
/** what holds a step up from below */
const corbel = () => [
  box(0.4, 0.26, 1.35, stoneMat, 0, 0, -0.15),
  box(0.34, 0.3, 0.8, stoneMat, 0, -0.26, -0.4),
];
/** the handrail beside the steps @returns {[number, number, number]} */
function rail(/** @type {number} */ a, /** @type {number} */ y) {
  const [x, z] = polar(a, TOWER.r + 1.55);
  return [x, y, z];
}
/** is piece i of n round the deck where the steps arrive? (`a` clockwise) */
function open(
  /** @type {number} */ i,
  /** @type {number} */ n,
  /** @type {number} */ a,
) {
  const off = ((i / n) * TAU + a) % TAU;
  return Math.min(off, TAU - off) < 0.42;
}
/** a sundial you can walk round: twelve hour stones and a tall gnomon that, like a
 * real one, is parallel to the axis of its planet @returns {Thing} */
export function sundial() {
  return {
    parts: [
      cyl(3.9, 0.3, paleStoneMat, 0, -0.05, 0, 4.1, 44),
      turn(ring(3.3, 0.05, brassMat, 0, 0.11, 0), TAU / 4),
      turn(ring(2.1, 0.035, brassMat, 0, 0.11, 0), TAU / 4),
      ...round(12, (i) => [
        box(
          i % 3 ? 0.3 : 0.44,
          i % 3 ? 0.5 : 0.85,
          0.3,
          stoneMat,
          0,
          0.3,
          3.35,
        ),
        box(0.05, 0.03, 2.5, brassMat, 0, 0.115, 1.9),
      ]),
      turn(
        slab(
          [
            [0, 0],
            [2.1, 0],
            [0, 2.7],
          ],
          0.12,
          brassMat,
        ),
        0,
        TAU / 4,
      ).translateY(0.1),
      ball(0.13, brassMat, 0, 2.85, 0),
    ],
    solids: [
      roundSolid(0, 0, 3.95, -1, 0.1),
      boxSolid(-0.1, -2.1, 0.1, 0.1, 0, 1.5),
      ...Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * TAU;
        return roundSolid(3.35 * Math.sin(a), 3.35 * Math.cos(a), 0.22, 0, 0.6);
      }),
    ],
  };
}

// ---- the flow of water ------------------------------------------------------------------
export const WHEEL = { r: 2.5, wide: 1.1 };
/** the wheel of the mill, round an axle along z */
export function waterwheel() {
  const { r, wide } = WHEEL,
    paddles = 14;
  return [
    ...[-1, 1].flatMap((s) => [
      ring(r - 0.18, 0.1, woodMat, 0, 0, (s * wide) / 2),
      ring(r - 0.75, 0.06, timberMat, 0, 0, (s * wide) / 2),
      ...[0, 1, 2, 3].map((k) => {
        const spoke = box(
          0.13,
          2 * r - 0.4,
          0.1,
          timberMat,
          0,
          0,
          (s * wide) / 2,
        );
        return turn(spoke, 0, 0, (k * TAU) / 8);
      }),
    ]),
    ...Array.from({ length: paddles }, (_, i) => {
      const a = (i / paddles) * TAU;
      const board = box(
        0.62,
        0.07,
        wide,
        woodMat,
        (r - 0.3) * Math.cos(a),
        (r - 0.3) * Math.sin(a),
        0,
      );
      return turn(board, 0, 0, a + 0.25);
    }),
    turn(cyl(0.22, wide + 1.9, timberMat, 0, 0, -0.3, 0.22, 12), TAU / 4),
    turn(cyl(0.34, 0.5, ironMat, 0, 0, 0, 0.34, 12), TAU / 4),
  ];
}
/** the mill house @returns {Thing} */
export function millhouse(/** @type {Roll} */ roll) {
  const { parts, solids } = cottage({ w: 7.4, d: 5.6, h: 4.1, roll });
  const stones = [0, 1].map((i) =>
    turn(
      cyl(0.75, 0.24, rockMat, 2.5 + i * 0.36, 0.7, 3.3 + i * 0.1, 0.75, 24),
      1.25,
      0,
      0,
    ),
  );
  return {
    parts: [
      ...parts,
      ...stones,
      ...set(barrels(), -2.7, 0, 3.7),
      ...[0, 1, 2].map((i) =>
        squash(
          ball(
            0.36,
            paint(0xcbbd9c, "cloth"),
            1.4 + (i % 2) * 0.55,
            0.3 + (i === 2 ? 0.45 : 0),
            3.55,
          ),
          1,
          1.1,
          0.8,
        ),
      ),
    ],
    solids: [...solids, boxSolid(1.1, 3.0, 3.3, 3.9, -1, 0.95)],
  };
}
/** a bridge of planks over the stream; the track runs along z @returns {Thing} */
export function plankBridge() {
  const long = 9.6,
    rise = (/** @type {number} */ z) =>
      0.62 * (1 - (2 * z) / long) * (1 + (2 * z) / long) + 0.06;
  const n = 30;
  /** @type {THREE.Mesh[]} */ const parts = Array.from(
    { length: n },
    (_, i) => {
      const z = -long / 2 + ((i + 0.5) * long) / n;
      return turn(
        box(2.9, 0.09, long / n - 0.03, woodMat, 0, rise(z) - 0.04, z),
        (2 * 2.48 * z) / (long * long),
      );
    },
  );
  /** @type {[number, number, number][]} */
  const line = [-1, -0.6, -0.2, 0.2, 0.6, 1].map((t) => {
    const z = (t * long) / 2;
    return [0, rise(z), z];
  });
  for (const x of [-1.35, 1.35]) {
    for (const [
      up,
      r,
      m,
    ] of /** @type {[number, number, THREE.Material][]} */ ([
      [-0.2, 0.14, timberMat],
      [0.95, 0.055, woodMat],
      [0.5, 0.04, woodMat],
    ]))
      parts.push(
        rod(
          line.map(([, y, z]) => [x, y + up, z]),
          r,
          m,
          20,
          7,
        ),
      );
    for (const [, y, z] of line)
      parts.push(box(0.13, 1.3, 0.13, timberMat, x, y + 0.45, z));
  }
  return { parts, solids: walkway(long, 2.9, rise, 1.05) };
}
/** what holds you on a bridge: short level pieces that follow it, and its sides
 * @param {number} long @param {number} wide @param {(z: number) => number} rise @param {number} side */
function walkway(long, wide, rise, side) {
  const n = 24;
  return Array.from({ length: n }, (_, i) => {
    const [a, b] = [i, i + 1].map((k) => -long / 2 + (k * long) / n),
      y = rise((a + b) / 2);
    return [
      boxSolid(-wide / 2, a, wide / 2, b, y - 0.5, y),
      ...[-1, 1].map((s) => {
        const x = s * (wide / 2 - 0.08);
        return boxSolid(x - 0.1, a, x + 0.1, b, y - 0.5, y + side);
      }),
    ];
  }).flat();
}

// ---- the strength of materials ---------------------------------------------------------
const ARCH = { long: 11, wide: 3.6 };
/** how high the way over the bridge is */
const hump = (/** @type {number} */ z) =>
  0.98 * Math.cos((z * Math.PI) / ARCH.long) + 0.05;
/** the outline from the side, its top `up` above the way @returns {[number, number][]} */
function outline(/** @type {number} */ up) {
  const { long } = ARCH;
  /** @type {[number, number][]} */ const pts = [];
  for (let i = 0; i <= 16; i++) {
    const z = -long / 2 + (i * long) / 16;
    pts.push([z, hump(z) + up]);
  }
  pts.push([long / 2, -2.2], [2.5, -2.2], [2.5, -1.5]);
  for (let i = 1; i < 12; i++) {
    const a = (i / 12) * Math.PI;
    pts.push([2.5 * Math.cos(a), -1.5 + 1.95 * Math.sin(a)]);
  }
  pts.push([-2.5, -1.5], [-2.5, -2.2], [-long / 2, -2.2]);
  return pts;
}
/** a stone arch over the stream: every stone in it is only pressed, never pulled @returns {Thing} */
export function stoneBridge() {
  const { long, wide } = ARCH;
  const turned = (/** @type {THREE.Mesh} */ m, /** @type {number} */ x) => {
    m.position.set(0, 0, m.position.z);
    return set([m], x, 0, 0, -TAU / 4);
  };
  const parts = [
    ...turned(slab(outline(-0.02), wide, stoneMat), 0),
    ...[-1, 1].flatMap((s) => [
      ...turned(slab(outline(0.78), 0.34, stoneMat), s * (wide / 2 - 0.05)),
      ...set(
        arch({ wide: 5, rise: 1.95, thick: 0.42, deep: 0.3, n: 17 }),
        ...[s * (wide / 2 + 0.08), -1.5, 0, (s * TAU) / 4],
      ),
      ...[-1, 1].flatMap((e) => [
        box(
          0.62,
          1.9,
          0.62,
          paleStoneMat,
          s * (wide / 2 - 0.05),
          0.2,
          e * (long / 2 - 0.1),
        ),
        ...set(lantern(0.9), s * (wide / 2 - 0.05), 1.35, e * (long / 2 - 0.1)),
      ]),
    ]),
    // cobbles on the way over
    ...Array.from({ length: 21 }, (_, i) => {
      const z = -long / 2 + 0.26 + i * 0.52;
      return [-1.1, -0.37, 0.37, 1.1].map((x, k) =>
        squash(
          mesh(
            new THREE.IcosahedronGeometry(0.4, 1),
            (i + k) % 3 ? rockMat : paleStoneMat,
            x + (i % 2 ? 0.12 : -0.12),
            hump(z) - 0.02,
            z,
          ),
          ...[0.92, 0.16, 0.62],
        ),
      );
    }).flat(),
  ];
  return {
    parts,
    solids: walkway(long, wide + 0.2, (z) => hump(z) + 0.03, 0.8),
  };
}
const SHED = { w: 4.1, d: 3.1, h: 3.2 }; // half as wide and deep, and how high its posts are
/** a roof of four slopes, longer than it is deep */
function shedRoof(
  /** @type {THREE.MeshBasicMaterial} */ tile,
  /** @type {Roll} */ roll,
) {
  const { w, d, h } = SHED;
  const roof = new THREE.Group();
  roof.add(
    ...tiledRoof(
      {
        ...{ x: 0, y: 0, z: 0, r: (d + 0.75) * Math.SQRT2, h: 2.7, rows: 7 },
        sides: 4,
        turned: Math.PI / 4,
      },
      ...[tile, roll],
    ),
  );
  roof.position.set(0, h + 0.1, 0);
  roof.scale.set((w + 0.75) / (d + 0.75), 1, 1);
  return /** @type {any} */ (roof);
}
const anvil = () => [
  cyl(0.36, 0.6, timberMat, 0, 0.3, 0, 0.42, 14),
  box(0.5, 0.14, 0.32, ironMat, 0, 0.67, 0),
  box(0.26, 0.2, 0.2, ironMat, 0, 0.82, 0),
  box(0.78, 0.2, 0.28, ironMat, 0.04, 1.0, 0),
  turn(
    mesh(new THREE.ConeGeometry(0.12, 0.42, 14), ironMat, 0.62, 1.02, 0),
    0,
    0,
    -TAU / 4,
  ),
  turn(box(0.62, 0.05, 0.05, woodMat, -0.05, 1.14, 0.03), 0, 0.5),
  box(0.12, 0.13, 0.26, ironMat, -0.3, 1.17, -0.12),
];
/** the back wall, the hearth and its chimney */
function hearth() {
  const { w, d } = SHED;
  return [
    box(2 * w, 1.5, 0.3, stoneMat, 0, 0.7, -d),
    box(2.5, 0.95, 1.7, stoneMat, 0, 0.45, -d + 0.95),
    box(2.6, 0.12, 1.8, paleStoneMat, 0, 0.95, -d + 0.95),
    ...blaze(0.42, 0.8, 0, 1.02, -d + 1.0, 0.6),
    cyl(0.62, 1.1, stoneMat, 0, 2.5, -d + 0.85, 1.35, 4),
    box(0.95, 5.2, 0.95, stoneMat, 0, 5.0, -d + 0.75),
    box(1.2, 0.2, 1.2, paleStoneMat, 0, 7.6, -d + 0.75),
    ...smoke(0.42, 7, 0, 7.8, -d + 0.75, 10),
  ];
}
/** a trough, bars and tools */
function tools() {
  const { d } = SHED;
  return [
    // the trough for hot iron
    ...set(
      [
        box(1.7, 0.5, 0.7, timberMat, 0, 0.33, 0),
        box(1.5, 0.04, 0.5, paint(0x223b4a), 0, 0.57, 0),
      ],
      -2.2,
      0,
      0.5,
      TAU / 4,
    ),
    // bars leaning in the corner, tools on the wall
    ...[0, 1, 2, 3, 4].map((i) =>
      turn(
        cyl(0.03, 2.3, ironMat, 2.6 + i * 0.16, 1.15, -d + 0.45, 0.03, 6),
        -0.16,
      ),
    ),
    ...[-3.3, -2.8, -2.3].flatMap((x, i) => [
      box(0.05, 0.7, 0.05, woodMat, x, 1.75, -d + 0.2),
      box(i % 2 ? 0.34 : 0.2, 0.16, 0.12, ironMat, x, 2.1, -d + 0.2),
    ]),
    box(1.5, 0.05, 0.05, ironMat, -2.8, 2.2, -d + 0.16),
  ];
}
/** an open smithy: hearth, anvil, tools and a trough @returns {Thing} */
export function forge(
  /** @type {THREE.MeshBasicMaterial} */ tile,
  /** @type {Roll} */ roll,
) {
  const { w, d, h } = SHED;
  const parts = [
    box(2 * w + 0.6, 0.5, 2 * d + 0.6, rockMat, 0, -0.17, 0),
    ...[-1, 1].flatMap((s) =>
      [-1, 0, 1].map((k) => box(0.26, h, 0.26, timberMat, k * w, h / 2, s * d)),
    ),
    ...[-1, 1].flatMap((s) => [
      box(2 * w + 0.6, 0.26, 0.26, timberMat, 0, h, s * d),
      box(0.26, 0.26, 2 * d + 0.6, timberMat, s * w, h, 0),
    ]),
    shedRoof(tile, roll),
    ...hearth(),
    ...set(anvil(), 0.5, 0.08, 0.55, 0.3),
    ...tools(),
    ...set(barrels(), 3.0, 0.08, 1.9),
    ...set(lantern(1), -w, h - 0.75, d - 0.45),
  ];
  return { parts, solids: forgeSolids() };
}
function forgeSolids() {
  const { w, d, h } = SHED;
  return [
    boxSolid(-w - 0.3, -d - 0.3, w + 0.3, d + 0.3, -1, 0.08),
    boxSolid(-w, -d - 0.16, w, -d + 0.16, 0, 1.45),
    boxSolid(-1.3, -d, 1.3, -d + 1.85, 0, 1),
    boxSolid(0.1, 0.2, 0.95, 0.9, 0, 1.1),
    boxSolid(-2.55, -0.35, -1.85, 1.35, 0, 0.6),
    boxSolid(2.4, 1.3, 3.7, 2.6, 0, 0.9),
    ...[-1, 1].flatMap((s) =>
      [-1, 0, 1].map((k) => roundSolid(k * w, s * d, 0.2, 0, h)),
    ),
    boxSolid(-w - 0.6, -d - 0.6, w + 0.6, d + 0.6, h - 0.1, h + 0.15),
    ...Array.from({ length: 7 }, (_, i) => {
      const k = share((i + 0.5) / 7);
      return Object.assign(
        boxSolid(
          -(w + 0.7) * k,
          -(d + 0.7) * k,
          (w + 0.7) * k,
          (d + 0.7) * k,
          h + 0.15 + i * 0.38,
          h + 0.53 + i * 0.38,
        ),
        { slip: true },
      );
    }),
  ];
}
export { WARM, column };
