// @ts-check
// The grounds of a castle: an outer wall you can walk on, with towers and a gate,
// and inside it a garden court, a well, a small market and two quiet corners.
import * as THREE from "three";
import { CAT_PLANET, PLAN } from "../core/cat-garden.js";
import { boxSolid, roundSolid } from "./bumps.js";
import { furnishCatYard } from "./cat-yard.js";
import { tower } from "./castle.js";
import { dice, paintsFor } from "./decor.js";
import { barrels } from "./furniture.js";
import {
  box,
  ironMat,
  paint,
  paleStoneMat,
  stoneMat,
  timberMat,
  woodMat,
} from "./materials.js";
import { arch, column, finial, lantern, lathe, rod, set } from "./ornament.js";
import { CROSS, WALL, WELL, YARD } from "./paths.js";
import { place, polar } from "./place.js";
import { water } from "./pool.js";
import { roofTile, share, tiledRoof } from "./roof.js";
import { cyl, puff, slab, turn, turned } from "./solids.js";

/** @typedef {import("../core/planets.js").Planet} Planet */
/** @typedef {import("./bumps.js").Solid} Solid */
/** what the garden lends: a bench looking some way, and a new copy of some plant
 * @typedef {{ seat: (p: Planet, x: number, z: number, facing: number) => void,
 *   grown: (kind: "tree" | "low" | "bloom") => THREE.Object3D[],
 *   shapeOf: (parts: THREE.Object3D[], size: number) => Solid[] }} Tools */
const SIDES = 16,
  TURN = (Math.PI * 2) / SIDES,
  LONG = 9.2, // half the length of one side of the wall
  HIGH = 4.2,
  THICK = 1.2; // half of it

/** a long box in pieces, so that lamplight can fall off along it */
function stretch(
  /** @type {number} */ x0,
  /** @type {number} */ x1,
  /** @type {number} */ y0,
  /** @type {number} */ y1,
  /** @type {number} */ z0,
  /** @type {number} */ z1,
  m = stoneMat,
) {
  const n = (/** @type {number} */ v) => Math.max(1, Math.ceil(v / 1.6));
  const [w, h, d] = [x1 - x0, y1 - y0, z1 - z0];
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d)), m);
  o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return o;
}
/** what is on the wall from a to b: a parapet with teeth outside, a rail inside
 * @param {number} a @param {number} b @param {[number, number]} [gap] in the rail */
function wallTop(a, b, gap = [9, 9]) {
  /** @type {THREE.Mesh[]} */ const parts = [
      stretch(a, b, HIGH - 0.1, HIGH + 0.04, -THICK - 0.1, THICK + 0.1),
      stretch(a, b, HIGH, HIGH + 0.9, THICK - 0.4, THICK),
      stretch(a, b, 3.1, 3.3, -THICK - 0.08, THICK + 0.08, paleStoneMat),
    ],
    /** @type {Solid[]} */ solids = [
      boxSolid(a, THICK - 0.4, b, THICK, HIGH, HIGH + 1.4),
    ];
  for (let x = a + 1; x < b; x += 2.05)
    parts.push(
      box(1.05, 0.55, 0.4, stoneMat, x, HIGH + 1.17, THICK - 0.2),
      box(1.2, 0.1, 0.54, paleStoneMat, x, HIGH + 1.48, THICK - 0.2),
    );
  for (const [u, v] of [
    [a, gap[0]],
    [gap[1], b],
  ]) {
    if (v - u < 0.3) continue;
    parts.push(
      stretch(u, v, HIGH, HIGH + 0.5, -THICK, 0.26 - THICK),
      stretch(...[u, v, HIGH + 0.5, HIGH + 0.6], -THICK - 0.07, 0.33 - THICK),
    );
    solids.push(boxSolid(u, -THICK, v, 0.26 - THICK, HIGH, HIGH + 0.6));
  }
  return { parts, solids };
}
/** the face of a wall from a to b: a foot, piers, and a few stones that stand out */
function wallFace(
  /** @type {number} */ a,
  /** @type {number} */ b,
  /** @type {() => number} */ roll,
  /** @type {number[]} */ piers,
) {
  /** @type {THREE.Mesh[]} */ const parts = [
    stretch(a, b, -1, HIGH, -THICK, THICK),
    stretch(a, b, -1, 0.45, -THICK - 0.18, THICK + 0.18, paleStoneMat),
  ];
  for (const x of piers)
    for (const s of [-1, 1])
      parts.push(
        box(0.9, 2.6, 0.5, stoneMat, x, 1.3, s * (THICK + 0.2)),
        turn(
          box(1, 0.14, 0.72, paleStoneMat, x, 2.66, s * (THICK + 0.2)),
          s * 0.5,
        ),
      );
  for (let i = 0; i < (b - a) * 1.6; i++) {
    const [w, h] = [0.4 + roll() * 0.4, 0.24 + roll() * 0.12];
    const x = a + w + roll() * (b - a - 2 * w),
      y = 0.7 + roll() * 2.1,
      s = roll() < 0.5 ? -1 : 1;
    parts.push(
      box(w, h, 0.1, roll() < 0.5 ? paleStoneMat : stoneMat, x, y, s * THICK),
    );
  }
  return parts;
}
const STEPS = 14,
  RUN = 0.36,
  FIRST = -3.4; // where the stairs begin
