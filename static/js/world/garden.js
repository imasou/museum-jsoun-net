// @ts-check
// What stands on the planets: paths, lamp posts, seats, a pool, a fire, the
// launchers, and the woods round the back.
import * as THREE from "three";
import { MODULES } from "../../data.js";
import { later } from "../core/later.js";
import {
  HOME,
  PLANETS,
  dirAt,
  frameAt,
  planAt,
  roundTrip,
  surface,
  trackDir,
  turnBy,
} from "../core/planets.js";
import { makeMask } from "../grass/mask.js";
import { boxSolid, roundSolid } from "./bumps.js";
import { gateLamps } from "./castle.js";
import { furnishCourt } from "./courtyard.js";
import { dice } from "./decor.js";
import { blaze, smoke } from "./fire.js";
import {
  boulder,
  bush,
  fern,
  firTree,
  flower,
  leafyTree,
  log,
  toadstool,
} from "./foliage.js";
import { layLand } from "./land.js";
import { padParts, pads } from "./launch.js";
import { DARK, shine } from "./lamps.js";
import {
  bakedMat,
  box,
  ironMat,
  paint,
  paleStoneMat,
  rockMat,
  stoneMat,
  woodMat,
} from "./materials.js";
import { bake, merge } from "./merge.js";
import {
  column,
  finial,
  knob,
  lampPost,
  lathe,
  rod,
  scroll,
  set,
} from "./ornament.js";
import {
  ASIDE,
  CASTLE_POSTS,
  COURT,
  HOME_POSTS,
  HOMEWARD,
  LANDING,
  PADS,
  PAD_SPOTS,
  RING,
  WALL,
  fromPath,
  pathsOf,
} from "./paths.js";
import { anywhere, footing, outside, place, polar, worlds } from "./place.js";
import { water, waterfall } from "./pool.js";
import { signsFor } from "./signs.js";
import { cyl, mesh, turn } from "./solids.js";
import { PLACES, clearOfTrack, furnishTrack, layTrack } from "./track.js";
import { drift } from "./wilds.js";
import { plantWillow } from "./willow.js";

/** @typedef {import("../core/planets.js").Planet} Planet */
const roll = dice(41),
  TAU = Math.PI * 2;
const between = (/** @type {number} */ a, /** @type {number} */ b) =>
  a + (b - a) * roll();
const pick = (/** @type {any[]} */ list) =>
  list[Math.floor(roll() * list.length)];
const STONES = [0xa0968a, 0x948b80, 0xaca294, 0x8a8278].map(
  (c) => new THREE.Color(c),
);

// ---- paths -----------------------------------------------------------------------------
const SIZE = 0.6, // of a cobble
  SIDES = 10,
  /** each ring of a stone: how wide, how high, how far its light leans out, its shade */
  RINGS = [
    [1.04, -0.02, 3, 0.4],
    [0.9, 0.75, 1.6, 0.85],
    [0.62, 1, 0.4, 1.06],
  ];
