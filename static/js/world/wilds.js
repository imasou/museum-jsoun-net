// @ts-check
// Nature in groups beside the track: a pond with reeds under a rock with a
// waterfall, a stream, a wood and a meadow. The rest of a planet is open grass.
import {
  STREAM,
  groundR,
  pondOf,
  streamOf,
  trackDir,
} from "../core/planets.js";
import { roundSolid } from "./bumps.js";
import { boulder, dune, flower } from "./foliage.js";
import { paint } from "./materials.js";
import { bed, fallOver, water } from "./pool.js";
import { place, trackFooting } from "./place.js";
import { TAU, cyl, turn } from "./solids.js";

/** @typedef {import("../core/planets.js").Planet} Planet */
/** @typedef {() => number} Roll */
const REED = /** @type {import("./foliage.js").Shades} */ ([
  0x4d6e3c, 0xa9bf6c,
]);
const HEAD = paint(0x6d4629, "cloth"),
  STALK = paint(0x7d9250);

/** reeds, some of them with brown heads */
function reeds(/** @type {Roll} */ roll) {
  const parts = [
    ...dune(roll, 1.5, REED),
    ...dune(roll, 1.2, REED).map((o) => (o.position.set(0.35, 0, 0.2), o)),
  ];
  for (let i = 0; i < 4; i++) {
    const [x, z, h] = [roll() - 0.5, roll() - 0.5, 1.25 + roll() * 0.5],
      [a, b] = [(roll() - 0.5) * 0.2, (roll() - 0.5) * 0.2];
    parts.push(
      turn(cyl(0.012, h, STALK, x, h / 2, z, 0.016, 5), a, 0, b),
      turn(
        cyl(0.045, 0.26, HEAD, x - (b * h) / 2, h, z + (a * h) / 2, 0.045, 8),
        a,
        0,
        b,
      ),
    );
  }
  return parts;
}
/** a stone at (s, u) of the track, which you can stand on if it is big enough */
function stone(
  /** @type {Planet} */ p,
  /** @type {Roll} */ roll,
  /** @type {number} */ s,
  /** @type {number} */ u,
  /** @type {number} */ r,
  sunk = r * 0.35,
) {
  place(p, [boulder(1, roll)], {
    ...{ x: 0, z: 0, size: r, reach: r + 1 },
    foot: trackFooting(p, s, u, roll() * TAU, sunk),
    solids: r > 0.45 ? [roundSolid(0, 0, r * 0.82, -1, r * 0.62)] : undefined,
  });
}