/** stairs up the inside of the wall */
function stairs() {
  const [z0, z1] = [-THICK - 1.4, -THICK],
    end = FIRST + STEPS * RUN;
  /** @type {THREE.Mesh[]} */ const parts = [],
    /** @type {Solid[]} */ solids = [];
  for (let k = 0; k <= STEPS; k++) {
    const x = FIRST + k * RUN,
      far = k < STEPS ? x + RUN : end + 1.5,
      top = (Math.min(STEPS, k + 1) * HIGH) / STEPS;
    parts.push(
      stretch(x, far, -1, top - 0.06, z0, z1),
      stretch(x - 0.05, far, top - 0.06, top, z0 - 0.05, z1, paleStoneMat),
    );
    solids.push(boxSolid(x, z0, far, z1, -1, top));
  }
  const at = (/** @type {number} */ k) =>
    /** @type {const} */ ([
      ...[FIRST + (k + 0.5) * RUN, ((k + 1) * HIGH) / STEPS, z0 + 0.1],
    ]);
  for (let k = 0; k < STEPS; k += 2) {
    const [x, y, z] = at(k);
    parts.push(cyl(0.025, 0.95, ironMat, x, y + 0.47, z, 0.025, 6));
  }
  /** @type {[number, number, number][]} */ const rail = [0, STEPS - 1].map(
    (k) => [at(k)[0], at(k)[1] + 0.95, at(k)[2]],
  );
  rail.push([end + 1.4, HIGH + 0.95, z0 + 0.1]);
  parts.push(rod([rail[0], rail[1]], 0.035, ironMat, 2));
  parts.push(rod([rail[1], rail[2]], 0.035, ironMat, 2));
  parts.push(
    cyl(0.025, 0.95, ironMat, end + 1.4, HIGH + 0.47, z0 + 0.1),
    rod(
      [
        [end + 1.4, HIGH + 0.95, z0 + 0.1],
        [end + 1.4, HIGH + 0.95, z1],
      ],
      ...[0.035, ironMat, 2],
    ),
  );
  solids.push(boxSolid(end + 1.36, z0, end + 1.5, z1, HIGH, HIGH + 0.95));
  return { parts, solids };
}
const GATE = 2.3; // half as wide as the way through
/** the side of the wall with the gate in it */
function gate(/** @type {() => number} */ roll) {
  const { parts, solids } = wallTop(-LONG, LONG);
  // the wall round an arched way through
  /** @type {[number, number][]} */ const outline = [
    ...[-3, -GATE].map((x) => /** @type {[number, number]} */ ([x, -1])),
  ];
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI * (1 - i / 14);
    outline.push([GATE * Math.cos(a), 2.4 + 1.2 * Math.sin(a)]);
  }
  outline.push([GATE, -1], [3, -1], [3, HIGH], [-3, HIGH]);
  parts.push(slab(outline, 2 * THICK, stoneMat));
  for (const s of [-1, 1]) {
    parts.push(...wallFace(...sorted(s * 3, s * LONG), roll, []));
    parts.push(
      ...set(
        arch({ wide: 2 * GATE, rise: 1.2, thick: 0.42, n: 15 }),
        ...[0, 2.4, s * THICK],
      ),
    );
    solids.push(
      boxSolid(...pair(s * GATE, s * LONG, -THICK, THICK), -1, HIGH + 0.04),
    );
  }
  solids.push(boxSolid(-GATE, -THICK, GATE, THICK, 3.5, HIGH + 0.04));
  // the foot of a portcullis
  for (let x = -2; x <= 2; x += 0.5)
    parts.push(
      box(0.08, 1.1, 0.08, ironMat, x, 3.4, 0),
      turn(cyl(0, 0.16, ironMat, x, 2.78, 0, 0.06, 4), Math.PI),
    );
  parts.push(box(4.4, 0.08, 0.08, ironMat, 0, 3.1, 0));
  return { parts, solids };
}
const sorted = (/** @type {number} */ a, /** @type {number} */ b) =>
  /** @type {[number, number]} */ (a < b ? [a, b] : [b, a]);