/** one uneven cobble with a rounded top, flat on the ground at (x, z) of the plan */
function cobble(
  /** @type {Planet} */ p,
  /** @type {number} */ x,
  /** @type {number} */ z,
  /** @type {{ position: number[], normal: number[], color: number[], index: number[] }} */ to,
) {
  const at = surface(p, x, z),
    { q } = frameAt(...at, p),
    first = to.position.length / 3,
    start = roll() * TAU,
    tone = pick(STONES),
    high = between(0.05, 0.09),
    [long, wide] = [between(0.5, 0.6), between(0.42, 0.5)];
  const lumps = Array.from({ length: SIDES }, () => between(0.9, 1.06));
  const put = (
    /** @type {number} */ k,
    /** @type {number[]} */ [r, y, tilt, shade],
  ) => {
    const a = (k / SIDES) * TAU,
      [u, v] = [Math.cos(a) * long, Math.sin(a) * wide];
    const [dx, dz] = [
        u * Math.cos(start) - v * Math.sin(start),
        u * Math.sin(start) + v * Math.cos(start),
      ],
      s = SIZE * r * lumps[k % SIDES];
    const corner = turnBy(q, [dx * s, y * high, dz * s]),
      n = Math.hypot(dx * tilt, 1, dz * tilt);
    to.position.push(...corner.map((c, i) => c + at[i]));
    to.normal.push(...turnBy(q, [(dx * tilt) / n, 1 / n, (dz * tilt) / n]));
    to.color.push(tone.r * shade, tone.g * shade, tone.b * shade);
  };
  for (let k = 0; k < SIDES; k++) for (const o of RINGS) put(k, o);
  put(0, [0, 1.05, 0, 1.06]);
  for (let k = 0; k < SIDES; k++) {
    const [a, b] = [first + k * 3, first + ((k + 1) % SIDES) * 3];
    to.index.push(a, a + 1, b, b, a + 1, b + 1);
    to.index.push(a + 1, a + 2, b + 1, b + 1, a + 2, b + 2);
    to.index.push(a + 2, first + SIDES * 3, b + 2);
  }
}
/** the paths of a planet, the grass showing between the stones */
function layPaths(/** @type {Planet} */ p) {
  const to = { position: [], normal: [], color: [], index: [] },
    list = pathsOf(p.i),
    far = Math.max(...list.map((s) => Math.max(s.z0, s.z1, s.x0, s.x1) + s.r));
  const n = Math.ceil(far / SIZE) + 1;
  for (let j = -n * 1.2; j < n * 1.2; j++)
    for (let i = -n; i < n; i++) {
      const x =
          (i + (Math.abs(Math.floor(j)) % 2) / 2 + between(-0.12, 0.12)) * SIZE,
        z = (Math.floor(j) * 0.87 + between(-0.12, 0.12)) * SIZE;
      // not through the halls
      if (p.i && Math.abs(x) < 29 && z > -8 && z < 12.2) continue;
      if (fromPath(p.i, x, z, true) < -0.22) cobble(p, x, z, to);
    }
  const { index, ...corners } = to,
    geo = new THREE.BufferGeometry();
  for (const [name, all] of Object.entries(corners))
    geo.setAttribute(name, new THREE.Float32BufferAttribute(all, 3));
  geo.setIndex(index);
  return mesh(geo, paint(0xffffff, "stone"));
}

// ---- things ------------------------------------------------------------------------------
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

/** a bench at (x, z), looking `round` */
const seat = (
  /** @type {Planet} */ p,
  /** @type {number} */ x,
  /** @type {number} */ z,
  /** @type {number} */ facing,
) =>
  place(p, bench(), {
    ...{ x, z, round: facing, size: 1.42, seat: { x: 0, z: 0.1, y: 0.65 } },
    solids: [
      boxSolid(-1.38, -0.33, 1.38, 0.36, -1, 0.65),
      boxSolid(-1.38, -0.61, 1.38, -0.33, -1, 1.36),
    ],
  });
const campfire = () => [
  ...Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * TAU;
    const stone = boulder(0.26, roll);
    stone.position.set(0.78 * Math.cos(a), 0.07, 0.78 * Math.sin(a));
    return turn(stone, 0, i, 0);
  }),
  ...[0, 1, 2, 3].flatMap((i) =>
    set(log(0.08, 1.0), 0, 0.09 + i * 0.05, 0, i * 0.8),
  ),
  ...blaze(0.55, 1.35, 0, 0.1, 0),
  ...smoke(0.32, 6, 0, 1.0, 0, 14),
];
const POOL = 2.7,
  RIM = 0.4,
  BOWL = 0.95,
  BOWL_AT = 1.34;
/** an open basin you can step into, sunk well into the ground, with a bowl on a
 * pillar in the middle that the water runs over */
