// @ts-check
// The outside of a castle: pale stone with buttresses, round towers with tall
// slate spires, parapets, a gate, and a banner over it.
import * as THREE from "three";
import { FLOOR_HEIGHT, HALL_HALF, WALL_THICKNESS } from "../core/config.js";
import { U_CLOUD, WIND } from "./clouds.js";
import { worlds } from "./place.js";
import {
  arch,
  column,
  finial,
  lantern,
  quatrefoil,
  rod,
  rosette,
  scroll,
  set,
} from "./ornament.js";
import { flameMat } from "./lamps.js";
import {
  box,
  floorMat,
  glowPaint,
  ironMat,
  paint,
  paleStoneMat,
  stoneMat,
  timberMat,
} from "./materials.js";
import { flatWalls, roundWall } from "./masonry.js";
import { share, tiledRoof } from "./roof.js";
import { Sprays, ivySprig } from "./foliage.js";
import { cone, cyl, ring, turn } from "./solids.js";
import { Tiles, boards, shades } from "./tiles.js";

/** @typedef {import("./bumps.js").Solid} Solid */
/**
 * `put` adds a mesh to the part of the castle being made, `solid` a box to bump
 * into and `pillar` a round one.
 * @typedef {{ b: number, floors: number, tile: THREE.MeshBasicMaterial, roll: () => number,
 *   put: (...parts: THREE.Mesh[]) => void,
 *   solid: (x0: number, z0: number, x1: number, z1: number, y0: number, y1: number) => Solid,
 *   pillar: (x: number, z: number, r: number, y0: number, y1: number) => Solid }} Part
 * @typedef {Part & { k: number, weeks: number[] }} Wing
 * @typedef {Part & { half: number, ways: boolean[], at: number }} Hub
 */

const FACE = HALL_HALF + WALL_THICKNESS / 2, // from the middle to the outer wall faces
  TURRET_R = 1.35;
const TURRET_AT = 10.6;
const DECK = shades(new THREE.Color(0x9c9282), [1, 0.96, 1.03]);

/** a steep roof you cannot stand on: slices that you slide off */
function slopes(
  /** @type {Part} */ part,
  /** @type {number} */ x,
  /** @type {number} */ z,
  /** @type {number} */ y,
  /** @type {number} */ r,
  /** @type {number} */ h,
  round = true,
) {
  const n = 10;
  for (let i = 0; i < n; i++) {
    const [y0, y1, wide] = [
      y + (h * i) / n,
      y + (h * (i + 1)) / n,
      r * share((i + 0.5) / n),
    ];
    const o = round
      ? part.pillar(x, z, wide, y0, y1)
      : part.solid(x - wide, z - wide, x + wide, z + wide, y0, y1);
    o.slip = true;
  }
}

const DEEP = 6.5; // the ground falls away from a level floor: this far down is enough
/** what a part of a castle stands on: a footing of stone that is wider than the
 * walls and slopes out on its way down
 * @param {Part} part @param {number} x half its width @param {number} z and depth */
function foundation({ put, solid }, x, z) {
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(Math.SQRT1_2, 0.76, 1, 4, 6).rotateY(
      Math.PI / 4,
    ),
    stoneMat,
  );
  base.geometry.scale(2 * x, DEEP, 2 * z);
  base.geometry.computeVertexNormals();
  base.position.y = -DEEP / 2 - 0.02;
  put(base);
  put(box(2 * x + 0.14, 0.2, 2 * z + 0.14, paleStoneMat, 0, -0.125, 0));
  solid(-x, -z, x, z, -DEEP, -0.02);
}