const pair = (
  /** @type {number} */ x0,
  /** @type {number} */ x1,
  /** @type {number} */ z0,
  /** @type {number} */ z1,
) =>
  /** @type {[number, number, number, number]} */ ([
    ...[Math.min(x0, x1), z0, Math.max(x0, x1), z1],
  ]);

/** the outer wall, its towers and the stairs up to it
 * @param {Planet} p @param {THREE.MeshBasicMaterial} tile @param {() => number} roll */
function ringWall(p, tile, roll) {
  const watch = (
    /** @type {number} */ x,
    /** @type {number} */ z,
    /** @type {number} */ round,
    /** @type {[number, number, number]} */ size,
  ) => {
    /** @type {THREE.Mesh[]} */ const parts = [],
      /** @type {Solid[]} */ solids = [];
    const pillar = (/** @type {import("./bumps.js").Round} */ ...o) => {
      const one = roundSolid(...o);
      solids.push(one);
      return one;
    };
    const part = /** @type {any} */ ({
      ...{ roll, tile, floors: 1, pillar },
      put: (/** @type {THREE.Mesh[]} */ ...o) => parts.push(...o),
    });
    tower(part, 0, 0, ...size);
    place(p, parts, { x, z, round, solids, sunk: 0, reach: 3 });
  };
  for (let i = 0; i < SIDES; i++) {
    const a = i * TURN,
      [x, z] = polar(a, WALL),
      round = Math.atan2(x, z),
      climbs = i === 1 || i === SIDES - 1,
      end = FIRST + STEPS * RUN;
    const { parts, solids } = i
      ? wallTop(-LONG, LONG, climbs ? [end, end + 1.4] : undefined)
      : gate(roll);
    if (i) {
      parts.push(...wallFace(-LONG, LONG, roll, climbs ? [] : [-4.6, 0, 4.6]));
      solids.push(boxSolid(-LONG, -THICK, LONG, THICK, -1, HIGH + 0.04));
    }
    if (climbs) {
      const up = stairs();
      parts.push(...up.parts);
      solids.push(...up.solids);
    }
    // where two sides overlap one is a hair higher, so they do not flicker
    place(p, parts, { x, z, round, solids, sunk: (i % 2) * 0.012, reach: 10 });
    if (i % 2 === 0) continue;
    const [u, v] = polar(a + TURN / 2, WALL / Math.cos(TURN / 2) + 1.7);
    watch(u, v, Math.atan2(u, v), [7 + (i % 3), 5.4, 1.75]);
  }
  for (const s of [-1, 1]) watch(s * 5.1, WALL + 1.9, 0, [8.6, 6.6, 1.9]);
}

/** a cone you slide off, as solids @returns {Solid[]} */
const slippery = (
  /** @type {number} */ y,
  /** @type {number} */ r,
  /** @type {number} */ h,
) =>
  Array.from({ length: 6 }, (_, i) => {
    const o = roundSolid(
      ...[0, 0, r * share((i + 0.5) / 6), y + (h * i) / 6],
      y + (h * (i + 1)) / 6,
    );
    o.slip = true;
    return o;
  });