const basin = () => [
  lathe(
    [
      [POOL + 0.75, -1.2],
      [POOL + 0.72, 0.06],
      [POOL + 0.32, 0.1],
      [POOL + 0.2, 0.16],
      [POOL + 0.18, RIM - 0.12],
      [POOL + 0.3, RIM - 0.06],
      [POOL + 0.28, RIM],
      [POOL - 0.1, RIM + 0.01],
      [POOL - 0.16, RIM - 0.06],
      [POOL - 0.14, -0.3],
    ],
    ...[paleStoneMat, 0, 0, 0, 48],
  ),
  cyl(POOL, 0.06, rockMat, 0, -0.02, 0, POOL, 40),
  lathe(
    [
      [0.5, -0.02],
      [0.46, 0.16],
      [0.3, 0.24],
      [0.17, 0.5],
      [0.24, 0.72],
      [0.17, 0.92],
      [0.4, 1.06],
      [0.86, 1.2],
      [BOWL, BOWL_AT + 0.02],
      [BOWL - 0.07, BOWL_AT + 0.02],
      [0.7, BOWL_AT - 0.09],
      [0.16, BOWL_AT - 0.1],
      [0.13, BOWL_AT + 0.2],
      [0.2, BOWL_AT + 0.27],
      [0, BOWL_AT + 0.34],
    ],
    ...[paleStoneMat, 0, 0, 0, 32],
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

/** a board on two posts, looking `round`
 * @param {Planet} p @param {number} x @param {number} z @param {number} facing
 * @param {{ name: string, hue: number }} what */
function notice(p, x, z, facing, { name, hue }) {
  const legs = [-1.45, 1.45].flatMap((s) => [
    ...column(0.09, 2.0, paleStoneMat, s, 0, 0, { twist: 1 }),
    finial(0.35, ironMat, s, 2.0, 0),
  ]);
  place(p, [...legs, box(2.9, 0.1, 0.14, ironMat, 0, 1.25, 0)], {
    ...{ x, z, round: facing, reach: 2 },
    solids: [boxSolid(-1.55, -0.12, 1.55, 0.12, -1, 2)],
  });
  const board = signsFor({ name, hue, weeks: [] })(0, 2.8, 0, 1.55, 0),
    hold = new THREE.Group(),
    { at, q } = footing(p, x, z, facing);
  hold.add(board);
  hold.position.fromArray(at);
  hold.quaternion.fromArray(q);
  worlds[p.i].add(hold);
}
/** a launcher from one planet to another @param {Planet} p @param {number} x @param {number} z
 * @param {Planet} other @param {{ x: number, z: number }} land where you come down @param {string} name */
function launcher(p, x, z, other, land, name) {
  const [tx, ty, tz] = surface(other, land.x, land.z),
    at = surface(p, x, z);
  place(p, padParts(), {
    ...{ x, z, sunk: 0 },
    solids: [roundSolid(0, 0, 1.6, -1, 0.1)],
  });
  pads.push({
    ...{ planet: p.i, at, name },
    to: { planet: other.i, x: tx, y: ty, z: tz },
  });
}

// ---- where it all goes -----------------------------------------------------------------
const POST_LIGHT = 3;
const post = (/** @type {Planet} */ p, /** @type {number[]} */ [x, z]) =>
  place(p, lampPost(POST_LIGHT, stoneMat), {
    ...{ x, z, light: POST_LIGHT },
    solids: [roundSolid(0, 0, 0.2, -1, 3.4)],
  });
/** looking from (x, z) of the plan at (tx, tz): how far a thing that faces +z is turned */
const towards = (
  /** @type {number} */ x,
  /** @type {number} */ z,
  /** @type {number} */ tx,
  /** @type {number} */ tz,
) => Math.atan2(tx - x, tz - z);

/** the fountain, and the benches round it */
function furnishFountain() {
  place(HOME, basin(), {
    ...{ x: -ASIDE, z: COURT, reach: 4, sunk: 0 },
    solids: [
      roundSolid(0, 0, 0.25, -1, 1.6),
      ...Array.from({ length: 30 }, (_, i) => {
        const a = (i / 30) * TAU;
        return roundSolid(
          ...[(POOL + 0.08) * Math.cos(a), (POOL + 0.08) * Math.sin(a), 0.22],
          ...[-1, RIM],
        );
      }),
    ],
  });
  water(HOME, {
    x: -ASIDE,
    z: COURT,
    r: POOL - 0.1,
    high: RIM - 0.1,
    foam: 1.12,
  });
  water(HOME, {
    x: -ASIDE,
    z: COURT,
    r: BOWL - 0.03,
    high: BOWL_AT,
    foam: 0.2,
  });
  waterfall(HOME, {
    x: -ASIDE,
    z: COURT,
    r: BOWL,
    from: BOWL_AT,
    to: RIM - 0.1,
  });
  for (const a of [0.75, TAU / 4, TAU / 2 - 0.75]) {
    const [x, z] = [-ASIDE - 4.75 * Math.sin(a), COURT + 4.75 * Math.cos(a)];
    seat(HOME, x, z, towards(x, z, -ASIDE, COURT));
  }
}
function furnishHome() {
  for (const spot of HOME_POSTS) post(HOME, spot);
  // the fountain to the west, the fire to the east
  furnishFountain();
  place(HOME, campfire(), {
    ...{ x: ASIDE, z: COURT },
    solids: [roundSolid(0, 0, 0.95, -1, 0.5)],
  });
  outside[0].lamps.push(fireLight());
  for (const a of [0.7, TAU / 4, TAU / 2 - 0.7]) {
    const [x, z] = [ASIDE + 2.7 * Math.sin(a), COURT + 2.7 * Math.cos(a)];
    place(HOME, set(log(0.27, 2.2), 0, 0.27, 0), {
      ...{
        x,
        z,
        round: towards(x, z, ASIDE, COURT),
        seat: { x: 0, z: 0, y: 0.53 },
      },
      solids: [boxSolid(-1.1, -0.27, 1.1, 0.27, -1, 0.53)],
    });
  }
  // at the back of the tree, looking up at it
  for (const a of [1.9, 2.6, -2.6, -1.9]) {
    const [x, z] = polar(a, RING + 2);
    seat(HOME, x, z, towards(x, z, 0, 0));
  }
  MODULES.forEach((module, b) => {
    const { a, at } = PAD_SPOTS[b],
      sign = polar(a, PADS + 2.9);
    launcher(
      ...[HOME, at[0], at[1], PLANETS[b + 1]],
      { x: 0, z: LANDING },
      module.name,
    );
    notice(HOME, sign[0], sign[1], towards(...sign, 0, 0), module);
  });
}
function fireLight() {
  const { at, up } = footing(HOME, ASIDE, COURT);
  const [x, y, z] = at.map((v, k) => v + up[k] * 0.9);
  return { x, y, z, power: 3.2 };
}
function furnishCastle(/** @type {Planet} */ p) {
  for (const spot of CASTLE_POSTS) post(p, spot);
  furnishCourt(p, MODULES[p.i - 1].hue ?? 0, {
    seat,
    grown: (kind) => copy(kinds[kind]),
  });
  launcher(
    ...[p, HOMEWARD.x, HOMEWARD.z, HOME],
    { x: 0, z: 30 },
    "the great willow",
  );
  notice(p, HOMEWARD.x + 2.6, HOMEWARD.z, -Math.PI / 2, {
    ...{ name: "the great willow", hue: 0.5 },
  });
  const top = p.y + p.h;
  for (const { x, y, z, power } of gateLamps())
    outside[p.i].lamps.push({ x: x + p.x, y: y + top, z: z + p.z, power });
}

/** a few of each plant, used many times over, turned and sized differently */
const kinds = {
  tree: Array.from({ length: 6 }, () => leafyTree(roll)),
  fir: Array.from({ length: 5 }, () => firTree(roll)),
  low: [
    ...Array.from({ length: 5 }, () => [fern(roll, 0.9)]),
    ...Array.from({ length: 6 }, (_, i) => bush(0.6, roll, 0, 0.36, 0, i)),
  ],
  bloom: Array.from({ length: 6 }, flowers),
  cap: Array.from({ length: 4 }, mushrooms),
  drift: [0, 1, 5, 6, 7].map((kind) => drift(roll, kind)),
  rock: Array.from({ length: 6 }, () => [boulder(1, roll)]),
};
/** one of these again */
const copy = (/** @type {THREE.Object3D[][]} */ list) =>
  pick(list).map((/** @type {THREE.Object3D} */ o) => o.clone());

/** what is wild on a planet keeps off the paths, the castle and the view
 * @param {Planet} p @returns {(x: number, z: number, r: number) => boolean} */
function clearing(p) {
  /** @type {[number[], number][]} */ const taken = [];
  return (x, z, r) => {
    if (fromPath(p.i, x, z) < r + 0.4) return false;
    if (p.i && Math.hypot(x, z) < WALL + 3.5 + r) return false;
    if (!p.i && Math.hypot(x, z) < (r > 1 ? 31 : 4)) return false;
    if (!p.i && Math.abs(x) < 20 + r && z > 20 && z < 52 && r > 1) return false;
    const way = dirAt(p, x, z);
    if (!clearOfTrack(p, way, r)) return false;
    const d = way.map((v) => v * p.r);
    if (
      taken.some(
        ([o, wide]) =>
          Math.hypot(d[0] - o[0], d[1] - o[1], d[2] - o[2]) < wide + r,
      )
    )
      return false;
    taken.push([d, r]);
    return true;
  };
}
/** scatter `n` things over a planet, `r` metres clear of each other */
function scatter(
  /** @type {Planet} */ p,
  /** @type {ReturnType<typeof clearing>} */ free,
  /** @type {number} */ n,
  /** @type {number} */ r,
  /** @type {(x: number, z: number) => void} */ put,
) {
  for (let i = 0, left = n; left && i < n * 12; i++) {
    const [x, z] = anywhere(p, roll);
    if (!free(x, z, r)) continue;
    put(x, z);
    left--;
  }
}
/** a wood and a meadow beside the track: many of a kind together
 * @param {Planet} p @param {ReturnType<typeof clearing>} free */
function gather(p, free) {
  const all = roundTrip(p);
  /** `n` things r wide round a share of the way, up to `long` along it and `wide` to its sides
   * @param {number} share @param {number} n @param {number} r @param {number} long
   * @param {number} wide @param {(o: { x: number, z: number, round: number }) => void} put */
  const among = (share, n, r, long, wide, put) => {
    for (let i = 0, left = n; left && i < n * 9; i++) {
      // closest together in the middle
      const s = all * share + long * between(-1, 1) * Math.sqrt(roll()),
        [x, z] = planAt(p, trackDir(p, s, wide * between(-1, 1)));
      if (!free(x, z, r)) continue;
      put({ x, z, round: roll() * TAU });
      left--;
    }
  };
  among(PLACES.wood, p.i ? 62 : 44, 2.1, 34, 32, (o) =>
    place(p, copy(roll() < 0.6 ? kinds.fir : kinds.tree), {
      ...{ ...o, size: between(1.1, 1.9), sunk: 0.15 },
      solids: [roundSolid(0, 0, 0.45, -1, 5)],
    }),
  );
  const under = () => pick([kinds.low, kinds.low, kinds.cap]);
  among(PLACES.wood, 46, 0.6, 32, 28, (o) =>
    place(p, copy(under()), { ...o, size: between(0.9, 1.6) }),
  );
  // the meadow, in drifts of one kind each
  let kind = 0;
  among(PLACES.meadow, p.i ? 170 : 110, 0.75, 30, 24, (o) =>
    place(p, copy([kinds.drift[Math.floor(kind++ / 9) % 5]]), {
      ...{ ...o, size: between(0.9, 1.3) },
    }),
  );
}
/** the wood and the meadow, and a few trees, boulders and flowers all the way round */
function plant(/** @type {Planet} */ p) {
  const free = clearing(p),
    round = () => roll() * TAU,
    share = (p.r / 84) ** 2;
  gather(p, free);
  const n = (/** @type {number} */ many) => Math.round(many * share);
  scatter(p, free, n(30), 3.4, (x, z) => {
    const fir = roll() < 0.35,
      size = between(1, 1.7);
    place(p, copy(fir ? kinds.fir : kinds.tree), {
      ...{ x, z, round: round(), size, sunk: 0.15 },
      solids: [roundSolid(0, 0, 0.45, -1, 5)],
    });
  });
  scatter(p, free, n(14), 1.8, (x, z) => {
    const r = between(0.6, 1.8);
    place(p, copy(kinds.rock), {
      ...{ x, z, round: round(), size: r },
      solids: [roundSolid(0, 0, r * 0.8, -1, r * 0.85)],
    });
  });
  for (const [kind, many, least, most] of /** @type {const} */ ([
    ["low", 36, 0.8, 1.5],
    ["bloom", 30, 1, 1],
    ["cap", 10, 1, 1.8],
  ]))
    scatter(p, free, n(many), 0.7, (x, z) =>
      place(p, copy(kinds[kind]), {
        ...{ x, z, round: round(), size: between(least, most) },
      }),
    );
}

/** the steps that bring up planet i, what is on top of it first */
export function groundsOf(/** @type {number} */ i) {
  const p = PLANETS[i],
    mine = outside[i];
  /** draw what was placed, a mesh for each part of the ball */
  const draw = () => {
    const light = mine.lamps.length ? shine(mine.lamps) : DARK,
      parts = new Map();
    for (const o of mine.things.splice(0)) {
      const [x, y, z] = o.userData.foot.at.map(
        (/** @type {number} */ v, /** @type {number} */ k) =>
          Math.round((v - [p.x, p.y, p.z][k]) / p.r / 1.2),
      );
      const key = `${x} ${y} ${z}`;
      parts.set(key, [...(parts.get(key) ?? []), o]);
    }
    return [...parts.values()].map(
      (part) => () => void worlds[i].add(...bake(part, light, false)),
    );
  };
  return [
    () => (i ? furnishCastle(p) : furnishHome()),
    () => furnishTrack(p),
    () => {
      if (!i) plantWillow();
    },
    ...layLand(i),
    () => makeMask(i),
    () => {
      const paths = merge(
        [layPaths(p), ...layTrack(p)],
        bakedMat,
        shine(mine.lamps),
        null,
      );
      paths.castShadow = false;
      worlds[i].add(paths);
    },
    () => draw().forEach((job) => job()),
    // the woods can come a little later
    () => later(() => plant(p)),
    () => later(() => draw().forEach(later)),
  ];
}