/** a round tower with a spire, light in its slits */
export function tower(
  /** @type {Wing | Hub} */ part,
  /** @type {number} */ x,
  /** @type {number} */ z,
  /** @type {number} */ tall,
  /** @type {number} */ spire,
  r = TURRET_R,
) {
  const { put, pillar, roll, tile, floors } = part;
  put(cyl(r, tall + 0.1, stoneMat, x, tall / 2 - 0.05, z, r, 20));
  put(cyl(r + 0.2, DEEP, stoneMat, x, -DEEP / 2, z, r + 0.34, 20));
  put(roundWall(x, z, r + 0.01, 0, tall - 1, roll));
  put(cyl(r + 0.22, 0.7, paleStoneMat, x, 0.35, z, r + 0.34, 20));
  for (let w = 1; w <= floors; w++)
    put(cyl(r + 0.1, 0.24, paleStoneMat, x, w * FLOOR_HEIGHT, z));
  // it widens under the roof, on brackets
  put(cyl(r + 0.3, 1.2, stoneMat, x, tall - 0.4, z));
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    const m = box(
      ...[0.2, 0.42, 0.34],
      paleStoneMat,
      x + Math.sin(a) * (r + 0.14),
      tall - 1.16,
      z + Math.cos(a) * (r + 0.14),
    );
    m.rotation.y = a;
    put(m);
  }
  put(cyl(r + 0.42, 0.16, paleStoneMat, x, tall + 0.16, z));
  const roof = { x, y: tall + 0.24, z, r: r + 0.7, h: spire };
  const rows = Math.round(spire * 1.9);
  put(...tiledRoof({ ...roof, rows, sides: 20, turned: 0 }, tile, roll));
  put(finial(1.1, ironMat, x, tall + spire + 0.05, z));
  slits(part, x, z, Math.atan2(x, z || 1), r);
  climb(part, x, z, r, tall);
  pillar(x, z, r, -DEEP, tall + 0.3);
  slopes(part, x, z, tall + 0.24, r + 0.7, spire);
}
/** ivy up a tower, thinner the higher it gets */
function climb(
  /** @type {Part} */ { put, roll },
  /** @type {number} */ x,
  /** @type {number} */ z,
  /** @type {number} */ r,
  /** @type {number} */ tall,
) {
  const leaves = new Sprays(),
    top = tall * (0.35 + roll() * 0.4),
    first = roll() * 6.28;
  for (let trail = 0; trail < 5; trail++) {
    let a = first + (trail - 2) * 0.3;
    const high = top * (1 - Math.abs(trail - 2) * 0.24);
    for (let y = 0.2; y < high; y += 0.3) {
      a += (roll() - 0.5) * 0.24;
      const out = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)),
        at = out.clone().multiplyScalar(r + 0.06);
      at.add(new THREE.Vector3(x, y, z));
      ivySprig(leaves, at, out, roll, 0.75 - (0.3 * y) / high, trail % 3);
    }
  }
  put(leaves.sprays());
}
/** slits of light on the way up a turret, each in a stone frame */
function slits(
  /** @type {Part} */ { floors, put },
  /** @type {number} */ x,
  /** @type {number} */ z,
  /** @type {number} */ a,
  /** @type {number} */ r,
) {
  const place = (
    /** @type {THREE.Mesh} */ m,
    /** @type {number} */ side,
    /** @type {number} */ out,
  ) => {
    m.position.x = x + Math.sin(a) * out + Math.cos(a) * side;
    m.position.z = z + Math.cos(a) * out - Math.sin(a) * side;
    m.rotation.y = a;
    put(m);
  };
  for (let w = 0; w < floors; w++) {
    const y = (w + 0.6) * FLOOR_HEIGHT;
    place(box(0.24, 0.9, 0.2, flameMat, 0, y, 0), 0, r + 0.01);
    for (const s of [-1, 1]) {
      place(box(0.16, 1.0, 0.24, paleStoneMat, 0, y, 0), s * 0.2, r + 0.04);
      place(
        box(0.62, 0.16, 0.3, paleStoneMat, 0, y + s * 0.52, 0),
        0,
        r + 0.04,
      );
    }
    place(box(0.03, 0.9, 0.03, ironMat, 0, y, 0), 0, r + 0.14);
  }
}

/** a wall's buttresses: stepped piers with sloping caps, and a band at each floor
 * @param {Part} part @param {number[]} places along the wall @param {number} turned which way it faces @param {number} away its distance from (cx, 0) @param {number} half its half length */
