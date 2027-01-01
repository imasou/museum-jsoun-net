// @ts-check
// What the cat's garden has in it besides the grounds' own things: a kerb, a
// banner, an awning, a rug hung out, a shelter, dishes and water bowls. Where
// each stands is in core/cat-garden.js.
import { KERB, KERB_SIDES, PLAN } from "../core/cat-garden.js";
import { boxSolid, roundSolid } from "./bumps.js";
import { dice } from "./decor.js";
import {
  box,
  ironMat,
  paint,
  paleStoneMat,
  stoneMat,
  timberMat,
  woodMat,
} from "./materials.js";
import { finial, lantern, lathe, set } from "./ornament.js";
import { place } from "./place.js";
import { tiledRoof } from "./roof.js";
import { cyl, turn, turned } from "./solids.js";

/** @typedef {import("../core/planets.js").Planet} Planet */

const ROSE = paint(0xb06a66, "cloth"),
  CREAM = paint(0xe2d5b8, "cloth"),
  SAGE = paint(0x82977a, "cloth"),
  OCHRE = paint(0xc59a58, "cloth"),
  CLAY = paint(0xa4684a, "cloth"),
  DUSK = paint(0x6f7f99, "cloth"),
  WATER = paint(0x5d8296);

/** a low wall of uneven stones, along x */
function kerbSide(
  /** @type {number} */ long,
  /** @type {() => number} */ roll,
) {
  const n = Math.max(1, Math.round(long / 0.55)),
    each = long / n;
  return Array.from({ length: n }, (_, i) => {
    const high = KERB.high - 0.04 * roll();
    return turn(
      box(
        ...[each - 0.03, high + 0.1, KERB.wide - 0.06 * roll()],
        roll() < 0.4 ? stoneMat : paleStoneMat,
        ...[(i + 0.5) * each - long / 2, high / 2 - 0.05, 0],
      ),
      ...[0, 0.08 * (roll() - 0.5)],
    );
  });
}

/** a rose banner from a crossbar, with a cream diamond and a forked tail */
function banner() {
  const parts = [
    turned(0.08, 2.75, woodMat, 0, 0, 0),
    finial(0.35, ironMat, 0, 2.75, 0),
    turn(cyl(0.035, 1.3, woodMat, 0, 2.55, 0.09, 0.035, 10), 0, 0, Math.PI / 2),
    box(1.1, 1.35, 0.03, ROSE, 0, 1.85, 0.12),
  ];
  for (const s of [-1, 1]) {
    parts.push(
      box(0.06, 1.35, 0.045, CREAM, s * 0.45, 1.85, 0.12),
      turn(box(0.4, 0.4, 0.028, ROSE, s * 0.27, 1.17, 0.12), 0, 0, Math.PI / 4),
      cyl(0.05, 0.08, ironMat, s * 0.68, 2.55, 0.09, 0.05, 10),
    );
    for (const x of [0.2, 0.45])
      parts.push(box(0.09, 0.14, 0.06, CREAM, s * x, 2.55, 0.1));
  }
  parts.push(
    turn(box(0.46, 0.46, 0.05, CREAM, 0, 1.9, 0.12), 0, 0, Math.PI / 4),
    turn(box(0.24, 0.24, 0.07, OCHRE, 0, 1.9, 0.12), 0, 0, Math.PI / 4),
  );
  return parts;
}

/** a striped cloth stretched from two posts down to pegs behind, with a
 * scalloped hem in front */
function awning() {
  const parts = [];
  for (const x of [-0.95, 0.95])
    parts.push(
      turned(0.07, 1.95, woodMat, x, 0, 0),
      finial(0.22, ironMat, x, 1.95, 0),
    );
  const tilt = 0.36;
  for (let i = 0; i < 8; i++) {
    const x = -0.9625 + i * 0.275,
      m = i % 2 ? CREAM : SAGE;
    parts.push(
      turn(box(0.275, 0.025, 1.2, m, x, 1.75, 0.5), tilt),
      box(0.27, 0.16, 0.025, m, x, 1.46, 1.06),
      turn(cyl(0.132, 0.025, m, x, 1.38, 1.06, 0.132, 14), Math.PI / 2),
    );
  }
  parts.push(
    turn(
      cyl(0.035, 2.3, woodMat, 0, 1.94, -0.03, 0.035, 10),
      0,
      0,
      Math.PI / 2,
    ),
  );
  return parts;
}

