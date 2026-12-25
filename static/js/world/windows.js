// @ts-check
// Where the windows are and what they look like. Each side of a floor takes one
// of four arrangements, never the one below it, so a tower does not repeat
// itself like a block of flats.
import * as THREE from "three";
import { box, ironMat, paleStoneMat, timberMat } from "./materials.js";
import { cone, cyl, mesh, turn } from "./solids.js";

/**
 * An opening in a wall: its middle along the wall, width, sill and height in
 * metres above the floor.
 * @typedef {{ c: number, w: number, y: number, h: number, look: "arch" | "round" | "wide" | "door", deep?: number, bare?: boolean }} Opening
 * deep: how much further the frame reaches, through a second wall behind the first;
 * bare: a hole that has its frame from the wall before it
 */
/** @typedef {"south" | "north" | "east" | "west"} Side */

const arch = (/** @type {number} */ c, w = 2.2, y = 1, h = 3) =>
  /** @type {Opening} */ ({ c, w, y, h, look: "arch" });
const round = (/** @type {number} */ c, d = 2, y = 1.6) =>
  /** @type {Opening} */ ({ c, w: d, y, h: d, look: "round" });
const wide = (/** @type {number} */ c, w = 4.4, y = 1, h = 2.7) =>
  /** @type {Opening} */ ({ c, w, y, h, look: "wide" });

/** walls that are free along their whole length */
const OPEN = [
  [arch(-6), arch(0), arch(6)],
  [arch(-6.3, 1.1), arch(-4.9, 1.1), round(0), arch(4.9, 1.1), arch(6.3, 1.1)],
  [arch(-6.9, 1.3, 1.3, 2), wide(0), arch(6.9, 1.3, 1.3, 2)],
  [round(-6.2), arch(-0.75, 1.1), arch(0.75, 1.1), round(6.2)],
];
/** walls with something in the middle: the board to the north, the fireplace to the west */
const ENDS = [
  [arch(-6), arch(6)],
  [arch(-6.8, 1.1), arch(-5.3, 1.1), arch(5.3, 1.1), arch(6.8, 1.1)],
  [wide(-6.4, 3.4), wide(6.4, 3.4)],
  [round(-7.7, 1.6), round(-5.6, 1.6), round(5.6, 1.6), round(7.7, 1.6)],
];
const DOOR = /** @type {Opening} */ ({
  c: 0,
  w: 3.2,
  y: 0,
  h: 3.8,
  look: "door",
  bare: true,
});
const ORDER = [0, 2, 1, 3, 0, 1, 2, 3, 1, 0, 3, 2];
const SIDES = { south: 0, east: 3, north: 5, west: 8 };

/** the openings of one side of the room of week w in castle b; to the south is
 * only its door @param {Side} side @param {number} b @param {number} w */
export function openings(side, b, w) {
  if (side === "south") return [DOOR];
  const list = side === "east" ? OPEN : ENDS;
  return list[ORDER[(w * 5 + b * 5 + SIDES[side]) % ORDER.length]];
}

/**
 * What the openings leave free of stones on the wall outside, for courses() in
 * tiles.js. `way` is -1 where the wall is measured the other way round.
 * @param {Opening[]} list @param {number} way
 * @returns {(y0: number, y1: number) => [number, number][]}
 */
export const gapsIn = (list, way) => (y0, y1) =>
  list.flatMap((o) => {
    const [low, high] = [y0 - o.y, y1 - o.y],
      r = o.w / 2;
    if (high < (o.look === "round" ? -0.2 : 0) || low > o.h + 0.2) return [];
    let half = r;
    // where the opening is round, the wall comes closer
    const middle = o.look === "round" ? o.h / 2 : o.h - r;
    const off =
      low > middle
        ? low - middle
        : o.look === "round"
          ? Math.max(0, middle - high)
          : 0;
    if (o.look !== "wide") half = Math.sqrt(Math.max(0, r * r - off * off));
    const c = o.c * way,
      free = half + 0.2;
    return [/** @type {[number, number]} */ ([c - free, c + free])];
  });

const BURIED = 0.06; // a door frame goes on below the floor
/** the outline of an opening, `inset` smaller all round @param {Opening} o @param {number} inset */
function outline({ w, h, look }, inset) {
  const r = w / 2 - inset,
    path = new THREE.Path();
  if (look === "round") return path.absarc(0, h / 2, r, 0, Math.PI * 2, true);
  const foot = look === "door" ? -BURIED : inset;
  path.moveTo(r, foot);
  if (look === "wide") {
    // a low arch
    const spring = h - 0.7;
    path.lineTo(r, spring);
    path.quadraticCurveTo(r * 0.75, h - inset, 0, h - inset);
    path.quadraticCurveTo(-r * 0.75, h - inset, -r, spring);
    return path.lineTo(-r, foot);
  }
  // a pointed arch
  const spring = h - w * 0.62;
  path.lineTo(r, spring);
  path.quadraticCurveTo(r, h - w * 0.2, 0, h - inset * 1.4);
  path.quadraticCurveTo(-r, h - w * 0.2, -r, spring);
  return path.lineTo(-r, foot);
}

