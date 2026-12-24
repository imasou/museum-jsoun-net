// @ts-check
// Where the windows are and what they look like. Each side of a floor takes one
// of four arrangements, never the one below it, so a tower does not repeat
// itself like a block of flats.
import * as THREE from "three";
import { box, ironMat, paleStoneMat, timberMat } from "./materials.js";
import { GREENS, Leaves, clump, flower } from "./foliage.js";
import { cyl, mesh } from "./solids.js";

/**
 * An opening in a wall: its middle along the wall, width, sill and height in
 * metres above the floor.
 * @typedef {{ c: number, w: number, y: number, h: number, look: "arch" | "round" | "wide" | "door" }} Opening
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
});
const ORDER = [0, 2, 1, 3, 0, 1, 2, 3, 1, 0, 3, 2];
const SIDES = { south: 0, east: 3, north: 5, west: 8 };

/** the openings of one side of floor w of building b @param {Side} side @param {number} b @param {number} w */
export function openings(side, b, w) {
  const list = side === "south" || side === "east" ? OPEN : ENDS;
  const found = list[ORDER[(w + b * 5 + SIDES[side]) % ORDER.length]];
  if (side !== "south" || w > 0) return found;
  return [...found.filter((o) => Math.abs(o.c) > 2), DOOR];
}

/** the outline of an opening, `inset` smaller all round @param {Opening} o @param {number} inset */
function outline({ w, h, look }, inset) {
  const r = w / 2 - inset,
    path = new THREE.Path();
  if (look === "round") return path.absarc(0, h / 2, r, 0, Math.PI * 2, true);
  const foot = look === "door" ? 0 : inset;
  if (look === "wide") {
    // a low arch
    const spring = h - 0.7;
    path.moveTo(-r, foot).lineTo(r, foot).lineTo(r, spring);
    path.quadraticCurveTo(r * 0.75, h - inset, 0, h - inset);
    return path.quadraticCurveTo(-r * 0.75, h - inset, -r, spring);
  }
  path
    .moveTo(-r, foot)
    .lineTo(r, foot)
    .lineTo(r, h - w / 2);
  return path.absarc(0, h - w / 2, r, 0, Math.PI, false);
}

/** the stone round an opening, filling the corners its box leaves @param {Opening} o */
function surround(o) {
  const { w, h } = o,
    shape = new THREE.Shape();
  // it reaches a little past the opening, to hide the seam
  const [side, top] = [w / 2 + 0.06, h + 0.06];
  shape.moveTo(-side, 0).lineTo(side, 0).lineTo(side, top).lineTo(-side, top);
  shape.closePath();
  shape.holes.push(outline(o, 0.1));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.68, // a little proud of the wall on both sides
    bevelEnabled: false,
    curveSegments: 8,
  });
  return mesh(geo, paleStoneMat, 0, 0, -0.34);
}

/** the wedge that holds an arch up @param {Opening} o */
function keystone(o) {
  const m = cyl(0.17, 0.42, paleStoneMat, 0, o.h + 0.02, 0, 0.11, 4);
  m.geometry.rotateY(Math.PI / 4);
  m.scale.z = 3.1;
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

/** what hangs outside: shutters, and a box of flowers @param {Opening} o @param {THREE.Material} main @param {boolean} flowers */
function outside({ w, h, look }, main, flowers) {
  const parts = [];
  if (look === "arch" && w > 1.2)
    for (const side of [-1, 1]) {
      const x = side * (w / 2 + w / 4);
      const tall = h - w * 0.2;
      parts.push(
        box(w / 2 - 0.08, tall, 0.06, main, x, tall / 2, 0.36),
        box(w / 2 - 0.08, 0.1, 0.03, timberMat, x, tall * 0.2, 0.4),
        box(w / 2 - 0.08, 0.1, 0.03, timberMat, x, tall * 0.8, 0.4),
      );
    }
  if (flowers && look !== "round") {
    parts.push(box(w * 0.92, 0.24, 0.32, timberMat, 0, -0.16, 0.52));
    const n = Math.round(w * 3.2),
      roll = () => Math.abs(Math.sin((seed += 12.9898) * 43.7585)) % 1;
    const green = new Leaves();
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * w * 0.88;
      const at = new THREE.Vector3(x, 0.02, 0.52);
      clump(green, at, 0.17, GREENS[i % 3], roll, 0.13, 0.7);
      if (i % 3 !== 1)
        for (const part of flower(
          roll,
          x,
          0.6,
          0.2 + roll() * 0.12,
          i,
          0.085,
        )) {
          part.updateMatrix();
          parts.push(part);
        }
    }
    parts.push(green.mesh());
  }
  return parts;
}
let seed = 1;

/** curtains inside a big window @param {Opening} o @param {THREE.Material} cloth */
function curtains({ w, h, look }, cloth) {
  if (look === "door" || look === "round" || w < 2) return [];
  const parts = [cyl(0.03, w + 1.2, timberMat, 0, h + 0.12, -0.42, 0.03, 8)];
  parts[0].rotation.z = Math.PI / 2;
  for (const side of [-1, 1])
    for (let k = 0; k < 3; k++) {
      const x = side * (w / 2 + 0.38 - k * 0.15);
      parts.push(cyl(0.09, h + 0.2, cloth, x, h / 2, -0.42, 0.1, 8));
    }
  return parts;
}

/**
 * Everything on one opening, standing on its sill: x along the wall, z = 0 in
 * the middle of the wall and pointing outside.
 * @param {Opening} o
 * @param {{ main: THREE.Material, cloth: THREE.Material }} paints
 * @param {boolean} flowers
 */
export function windowParts(o, { main, cloth }, flowers) {
  if (o.look === "door") return [surround(o)];
  return [
    surround(o),
    box(o.w + 0.36, 0.14, 0.96, paleStoneMat, 0, -0.04, 0),
    ...[-1, 1].map((s) =>
      box(0.16, 0.24, 0.22, paleStoneMat, s * (o.w / 2 - 0.05), -0.2, 0.4),
    ),
    keystone(o),
    ...bars(o),
    ...outside(o, main, flowers),
    ...curtains(o, cloth),
  ];
}