/** a woven rug over a rail, patterned on both sides, with a fringe */
function rug() {
  const parts = [
    ...[-0.85, 0.85].flatMap((x) => [
      turned(0.07, 1.55, woodMat, x, 0, 0),
      finial(0.2, ironMat, x, 1.55, 0),
    ]),
    turn(cyl(0.04, 1.85, woodMat, 0, 1.44, 0, 0.04, 10), 0, 0, Math.PI / 2),
    box(1.5, 1.22, 0.04, OCHRE, 0, 0.83, 0),
    box(1.5, 0.05, 0.11, OCHRE, 0, 1.46, 0),
  ];
  for (const s of [-1, 1]) {
    const z = s * 0.025;
    for (const y of [0.3, 1.36])
      parts.push(box(1.5, 0.09, 0.012, CLAY, 0, y, z));
    for (const y of [0.42, 1.24])
      parts.push(box(1.32, 0.035, 0.012, DUSK, 0, y, z));
    for (const x of [-0.7, 0.7])
      parts.push(box(0.09, 0.98, 0.012, CLAY, x, 0.83, z));
    for (const x of [-0.4, 0, 0.4]) {
      const big = x ? 0.24 : 0.36;
      // each diamond stands a little proud of the one behind
      [CLAY, CREAM, DUSK].forEach((m, i) => {
        const size = big * (1 - i * 0.35),
          deep = 0.012 + i * 0.004;
        parts.push(
          turn(box(size, size, deep, m, x, 0.83, z), 0, 0, Math.PI / 4),
        );
      });
    }
  }
  for (let x = -0.7; x <= 0.71; x += 0.1)
    parts.push(box(0.025, 0.11, 0.025, CREAM, x, 0.17, 0));
  return parts;
}

/** a little tiled roof on four posts, with a cushion under it */
function shelter(
  /** @type {import("three").MeshBasicMaterial} */ tile,
  /** @type {() => number} */ roll,
) {
  const h = PLAN.shelter.half,
    parts = [
      ...[-h, h].flatMap((x) =>
        [-h, h].map((z) => turned(0.06, 0.95, woodMat, x, 0, z)),
      ),
      // a patchwork quilt, flat enough to walk on to
      box(0.96, 0.006, 0.96, CLAY, 0, 0.003, 0),
      ...[-1, 0, 1].flatMap((i) =>
        [-1, 0, 1].map((k) =>
          box(
            ...[0.27, 0.008, 0.27, [OCHRE, SAGE, CREAM][(i + k + 3) % 3]],
            ...[i * 0.29, 0.004, k * 0.29],
          ),
        ),
      ),
      ...tiledRoof(
        {
          ...{ x: 0, y: 1.02, z: 0, r: 1.5, h: 0.75, rows: 4 },
          ...{ sides: 4, turned: Math.PI / 4 },
        },
        tile,
        roll,
      ),
      finial(0.25, ironMat, 0, 1.75, 0),
      ...set(lantern(0.35), 0, 0.72, 0),
    ];
  for (const s of [-1, 1])
    parts.push(
      box(2 * h + 0.14, 0.09, 0.09, timberMat, 0, 0.97, s * h),
      box(0.09, 0.09, 2 * h + 0.14, timberMat, s * h, 0.97, 0),
    );
  return parts;
}

/** a shallow stone dish, set into the ground: the cat's food lies on it */
const dish = () => [
  cyl(0.3, 0.008, CLAY, 0, 0.004, 0, 0.3, 28),
  cyl(0.26, 0.009, CREAM, 0, 0.0045, 0, 0.26, 28),
  cyl(0.23, 0.01, CLAY, 0, 0.005, 0, 0.23, 28),
];
/** a low stone bowl of water */
const bowl = () => [
  lathe(
    [
      [0.23, -0.06],
      [0.225, 0.028],
      [0.2, 0.045],
      [0.175, 0.035],
      [0.15, 0.012],
    ],
    ...[paleStoneMat, 0, 0, 0, 28],
  ),
  cyl(0.17, 0.02, WATER, 0, 0.018, 0, 0.17, 28),
];

/** set the garden's own things on planet p @param {Planet} p
 * @param {import("three").MeshBasicMaterial} tile */
export function furnishCatYard(p, tile) {
  const roll = dice(73);
  for (const o of KERB_SIDES)
    place(p, kerbSide(o.long, roll), {
      ...{ x: o.x, z: o.z, round: o.turn, sunk: 0, reach: o.long / 2 + 1 },
      solids: [
        boxSolid(
          ...[-o.long / 2, -KERB.wide / 2, o.long / 2, KERB.wide / 2],
          ...[-1, KERB.high],
        ),
      ],
    });
  const stand = (
    /** @type {import("../core/cat-garden.js").Stood} */ at,
    /** @type {any[]} */ parts,
    /** @type {import("./bumps.js").Solid[]} */ solids,
  ) => place(p, parts, { x: at.x, z: at.z, round: at.turn, solids });
  stand(PLAN.banner, banner(), [roundSolid(0, 0, 0.1, -1, 2.75)]);
  stand(
    PLAN.awning,
    awning(),
    [-0.95, 0.95].map((x) => roundSolid(x, 0, 0.09, -1, 1.95)),
  );
  stand(PLAN.rug, rug(), [boxSolid(-0.92, -0.08, 0.92, 0.08, -1, 1.5)]);
  const h = PLAN.shelter.half + 0.1;
  place(p, shelter(tile, roll), {
    ...{ x: PLAN.shelter.x, z: PLAN.shelter.z, sunk: 0, light: 0.7 },
    solids: [boxSolid(-h, -h, h, h, -1, 1.4)],
  });
  for (const { x, z } of PLAN.dishes) place(p, dish(), { x, z, sunk: 0.002 });
  for (const { x, z } of PLAN.bowls) place(p, bowl(), { x, z, sunk: 0 });
}