/** the village well: a stone ring under a little roof, with a bucket on a rope */
function well(
  /** @type {THREE.MeshBasicMaterial} */ tile,
  /** @type {() => number} */ roll,
) {
  const roof = { x: 0, y: 2.5, z: 0, r: 1.75, h: 1.3, rows: 5 };
  return [
    lathe(
      [
        [1.2, -0.4],
        [1.18, 0.14],
        [1.0, 0.2],
        [0.98, 0.72],
        [1.1, 0.78],
        [1.08, 0.92],
        [0.74, 0.92],
        [0.72, -0.2],
      ],
      ...[stoneMat, 0, 0, 0, 28],
    ),
    cyl(0.74, 0.04, paint(0x14242c), 0, 0.42, 0, 0.74, 24),
    ...[-1, 1].flatMap((s) => [
      box(0.14, 2.6, 0.14, timberMat, s * 1.0, 1.3, 0),
      turn(box(0.1, 0.7, 0.1, timberMat, s * 0.82, 2.2, 0), 0, 0, s * 0.7),
    ]),
    turn(cyl(0.09, 2.1, woodMat, 0, 1.75, 0, 0.09, 10), 0, 0, Math.PI / 2),
    turn(cyl(0.13, 0.5, paint(0xb59a6a), 0, 1.75, 0), 0, 0, Math.PI / 2),
    cyl(0.012, 0.55, paint(0xb59a6a), 0, 1.4, 0.1, 0.012, 5),
    cyl(0.17, 0.28, woodMat, 0, 1.0, 0.1, 0.13, 12),
    ...[0.93, 1.08].map((y) => cyl(0.178, 0.03, ironMat, 0, y, 0.1, 0.17, 12)),
    ...tiledRoof({ ...roof, sides: 4, turned: Math.PI / 4 }, tile, roll),
    finial(0.4, ironMat, 0, 3.78, 0),
  ];
}
const FRUIT = [0xa8372c, 0xc9892f, 0x7f9a3c, 0x7a3a5c].map((c) => paint(c));
const CRUST = paint(0x96683c);
/** what a stall sells: loaves, fruit or cloth */
function goods(
  /** @type {number} */ kind,
  /** @type {import("./decor.js").Paints} */ { main, pale },
  /** @type {() => number} */ roll,
) {
  return [-0.85, 0, 0.85].flatMap((x, i) => {
    if (kind === 0)
      return [0, 1, 2, 3].map((k) =>
        turn(
          puff(0.42, 0.2, 0.2, CRUST, x, 1.05 + (k > 2 ? 0.15 : 0), k * 0.2),
          ...[0, 0.3 * roll(), 0],
        ),
      );
    if (kind === 1) {
      const m = FRUIT[(i + Math.floor(roll() * 4)) % 4];
      return [
        box(0.72, 0.16, 0.66, woodMat, x, 1.03, 0.2),
        ...Array.from({ length: 12 }, (_, k) =>
          puff(
            ...[0.17, 0.17, 0.17, m, x - 0.24 + (k % 4) * 0.16],
            ...[1.14 + roll() * 0.03, Math.floor(k / 4) * 0.19],
          ),
        ),
      ];
    }
    return [0, 1, 2].map((k) =>
      turn(
        cyl(
          ...[
            0.1,
            0.62,
            (i + k) % 2 ? main : pale,
            x,
            1.05 + (k > 1 ? 0.17 : 0),
          ],
          ...[0.1 + (k % 2) * 0.22, 0.1, 12],
        ),
        ...[0, 0, Math.PI / 2],
      ),
    );
  });
}
/** a market stall under a striped awning, its front to +z */
function stall(
  /** @type {number} */ kind,
  /** @type {import("./decor.js").Paints} */ cloth,
  /** @type {() => number} */ roll,
) {
  const parts = [
    box(2.8, 0.08, 1.0, woodMat, 0, 0.92, 0.15),
    box(2.7, 0.8, 0.06, timberMat, 0, 0.5, 0.58),
    ...[-1.2, -0.6, 0, 0.6, 1.2].map((x) =>
      box(0.07, 0.86, 0.05, woodMat, x, 0.45, 0.63),
    ),
    ...goods(kind, cloth, roll),
    ...set(barrels(), 0, 0, -1.3),
    ...set(lantern(0.8), 0, 2.05, 0.2),
  ];
  for (const x of [-1.42, 1.42])
    parts.push(
      turned(0.07, 2.35, woodMat, x, 0, 0.72),
      turned(0.07, 2.9, woodMat, x, 0, -0.8),
    );
  // the awning sags a little, and hangs over in front in scallops
  for (let i = 0; i < 9; i++) {
    const x = -1.52 + i * 0.38,
      m = i % 2 ? cloth.pale : cloth.main;
    parts.push(
      turn(box(0.38, 0.03, 2.05, m, x, 2.6, 0.02), 0.32),
      box(0.37, 0.2, 0.03, m, x, 2.18, 1.0),
      turn(cyl(0.185, 0.03, m, x, 2.08, 1.0, 0.185, 14), Math.PI / 2),
    );
  }
  return parts;
}
const STALL_SOLIDS = () => [
  boxSolid(-1.45, -0.4, 1.45, 0.68, -1, 0.96),
  boxSolid(-0.8, -1.75, 0.85, -0.85, -1, 0.8),
  ...[-1.42, 1.42].flatMap((x) => [
    roundSolid(x, 0.72, 0.08, -1, 2.4),
    roundSolid(x, -0.8, 0.08, -1, 2.9),
  ]),
];
/** a long table with a bench on each side */
function feast(/** @type {Planet} */ p, x = 0, z = 0) {
  place(
    p,
    [
      box(3.6, 0.09, 0.95, woodMat, 0, 0.92, 0),
      ...[-1.4, 1.4].flatMap((u) => [
        box(0.12, 0.9, 0.7, timberMat, u, 0.45, 0),
        box(0.2, 0.1, 0.95, timberMat, u, 0.05, 0),
      ]),
      box(2.7, 0.1, 0.12, timberMat, 0, 0.3, 0),
      ...[-1.1, 0.2, 1.2].flatMap((u, i) => [
        cyl(0.09, 0.2, woodMat, u, 1.06, 0.2 - i * 0.2, 0.08, 12),
        cyl(0.095, 0.02, ironMat, u, 1.1, 0.2 - i * 0.2, 0.095, 12),
      ]),
      puff(0.5, 0.22, 0.26, CRUST, -0.4, 1.06, 0),
      ...set(lantern(0.6), 0.7, 0.98, 0),
    ],
    { x, z, solids: [boxSolid(-1.8, -0.48, 1.8, 0.48, -1, 0.97)] },
  );
  for (const s of [-1, 1])
    place(
      p,
      [
        box(3.3, 0.1, 0.62, woodMat, 0, 0.55, 0),
        ...[-1.3, 1.3].map((u) => box(0.12, 0.52, 0.52, timberMat, u, 0.26, 0)),
      ],
      {
        ...{ x, z: z + s * 1.1, round: s > 0 ? Math.PI : 0 },
        seat: { x: 0, z: 0, y: 0.6 },
        solids: [boxSolid(-1.65, -0.31, 1.65, 0.31, -1, 0.6)],
      },
    );
}