function buttresses(part, places, turned, away, half, up = part.floors) {
  const top = up * FLOOR_HEIGHT,
    parts = [];
  for (const a of places)
    parts.push(
      box(0.9, top * 0.62, 0.7, stoneMat, a, top * 0.31, away + 0.3),
      box(0.72, top * 0.95, 0.44, paleStoneMat, a, top * 0.475, away + 0.18),
      turn(
        box(1.0, 0.14, 0.95, paleStoneMat, a, top * 0.62 + 0.12, away + 0.34),
        0.6,
      ),
      turn(
        box(0.82, 0.12, 0.7, paleStoneMat, a, top * 0.95 + 0.1, away + 0.24),
        0.6,
      ),
      box(1.1, 0.4, 0.95, paleStoneMat, a, 0.2, away + 0.36),
    );
  for (let w = 1; w < up; w++)
    parts.push(
      box(2 * half, 0.26, 0.26, paleStoneMat, 0, w * FLOOR_HEIGHT - 0.1, away),
    );
  part.put(...set(parts, 0, 0, 0, turned));
}
/** solids of those on the south, east, north or west side */
function pierSolids(
  /** @type {Part} */ part,
  /** @type {number[]} */ places,
  /** @type {number} */ side,
  /** @type {number} */ away,
) {
  const top = part.floors * FLOOR_HEIGHT * 0.95;
  for (const a of places) {
    const [x, z] = [
      [a, away + 0.3],
      [away + 0.3, -a],
      [-a, -away - 0.3],
      [-away - 0.3, a],
    ][side];
    const [w, d] = side % 2 ? [0.35, 0.45] : [0.45, 0.35];
    part.solid(x - w, z - d, x + w, z + d, 0, top);
  }
}
/** the fireplaces' chimney up the west wall @param {Wing} site */
function chimney({ floors, put, solid }) {
  const top = floors * FLOOR_HEIGHT + 4,
    x = -FACE - 0.4;
  put(
    box(0.86, top, 2.16, stoneMat, x, top / 2, 0),
    box(1.2, 1.4, 2.7, stoneMat, x - 0.1, 0.7, 0),
    box(1.3, 0.24, 2.6, paleStoneMat, x, top, 0),
    box(1.1, 0.2, 2.4, paleStoneMat, x, top - 0.26, 0),
  );
  for (const z of [-0.6, 0.6])
    put(
      cyl(0.24, 0.8, paint(0xa8583a), x, top + 0.5, z, 0.3, 12),
      cyl(0.32, 0.14, paint(0xb5653f), x, top + 0.9, z, 0.28, 12),
      cyl(0.33, 0.1, paint(0xb5653f), x, top + 0.24, z, 0.35, 12),
    );
  solid(x - 0.6, -1.35, x + 0.45, 1.35, 0, top);
}

/** a parapet along one side of a roof, from a to b, with a gap-toothed top
 * @param {Part} part @param {{ y: number, away: number, side: number, spans: [number, number][] }} o */
function parapet(part, { y, away, side, spans }) {
  const parts = [],
    at = away - 0.2;
  for (const [a, b] of spans) {
    const [mid, long] = [(a + b) / 2, b - a];
    parts.push(box(long, 1, 0.4, stoneMat, mid, y + 0.5, at));
    const n = Math.max(1, Math.round(long / 2));
    for (let i = 0; i < n; i++) {
      const x = a + ((i + 0.5) * long) / n,
        wide = Math.min(1.1, long / n - 0.5);
      parts.push(
        box(wide, 0.5, 0.4, stoneMat, x, y + 1.25, at),
        box(wide + 0.14, 0.1, 0.54, paleStoneMat, x, y + 1.52, at),
      );
    }
    const [u, v] = [
      [a, b],
      [-b, -a],
      [-b, -a],
      [a, b],
    ][side];
    if (side === 0) part.solid(u, at - 0.2, v, at + 0.2, y, y + 1);
    else if (side === 2) part.solid(u, -at - 0.2, v, 0.2 - at, y, y + 1);
    else if (side === 1) part.solid(at - 0.2, u, at + 0.2, v, y, y + 1);
    else part.solid(-at - 0.2, u, 0.2 - at, v, y, y + 1);
  }
  part.put(...set(parts, 0, 0, 0, (side * Math.PI) / 2));
}
function deck(
  /** @type {Part} */ { put },
  /** @type {{ x0: number, z0: number, x1: number, z1: number }[]} */ areas,
  /** @type {number} */ y,
) {
  const stones = new Tiles();
  for (const area of areas) boards(stones, area, y + 0.004, DECK, 1, 0.9, 1.4);
  put(stones.mesh(paint(0xffffff, "stone"), 2));
}