/** a plain frame round an opening, standing out on both sides of the wall @param {Opening} o */
function frame(o) {
  const shape = new THREE.Shape(outline(o, -0.16).getPoints(6));
  shape.holes.push(outline(o, 0.08));
  const geo = new THREE.ExtrudeGeometry(shape, {
    ...{ depth: 0.76 + (o.deep ?? 0), curveSegments: 6 },
    ...{ bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 },
  });
  return mesh(geo, paleStoneMat, 0, 0, -0.38);
}

/** the stone round an opening, filling the corners its box leaves @param {Opening} o */
function surround(o) {
  const { w, h } = o,
    shape = new THREE.Shape();
  // it reaches a little past the opening, to hide the seam
  const [side, top] = [w / 2 + 0.06, h + 0.06];
  const foot = o.look === "door" ? -BURIED : 0;
  shape
    .moveTo(-side, foot)
    .lineTo(side, foot)
    .lineTo(side, top)
    .lineTo(-side, top);
  shape.closePath();
  shape.holes.push(outline(o, 0.1));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.68 + (o.deep ?? 0), // a little proud of the wall on both sides
    bevelEnabled: false,
    curveSegments: 8,
  });
  return mesh(geo, paleStoneMat, 0, 0, -0.34);
}

/** the wedge that holds an arch up @param {Opening} o */
function keystone(o) {
  const m = cyl(
    0.17,
    0.42,
    paleStoneMat,
    0,
    ...[o.h + 0.02, (o.deep ?? 0) / 2, 0.11, 4],
  );
  m.geometry.rotateY(Math.PI / 4);
  m.scale.z = 3.1 + (o.deep ?? 0) / 0.24;
  return m;
}

/** bars across the opening @param {Opening} o */
function bars({ w, h, look }) {
  const t = 0.06,
    parts = [
      box(w - 0.1, t, t, timberMat, 0, h * (look === "round" ? 0.5 : 0.55), 0),
    ];
  const count = look === "wide" ? 3 : w > 1.5 ? 1 : 0;
  for (let i = 1; i <= count; i++) {
    const x = (i / (count + 1) - 0.5) * w,
      tall = look === "wide" && i !== 2 ? h - 0.35 : h - 0.12;
    parts.push(box(t, tall, t, timberMat, x, tall / 2, 0));
  }
  // small windows have diamond panes
  if (look === "arch" && w < 1.5)
    for (const lean of [-1, 1])
      for (let y = 0.35; y < h - 0.7; y += 0.62) {
        const lead = box(
          Math.hypot(w, 0.62),
          0.03,
          0.03,
          ironMat,
          0,
          y + 0.31,
          0,
        );
        lead.rotation.z = lean * Math.atan2(0.62, w);
        parts.push(lead);
      }
  return parts;
}

/** a curtain in folds, tied back towards the wall */
function drape(
  /** @type {number} */ x,
  /** @type {number} */ h,
  /** @type {THREE.Material} */ cloth,
  /** @type {number} */ side,
) {
  const geo = new THREE.CylinderGeometry(1, 1, h + 0.2, 30, 7),
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)),
      r = Math.hypot(p.getX(i), p.getZ(i)),
      t = p.getY(i) / (h + 0.2) + 0.5;
    const tied = 1 - 0.55 * Math.exp(-(((t - 0.38) * 5) ** 2)),
      fold = 1 + 0.16 * Math.sin(a * 7);
    p.setX(i, r * fold * 0.27 * tied * Math.cos(a) + side * 0.1 * (1 - tied));
    p.setZ(i, r * fold * 0.09 * Math.sin(a));
  }
  geo.computeVertexNormals();
  return mesh(geo, cloth, x, h / 2, -0.43);
}

/** curtains inside a big window @param {Opening} o @param {THREE.Material} cloth */
function curtains({ w, h, look }, cloth) {
  if (look === "door" || look === "round" || w < 2) return [];
  const parts = [cyl(0.03, w + 1.2, timberMat, 0, h + 0.12, -0.42, 0.03, 8)];
  parts[0].rotation.z = Math.PI / 2;
  for (const s of [-1, 1])
    parts.push(
      turn(
        cone(0.06, 0.16, timberMat, s * (w / 2 + 0.66), h + 0.12, -0.42, 8),
        0,
        0,
        -s * (Math.PI / 2),
      ),
    );
  for (const side of [-1, 1])
    parts.push(drape(side * (w / 2 + 0.2), h, cloth, side));
  return parts;
}

/**
 * Everything on one opening, standing on its sill: x along the wall, z = 0 in
 * the middle of the wall and pointing outside.
 * @param {Opening} o
 * @param {{ main: THREE.Material, cloth: THREE.Material }} paints
 */
export function windowParts(o, { cloth }) {
  if (o.look === "door") {
    const deep = o.deep ?? 0;
    return [
      ...[surround(o), frame(o), keystone(o)],
      // the threshold
      box(o.w, 0.06, 0.72 + deep, paleStoneMat, 0, 0, deep / 2),
    ];
  }
  return [
    surround(o),
    frame(o),
    box(o.w + 0.36, 0.14, 0.96, paleStoneMat, 0, -0.04, 0),
    ...[-1, 1].map((s) =>
      box(0.16, 0.24, 0.22, paleStoneMat, s * (o.w / 2 - 0.05), -0.2, 0.4),
    ),
    keystone(o),
    ...bars(o),
    ...curtains(o, cloth),
  ];
}