/** the summer house in the eastern corner */
function summerHouse(
  /** @type {THREE.MeshBasicMaterial} */ tile,
  /** @type {() => number} */ roll,
) {
  const R = 3.7,
    posts = Array.from({ length: 6 }, (_, i) =>
      polar((i + 0.5) * (Math.PI / 3), R),
    );
  const roof = { x: 0, y: 3.5, z: 0, r: R + 0.9, h: 3.4, rows: 9 };
  const parts = [
    cyl(R + 0.5, 0.3, paleStoneMat, 0, 0, 0, R + 0.7, 36),
    ...posts.flatMap(([x, z]) => column(0.16, 3.2, paleStoneMat, x, 0.12, z)),
    cyl(R + 0.35, 0.26, timberMat, 0, 3.4, 0, R + 0.35, 6),
    ...tiledRoof({ ...roof, sides: 6, turned: Math.PI / 6 }, tile, roll),
    finial(0.9, ironMat, 0, 6.85, 0),
    ...set(lantern(1.1), 0, 2.5, 0),
    cyl(0.62, 0.07, woodMat, 0, 0.92, 0, 0.62, 28),
    turned(0.14, 0.76, woodMat, 0, 0.14, 0),
  ];
  const solids = [
    roundSolid(0, 0, R + 0.5, -1, 0.15),
    roundSolid(0, 0, 0.6, -1, 0.96),
    ...posts.map(([x, z]) => roundSolid(x, z, 0.2, -1, 3.4)),
    ...slippery(3.5, R + 0.8, 3.4),
  ];
  return { parts, solids };
}
/** the pond in the western corner @param {Planet} p @param {Tools} tools */
function pond(p, { seat, grown }) {
  const { x, z, r } = PLAN.pond;
  place(
    p,
    [
      lathe(
        [
          [r + 0.5, -0.5],
          [r + 0.46, 0.14],
          [r + 0.36, 0.2],
          [r + 0.04, 0.2],
          [r - 0.02, 0.14],
          [r - 0.02, -0.3],
        ],
        ...[paleStoneMat, 0, 0, 0, 40],
      ),
    ],
    {
      ...{ x, z, sunk: 0, reach: 4 },
      solids: [roundSolid(0, 0, r + 0.45, -1, 0.12)],
    },
  );
  water(p, { x, z, r, high: 0.13, foot: -9 });
  for (const a of [0.5, 2.6, 4.4]) {
    const [u, v] = polar(a, r + 1.0);
    place(p, grown("low"), { x: x + u, z: z + v, size: 1.2 });
    const [s, t] = polar(a + 0.5, r + 0.9);
    place(p, grown("bloom"), { x: x + s, z: z + t });
  }
  for (const o of PLAN.benches) seat(p, o.x, o.z, o.turn);
}