/** a tiled roof on posts, with a lantern over two benches @param {Wing} part */
function pavilion(part) {
  const { floors, put, solid, tile, roll, k } = part,
    y = floors * FLOOR_HEIGHT;
  const [half, tall, spire] = [5.2, 3.6, k ? 9 : 12];
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const [px, pz] = [sx * half, sz * half];
      put(...column(0.24, tall - 0.1, paleStoneMat, px, y, pz, { twist: 1 }));
      solid(px - 0.26, pz - 0.26, px + 0.26, pz + 0.26, y, y + tall);
    }
  for (const s of [0, 1, 2, 3])
    put(
      ...set(
        [
          box(2 * half + 1, 0.4, 0.45, stoneMat, 0, tall, half),
          ...set(
            arch({ wide: 2 * half - 0.9, rise: 1.0, thick: 0.24, n: 19 }),
            ...[0, tall - 1.35, half],
          ),
        ],
        ...[0, y, 0],
        (s * Math.PI) / 2,
      ),
    );
  put(
    box(0.04, 1.3, 0.04, ironMat, 0, y + 3.4, 0),
    ...set(lantern(1.7), 0, y + 2.35, 0),
    box(2 * half + 1.1, 0.1, 2 * half + 1.1, floorMat, 0, y + tall + 0.2, 0),
  );
  const wide = half + 1,
    foot = y + tall + 0.24;
  const roof = { x: 0, y: foot, z: 0, r: wide * Math.SQRT2, h: spire };
  const rows = Math.round(spire * 1.8);
  put(
    ...tiledRoof(
      { ...roof, rows, sides: 4, turned: Math.PI / 4 },
      ...[tile, roll],
    ),
  );
  put(finial(1.5, ironMat, 0, foot + spire, 0));
  solid(-wide, -wide, wide, wide, y + tall, foot);
  slopes(part, 0, 0, foot, wide, spire, false);
}

/** where the lanterns by the gate hang, from the middle of the hall */
export const gateLamps = () =>
  [-2.5, 2.5].map((x) => ({ x, y: 2.9, z: FACE + 0.55, power: 1.8 }));

/** columns and an arch round the door, with carving over it */
function portal(/** @type {(...parts: THREE.Mesh[]) => void} */ put) {
  for (const s of [-1, 1]) {
    put(...column(0.13, 2.95, paleStoneMat, s * 2.0, 0.06, FACE + 0.2));
    put(
      ...column(0.09, 2.95, paleStoneMat, s * 2.3, 0.06, FACE + 0.12, {
        ...{ twist: 2, cuts: 3, deep: 0.35 },
      }),
    );
    put(box(0.95, 0.16, 0.5, paleStoneMat, s * 2.13, 3.07, FACE + 0.2));
  }
  const over = arch({ wide: 3.7, rise: 0.6, thick: 0.23, n: 17, deep: 0.36 });
  put(...set(over, 0, 3.13, FACE + 0.16));
}

/** a cornice under a parapet: a moulding on a row of small blocks, and carved
 * flowers above it */
function cornice(
  /** @type {Part} */ { floors, put },
  /** @type {number[]} */ sides,
  /** @type {number} */ away,
  /** @type {number} */ half,
) {
  const y = floors * FLOOR_HEIGHT;
  for (const side of sides) {
    /** @type {THREE.Mesh[]} */ const parts = [
      box(2 * half, 0.14, 0.42, paleStoneMat, 0, y - 0.02, away + 0.12),
      box(2 * half, 0.1, 0.28, paleStoneMat, 0, y - 0.14, away + 0.08),
    ];
    const n = Math.floor(half / 0.5);
    for (let i = -n; i <= n; i++)
      parts.push(
        box(0.18, 0.22, 0.26, paleStoneMat, i * 0.5, y - 0.29, away + 0.08),
      );
    for (let x = 1 - Math.floor(half / 2) * 2; x < half; x += 2)
      parts.push(
        ...(Math.round((x + 21) / 2) % 2
          ? quatrefoil(0.27, paleStoneMat, x, y + 0.5, away + 0.01)
          : rosette(0.2, paleStoneMat, x, y + 0.56, away)),
      );
    put(...set(parts, 0, 0, 0, (side * Math.PI) / 2));
  }
}