/** where the waterfall comes out of the rock, from the middle of the pond */
const ROCK = { back: 6.4, lip: 4.3 };
/** a pond, and a tall rock behind it that a spring runs down */
export function pond(/** @type {Planet} */ p, /** @type {Roll} */ roll) {
  const { s, u, r } = pondOf(p),
    level = -0.62;
  const foot = trackFooting(p, s, u, 0, 0, true);
  water(p, {
    x: 0,
    z: 0,
    foot,
    r: r - 0.6,
    high: level,
    foam: ROCK.back - 1.1,
    wide: 0.8,
  });
  // the rock: a few great boulders, leaning on each other
  const crag = /** @type {[number, number, number, number][]} */ ([
    [0, 9.0, 3.6, 1.5],
    [-3.6, 8.4, 3.1, 0.6],
    [3.7, 8.2, 2.9, 0.4],
    [-1.9, 9.7, 2.7, 4.1],
    [2.1, 9.4, 2.5, 3.9],
    [0.2, 10.2, 2.6, 5.5],
    [-6.2, 7.0, 1.9, 0.1],
    [6.1, 6.8, 1.8, 0.1],
    [0.1, 7.4, 1.35, 3.1],
  ]);
  const parts = crag.map(([along, out, size, y]) => {
    const o = boulder(size, roll);
    o.position.set(out, y, along);
    return turn(o, roll() * 0.4, roll() * TAU, roll() * 0.4);
  });
  place(p, parts, {
    ...{ x: 0, z: 0, foot, reach: 16 },
    solids: crag.map(([along, out, size, y]) =>
      roundSolid(out, along, size * 0.86, y - size * 0.8, y + size * 0.72),
    ),
  });
  fallOver(p, { foot, out: ROCK.back, from: ROCK.lip, to: level });
  shore(p, roll);
}
/** stones round the water, and three beds of reeds clear of the side by the track */
function shore(/** @type {Planet} */ p, /** @type {Roll} */ roll) {
  const { s, u, r } = pondOf(p);
  for (let i = 0; i < 34; i++) {
    const a = roll() * TAU,
      far = r - 0.6 + roll() * 1.5;
    if (Math.cos(a) > 0.55) continue; // the side with the rock
    stone(
      p,
      roll,
      s + far * Math.sin(a),
      u + far * Math.cos(a),
      0.2 + roll() ** 2 * 0.6,
    );
  }
  for (let i = 0; i < 26; i++) {
    const a = [0.95, 2.2, -1.25][i % 3] + (roll() - 0.5) * 0.7,
      far = r - 2.0 + roll() * 1.6;
    place(p, reeds(roll), {
      ...{ x: 0, z: 0, size: 0.85 + roll() * 0.4 },
      foot: trackFooting(
        p,
        s + far * Math.sin(a),
        u + far * Math.cos(a),
        roll() * TAU,
        0.1,
      ),
    });
  }
}

/** the stream across the track, with stones along it */
export function stream(/** @type {Planet} */ p, /** @type {Roll} */ roll) {
  const at = streamOf(p);
  if (at === null) return;
  const { long, wide } = STREAM,
    n = 36,
    /** @type {number[][]} */ rows = [];
  for (let i = 0; i <= n; i++) {
    const u = -long + 1 + ((2 * long - 2) * i) / n;
    rows.push(
      [-1, 1].flatMap((k) => {
        const d = trackDir(p, at + k * (wide - 0.7), u),
          // level with the ground beside it, less a little
          high = groundR(p, ...trackDir(p, at + k * (wide + 1), u)) - 0.62;
        return [p.x + d[0] * high, p.y + d[1] * high, p.z + d[2] * high];
      }),
    );
  }
  bed(p, rows, 2 * wide - 1.4);
  for (let i = 0; i < 90; i++) {
    const u = (roll() * 2 - 1) * (long - 1),
      k = roll() < 0.5 ? -1 : 1;
    if (Math.abs(u) < 2.4) continue;
    stone(
      p,
      roll,
      at + k * (wide - 0.4 + roll() * 1.3),
      u,
      0.18 + roll() ** 2 * 0.55,
    );
  }
  // where it comes up, and where it goes under
  for (const e of [-1, 1])
    for (let i = 0; i < 9; i++)
      stone(
        p,
        roll,
        at + (roll() - 0.5) * 7,
        e * (long - 1.2 + roll() * 2.4),
        0.7 + roll() * 0.9,
      );
  for (let i = 0; i < 16; i++) {
    const u = (4 + roll() * (long - 7)) * (roll() < 0.5 ? -1 : 1),
      k = roll() < 0.5 ? -1 : 1;
    place(p, reeds(roll), {
      ...{ x: 0, z: 0, size: 0.7 + roll() * 0.35 },
      foot: trackFooting(p, at + k * (wide - 0.9), u, roll() * TAU, 0.12),
    });
  }
}

/** a clump of one kind of meadow flower */
export const drift = (/** @type {Roll} */ roll, /** @type {number} */ kind) =>
  Array.from({ length: 7 }, () =>
    flower(
      roll,
      (roll() - 0.5) * 1.7,
      (roll() - 0.5) * 1.7,
      0.55 + roll() * 0.35,
      kind,
      0.12 + roll() * 0.05,
    ),
  ).flat();