/** a tree, as solid as it looks @param {Planet} p @param {Tools} tools
 * @param {{ x: number, z: number, size: number, round: number }} o */
function tree(p, tools, o) {
  const parts = tools.grown("tree");
  place(p, parts, { ...o, solids: tools.shapeOf(parts, o.size) });
}
/** flower beds with a stone edge on both sides of the way in
 * @param {Planet} p @param {Tools} tools */
function beds(p, tools) {
  const { grown } = tools;
  for (const s of [-1, 1])
    for (const [far, z, w, d] of [
      [9.9, 18.7, 5, 1.7],
      [11.7, 32.3, 3.9, 3.4],
    ]) {
      const x = s * far;
      /** @type {THREE.Mesh[]} */ const edge = [];
      for (const t of [-1, 1])
        edge.push(
          stretch(-w, w, -0.4, 0.24, ...sorted(t * d, t * (d - 0.24))),
          stretch(...sorted(t * w, t * (w - 0.24)), -0.4, 0.24, -d, d),
          ...[-1, 1].map((u) =>
            box(0.42, 0.5, 0.42, paleStoneMat, u * w, 0.12, t * d),
          ),
        );
      place(p, edge, { x, z, reach: 6 });
      const rows = d > 2 ? 4 : 2;
      for (let i = 0; i < 6; i++)
        for (let k = 0; k < rows; k++) {
          const at = {
            x: x - w + 1 + (i * (2 * w - 2)) / 5,
            z: z - d + 0.8 + (k * (2 * d - 1.6)) / (rows - 1),
          };
          if (d > 2 && i > 1 && i < 4 && k > 0 && k < 3) continue;
          place(p, grown((i + k) % 3 ? "bloom" : "low"), { ...at, round: i });
        }
      if (d > 2) tree(p, tools, { x, z, size: 1.05, round: s });
    }
}

/** everything round the castle on planet p @param {Planet} p @param {number} hue @param {Tools} tools */
export function furnishCourt(p, hue, tools) {
  const roll = dice(p.i * 31 + 5),
    tile = roofTile(hue),
    { main, pale } = paintsFor(hue);
  ringWall(p, tile, roll);
  beds(p, tools);
  place(p, well(tile, roll), {
    ...{ x: -WELL.x, z: CROSS, round: 0.3 },
    solids: [roundSolid(0, 0, 1.12, -1, 0.92), ...slippery(2.5, 1.25, 1.3)],
  });
  // off the paving round the well
  tools.seat(p, -WELL.x - 1.4, CROSS + 4.7, Math.PI);
  tools.seat(p, -WELL.x + 0.8, CROSS - 4.7, 0);
  [
    [-2, -5.2, 0],
    [2, -5.2, 0],
    [-2, 5.4, Math.PI],
    [2, 5.4, Math.PI],
  ].forEach(([x, z, round], i) =>
    place(p, stall(i % 3, { main, pale }, roll), {
      ...{ x: WELL.x + x, z: CROSS + z, round, reach: 3, light: 2.1 },
      solids: STALL_SOLIDS(),
    }),
  );
  feast(p, WELL.x, CROSS + 2.55);
  const house = summerHouse(tile, roll);
  place(p, house.parts, {
    ...{ x: YARD.x, z: YARD.z, sunk: 0, reach: 6, light: 2.6 },
    solids: house.solids,
  });
  // the fourth side is where the path comes in
  for (const a of [0, 1, 3]) {
    const t = (a + 0.5) * (Math.PI / 2) + 0.26,
      [x, z] = polar(t, 2.45);
    tools.seat(p, YARD.x + x, YARD.z + z, Math.atan2(-x, -z));
  }
  pond(p, tools);
  const cats = p.i === CAT_PLANET;
  for (const s of [-1, 1]) {
    const spots = [
      [14.5, -13],
      [31.5, -13.5],
      [33, -21],
      [15.5, -31.5],
      [22, -33],
    ].map(([x, z]) => ({ x: s * x, z }));
    // three of them stand inside the cat's garden, where there is room
    if (cats && s < 0) spots.splice(0, 3, ...PLAN.trees);
    for (const { x, z } of spots)
      tree(p, tools, { x, z, size: 1 + roll() * 0.35, round: roll() * 6 });
  }
  if (cats) furnishCatYard(p, tile);
}