/** the open gates and their lanterns @param {Hub} part */
function entrance({ put, solid, tile }) {
  for (const s of [-1, 1]) {
    const x = s * 1.72;
    // five boards, straps with studs, and a ring to pull
    for (let i = 0; i < 5; i++)
      put(box(0.1, 3.0 - i * 0.02, 0.29, tile, x, 1.5, FACE + 0.2 + i * 0.3));
    for (const y of [0.6, 2.3]) {
      put(box(0.14, 0.12, 1.35, ironMat, x, y, FACE + 0.74));
      put(turn(cone(0.1, 0.24, ironMat, x, y, FACE + 1.5, 4), Math.PI / 2));
      for (let i = 0; i < 4; i++)
        put(box(0.19, 0.06, 0.06, ironMat, x, y, FACE + 0.2 + i * 0.35));
    }
    for (const t of [-1, 1])
      put(
        turn(
          ring(0.12, 0.02, ironMat, x + t * 0.08, 1.35, FACE + 1.25),
          0,
          Math.PI / 2,
        ),
      );
    solid(x - 0.06, FACE, x + 0.06, FACE + 1.55, 0, 3);
  }
  for (const { x, y, z } of gateLamps())
    put(
      ...set(lantern(1.05), x, y - 0.16, z),
      ...set(scroll(0.62, -1, ironMat, 0.022), x, y + 0.42, FACE, -Math.PI / 2),
      rod(
        [
          [x, y + 0.42, FACE],
          [x, y + 0.46, z],
        ],
        0.02,
        ironMat,
        1,
      ),
      ...rosette(0.12, ironMat, x, y + 0.42, FACE + 0.02),
    );
  portal(put);
  // the board's frame: a moulding, and a carved flower at each corner
  const [w, h, z] = [4.55, 0.76, FACE + 0.12];
  for (const s of [-1, 1]) {
    put(
      box(2 * w + 0.2, 0.12, 0.16, paleStoneMat, 0, 5.15 + s * h, z),
      box(0.12, 2 * h, 0.16, paleStoneMat, s * w, 5.15, z),
    );
    for (const t of [-1, 1])
      put(...rosette(0.17, paleStoneMat, s * w, 5.15 + t * h, z + 0.08));
  }
  put(box(4.4, 0.5, 1.9, paleStoneMat, 0, -0.24, FACE + 0.8)); // the doorstep
  solid(-2.2, FACE, 2.2, FACE + 1.75, -DEEP, 0.01);
}

/** a wing: its door is to the south, against the hall @param {Wing} part */
export function dressWing(part) {
  const { b, k, floors, weeks, put, roll, solid } = part,
    y = floors * FLOOR_HEIGHT,
    chimneyTop = y + 4;
  put(
    flatWalls({
      ...{ b, w: weeks[0], roll },
      chimney: { x: -FACE - 0.4, top: chimneyTop },
    }),
  );
  chimney(part);
  foundation(part, FACE + 1.15, FACE + 1.15);
  buttresses(part, [-3.1, 3.1], Math.PI, FACE, FACE);
  pierSolids(part, [-3.1, 3.1], 2, FACE);
  buttresses(part, [-3.1, 3.1], Math.PI / 2, FACE, FACE);
  pierSolids(part, [-3.1, 3.1], 1, FACE);
  buttresses(part, [], -Math.PI / 2, FACE, FACE);
  cornice(part, [1, 2, 3], FACE, 9.4);
  for (const s of [-1, 1])
    tower(
      part,
      s * TURRET_AT,
      -TURRET_AT,
      y + 2.6 + ((b + k + (s > 0 ? 1 : 0)) % 3) * 1.3,
      7 + ((b * 2 + k) % 3),
    );
  const e = FACE - 0.4;
  deck(part, [{ x0: -e, z0: -e, x1: e, z1: FACE }], y);
  const all = /** @type {[number, number][]} */ ([[-FACE, FACE]]);
  for (const side of [1, 2, 3])
    parapet(part, { y, away: FACE, side, spans: all });
  parapet(part, {
    ...{ y, away: FACE, side: 0 },
    spans: [
      [-FACE, -1.6],
      [1.6, FACE],
    ],
  });
  if (k === 1) observatory(part);
  else pavilion(part);
  void solid;
}
/** a ring of standing columns round a brass globe of the sky @param {Wing} part */
function observatory({ floors, put, pillar }) {
  const y = floors * FLOOR_HEIGHT;
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2,
      [x, z] = [5.6 * Math.sin(a), 5.6 * Math.cos(a)];
    put(...column(0.22, 3.3, paleStoneMat, x, y, z, { twist: 0.6 }));
    put(...set(lantern(0.9), x, y + 3.75, z));
    pillar(x, z, 0.3, y, y + 3.4);
  }
  const brass = paint(0xb08a42);
  put(
    cyl(1.5, 0.3, paleStoneMat, 0, y + 0.15, 0, 1.6, 24),
    cyl(0.3, 1.1, paleStoneMat, 0, y + 0.85, 0, 0.55, 16),
    turn(ring(1.25, 0.05, brass, 0, y + 2.7, 0), 0.4, 0.3),
    turn(ring(1.1, 0.045, brass, 0, y + 2.7, 0), 1.2, 0.9),
    turn(ring(0.95, 0.04, brass, 0, y + 2.7, 0), 1.9, 0.2),
  );
  const heart = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.42, 1),
    glowPaint(0xffd489),
  );
  heart.position.set(0, y + 2.7, 0);
  put(heart);
  pillar(0, 0, 1.55, y, y + 0.3);
  pillar(0, 0, 0.6, y, y + 4);
}

/** the hall between the wings @param {Hub} part */
export function dressHub(part) {
  const { floors, half, ways, at, put, pillar } = part,
    y = floors * FLOOR_HEIGHT,
    side = half + WALL_THICKNESS / 2;
  buttresses(
    part,
    [-6.75, -2.5, 2.5, 6.75].filter((a) => Math.abs(a) > 3),
    0,
    FACE,
    side,
  );
  pierSolids(part, [-6.75, 6.75], 0, FACE);
  foundation(part, side, FACE + 0.95);
  cornice(part, [0, 2], FACE, side);
  // the stairs come up in the north west
  const e = FACE - 0.4,
    band = -3.3;
  deck(
    part,
    [
      { x0: band, z0: -e, x1: side, z1: e },
      { x0: -side, z0: -0.7, x1: band, z1: e },
    ],
    y,
  );
  const front = /** @type {[number, number][]} */ ([[-side, side]]);
  parapet(part, { y, away: FACE, side: 0, spans: front });
  parapet(part, { y, away: FACE, side: 2, spans: front });
  [3, 1].forEach((s, k) => {
    // measured the other way round on the east side
    const c = s === 1 ? -at : at;
    parapet(part, {
      ...{ y, away: side, side: s },
      spans: ways[k]
        ? [
            [-FACE, c - 1.6],
            [c + 1.6, FACE],
          ]
        : [[-FACE, FACE]],
    });
  });
  entrance(part);
  // the mast of the banner
  put(
    cyl(0.09, MAST, timberMat, 0, y + MAST / 2, 4, 0.14, 10),
    cyl(0.5, 0.5, paleStoneMat, 0, y + 0.25, 4, 0.6, 10),
    finial(0.8, ironMat, 0, y + MAST, 4),
  );
  pillar(0, 4, 0.5, y, y + 3);
  for (const s of [-1, 1])
    put(
      ...column(0.2, 2.6, paleStoneMat, s * 5.6, y, 8.6, { twist: 1 }),
      ...set(lantern(1.2), s * 5.6, y + 3.1, 8.6),
    );
}

const FLAG = { long: 5.2, high: 1.9 },
  MAST = 11;
/** the banner of a castle in its module's colour, to know it by from afar. It
 * streams from a mast on the hall, in waves that run out to its two tails. */
export function banner(
  /** @type {number} */ planet,
  /** @type {number} */ hue,
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
) {
  const geo = new THREE.PlaneGeometry(FLAG.long, FLAG.high, 20, 4),
    at = geo.attributes.position,
    cloth = new THREE.Color().setHSL(hue, 0.5, 0.4);
  for (let i = 0; i < at.count; i++) {
    const [u, v] = [at.getX(i) / FLAG.long + 0.5, at.getY(i) / FLAG.high];
    // it narrows, and is cut into two tails
    const tail = Math.max(0, u - 0.72) * (1 - 2 * Math.abs(v));
    at.setXYZ(i, (u - tail) * FLAG.long, v * FLAG.high * (1 - 0.35 * u), 0);
  }
  const mat = new THREE.MeshLambertMaterial({
    ...{ color: cloth, emissive: cloth, emissiveIntensity: 0.35 },
    side: THREE.DoubleSide,
  });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.cloudTime = U_CLOUD.cloudTime;
    sh.vertexShader = sh.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float cloudTime;",
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        float out_ = position.x / ${FLAG.long.toFixed(1)}, ph = position.x * 1.9 - cloudTime * 5.0;
        transformed.z += out_ * (0.42 * sin(ph) + 0.16 * sin(ph * 1.7 + position.y * 1.5));
        transformed.y -= out_ * out_ * (0.5 + 0.2 * sin(cloudTime * 0.9));`,
      );
  };
  const flag = new THREE.Mesh(geo, mat);
  flag.position.set(x, y + MAST - 1.2, z);
  flag.rotation.y = Math.atan2(-WIND.z, WIND.x);
  worlds[planet].add(flag);
}
