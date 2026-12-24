// @ts-check
// The inside of a floor. Every room shares one look: a plank floor, wood panels,
// beams, a lit fireplace and chandeliers. What the room is for takes turns
// (a library, a sitting room, a potion kitchen), and the cloth is in the
// module's colour.
import * as THREE from "three";
import { flameMat } from "./lamps.js";
import {
  bakedMat,
  box,
  ironMat,
  paint,
  timberMat,
  woodMat,
} from "./materials.js";
import { merge } from "./merge.js";
import * as furniture from "./furniture.js";
import { BRUSH, CLOTH, WOOD } from "./skins.js";
import { mesh } from "./solids.js";

/** @typedef {[number, number]} Point */
/** @typedef {import("./furniture.js").Paints} Paints */
/**
 * Where a floor is: `rings` are the middles of its table rings, `half` the
 * distance to the walls and `east` where the stairs begin.
 * @typedef {{ hue: number, b: number, w: number, hx: number, base: number, height: number,
 *   rings: number[][], half: number, east: number }} Floor
 */
/** @typedef {(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number) => void} Block */

const { PI } = Math,
  TAU = PI * 2,
  LAMP_AT = 3.5; // metres up, out of the way of a jump
/** @param {number} h @param {number} s @param {number} l */
const hsl = (h, s, l) =>
  new THREE.Color().setHSL(((h % 1) + 1) % 1, s, l, THREE.SRGBColorSpace);
/** the cloth of a module @param {number} hue @returns {Paints} */
export const paintsFor = (hue) => ({
  main: paint(hsl(hue, 0.5, 0.38), CLOTH),
  pale: paint(hsl(hue, 0.38, 0.7), CLOTH),
});
/** repeatable random numbers, 0 to 1 @param {number} seed */
export function dice(seed) {
  let s = Math.imul(seed + 1, 2654435761);
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) | 0;
    return ((s ^ (s >>> 13)) >>> 0) / 4294967296;
  };
}

/** where this floor's lamps are, before anything is built @param {Pick<Floor, "hx" | "base" | "rings" | "half">} floor */
export const lampsOn = ({ hx, base, rings, half }) => [
  ...rings.map(([x, z]) => ({
    x: hx + x,
    y: base + LAMP_AT + 0.2,
    z,
    power: 2.4,
  })),
  { x: hx - half + 1.1, y: base + 0.8, z: 0, power: 2 },
  ...[-4.25, 4.25].map((x) => ({
    x: hx + x,
    y: base + 2.9,
    z: -half + 0.5,
    power: 0.8,
  })),
];

// ---- flat shapes lying on the floor -----------------------------------------------------
/** many flat coloured polygons gathered into one mesh */
export class Flat {
  /** @type {number[]} */ position = [];
  /** @type {number[]} */ color = [];
  /** @param {Point[]} points convex, in (x, z) @param {number} y @param {THREE.Color} c */
  add(points, y, c) {
    let area = 0; // which way round it goes: the face has to look up
    points.forEach(([x, z], i) => {
      const [u, v] = points[(i + 1) % points.length];
      area += x * v - u * z;
    });
    for (let i = 1; i + 1 < points.length; i++)
      for (const k of area < 0 ? [0, i, i + 1] : [0, i + 1, i]) {
        this.position.push(points[k][0], y, points[k][1]);
        this.color.push(c.r, c.g, c.b);
      }
  }
  mesh(skin = BRUSH) {
    const geo = new THREE.BufferGeometry();
    const set = (/** @type {string} */ name, /** @type {number[]} */ list) =>
      geo.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
    set("position", this.position);
    set("color", this.color);
    geo.computeVertexNormals();
    return mesh(geo, paint(0xffffff, skin));
  }
}

const PLANKS = [0xb98a58, 0xa97a4a, 0xc39763, 0x9d6f42].map(
  (c) => new THREE.Color(c),
);
/** planks over a rectangle, each cut into short lengths so lamplight falls off smoothly */
function layPlanks(
  /** @type {Flat} */ flat,
  /** @type {number} */ y,
  /** @type {{ x0: number, z0: number, x1: number, z1: number }} */ {
    x0,
    z0,
    x1,
    z1,
  },
) {
  const wide = 0.42,
    long = 1.3;
  for (let i = 0; x0 + i * wide < x1; i++) {
    const [a, b] = [x0 + i * wide, Math.min(x1, x0 + (i + 1) * wide)];
    for (let k = -2; z0 + k * long < z1; k++) {
      const from = z0 + k * long + ((i * 1.7) % 2.6);
      const [c, d] = [Math.max(z0, from), Math.min(z1, from + long)];
      if (d <= c) continue;
      const shade = PLANKS[(i * 5 + Math.floor((k + 2) / 2) * 3) % 4];
      flat.add(
        [
          [a, c],
          [b - 0.012, c],
          [b - 0.012, d],
          [a, d],
        ],
        y,
        shade,
      );
    }
  }
}

/** a rug of rings of colour, with `sides` corners */
function layRug(
  /** @type {Flat} */ flat,
  /** @type {number} */ cx,
  /** @type {number} */ cz,
  /** @type {number} */ y,
  /** @type {number} */ sides,
  /** @type {THREE.Color[]} */ colors,
) {
  const at = (/** @type {number} */ r, /** @type {number} */ k) => {
    const a = ((k + 0.5) / sides) * TAU;
    return /** @type {Point} */ ([cx + r * Math.sin(a), cz + r * Math.cos(a)]);
  };
  const edges = [2.4, 2.25, 1.9, 1.75, 1.2, 0.6, 0];
  for (let i = 0; i + 1 < edges.length; i++)
    for (let k = 0; k < sides; k++) {
      const [r, s] = [edges[i], edges[i + 1]];
      const inner = s ? [at(s, k + 1), at(s, k)] : [at(0, k)];
      flat.add(
        [at(r, k), at(r, k + 1), ...inner],
        y,
        colors[i % colors.length],
      );
    }
}

/** @param {Floor} floor */
function layFloor({ hue, w, b, hx, base, rings, half, east }) {
  const flat = new Flat(),
    rugs = new Flat(),
    y = base + 0.018,
    hole = 4; // the stairs and their hole reach this far north and south
  const x0 = hx - half,
    x1 = hx + half;
  layPlanks(flat, y, { x0, z0: -half, x1: hx + east, z1: half });
  layPlanks(flat, y, { x0: hx + east, z0: -half, x1, z1: -hole });
  layPlanks(flat, y, { x0: hx + east, z0: hole, x1, z1: half });
  const gold = new THREE.Color(0xc99a3a),
    cream = new THREE.Color(0xe9d9b4);
  const colors = [
    gold,
    hsl(hue, 0.45, 0.32),
    cream,
    hsl(hue, 0.42, 0.42),
    hsl(hue, 0.45, 0.32),
    gold,
  ];
  for (const [x, z] of rings)
    layRug(rugs, hx + x, z, base + 0.03, (w + b) % 2 ? 8 : 40, colors);
  return [flat.mesh(WOOD), rugs.mesh(CLOTH)];
}

// ---- the room ---------------------------------------------------------------------------
/** puts things on one floor and keeps their meshes, flames apart */
class Room {
  /** @type {THREE.Mesh[]} */ things = [];
  /** @type {THREE.Mesh[]} */ flames = [];
  /** @param {Floor} floor @param {Block} solid */
  constructor(floor, solid) {
    this.floor = floor;
    this.solid = solid;
  }
  /** stand some parts at a place, turned `round` @param {THREE.Object3D[]} parts */
  place(parts, x = 0, y = 0, z = 0, round = 0) {
    const g = new THREE.Group();
    g.add(...parts);
    g.position.set(this.floor.hx + x, this.floor.base + y, z);
    g.rotation.y = round;
    g.updateMatrixWorld(true);
    g.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      (o.material === flameMat ? this.flames : this.things).push(o);
    });
  }
  /** you cannot walk through this box round (x, z) */
  stop(
    /** @type {number} */ x,
    /** @type {number} */ z,
    /** @type {number} */ w,
    /** @type {number} */ d,
    /** @type {number} */ h,
  ) {
    const { hx, base } = this.floor;
    this.solid(
      hx + x - w / 2,
      z - d / 2,
      hx + x + w / 2,
      z + d / 2,
      base,
      base + h,
    );
  }
}

/** wood panels low on the walls, beams, and a string of lights @param {Room} room */
function panel(room) {
  const { half, east, w } = room.floor,
    h = 0.92;
  /** one stretch of panelling, facing the room @type {(x: number, z: number, long: number, round: number) => void} */
  const stretch = (x, z, long, round) => {
    const n = Math.max(1, Math.round(long / 0.9));
    room.place(
      [
        box(long, h, 0.05, woodMat, 0, h / 2, 0),
        box(long, 0.08, 0.1, timberMat, 0, h, 0.02),
        box(long, 0.16, 0.09, timberMat, 0, 0.1, 0.02),
        ...Array.from({ length: n + 1 }, (_, i) =>
          box(0.07, h, 0.08, timberMat, (i / n - 0.5) * long, h / 2, 0.02),
        ),
      ],
      x,
      0,
      z,
      round,
    );
  };
  const wall = half - 0.02;
  stretch(0, -wall, 2 * half, 0);
  stretch(-wall, 0, 2 * half, PI / 2);
  stretch(wall, 0, 2 * half, -PI / 2);
  if (w > 0) stretch(0, wall, 2 * half, PI);
  else
    for (const s of [-1, 1])
      stretch((s * (half + 1.7)) / 2, wall, half - 1.7, PI);
  for (const z of [-7.6, -2.6, 2.6, 7.6]) {
    const x1 = Math.abs(z) > 4 ? half : east,
      long = x1 + half;
    room.place(
      [box(long, 0.32, 0.3, timberMat, 0, 0, 0)],
      x1 - long / 2,
      4.84,
      z,
    );
  }
  room.place([box(0.3, 0.26, 2 * half, timberMat)], -1, 4.87, 0);
  // little lights along the north and south walls
  for (const z of [-half + 0.2, half - 0.2])
    for (let i = 0; i <= 38; i++) {
      const x = -9.2 + i * 0.4,
        sag = 0.28 * Math.sin(((i % 9.5) / 9.5) * PI);
      const bulb = mesh(new THREE.OctahedronGeometry(0.05), flameMat);
      room.place([bulb], x, 4.55 - sag, z);
    }
}

/** what the room is for: things under the board, and either side of the fireplace @type {((room: Room, p: Paints) => void)[]} */
const USES = [
  // a library
  (room, p) => {
    const { half } = room.floor;
    room.place(furniture.bookcase(3.4, 2.1), 0, 0, -half + 0.25);
    room.stop(0, -half + 0.25, 3.6, 0.5, 2.2);
    for (const z of [-3, 3]) {
      room.place(furniture.bookcase(2.2, 3.4), -half + 0.25, 0, z, PI / 2);
      room.stop(-half + 0.25, z, 0.5, 2.4, 3.5);
    }
    room.place(furniture.globe(p), -half + 0.8, 0, half - 0.8);
    room.place(furniture.candelabra(), -half + 0.7, 0, -half + 0.7);
  },
  // a sitting room
  (room, p) => {
    const { half } = room.floor;
    room.place(furniture.sofa(p, 3), 0, 0, -half + 0.6);
    room.stop(0, -half + 0.55, 2.6, 1, 0.9);
    for (const x of [-1.8, 1.8]) {
      room.place(furniture.sideTable(), x, 0, -half + 0.5);
      room.stop(x, -half + 0.5, 0.6, 0.6, 0.7);
    }
    for (const z of [-2.7, 2.7]) {
      room.place(
        furniture.sofa(p, 1),
        -half + 0.8,
        0,
        z,
        PI / 2 + (z > 0 ? 0.35 : -0.35),
      );
      room.stop(-half + 0.75, z, 1, 1.1, 0.9);
    }
    room.place(furniture.chest(), -half + 0.7, 0, half - 0.9, PI / 2);
    room.place(furniture.plant(1), -half + 0.7, 0, -half + 0.7);
  },
  // a potion kitchen
  (room) => {
    const { half } = room.floor;
    room.place(furniture.workbench(), 0, 0, -half + 0.45);
    room.stop(0, -half + 0.42, 2.9, 0.8, 1);
    room.place(furniture.potionShelf(), -half + 0.2, 0, 3, PI / 2);
    room.place(furniture.barrels(), -half + 0.5, 0, 3, PI / 2);
    room.stop(-half + 0.45, 3, 0.8, 1.6, 0.9);
    room.place(furniture.cauldron(), -half + 0.7, 0, -2.7);
    room.stop(-half + 0.7, -2.7, 1, 1, 1);
    room.place(furniture.plant(2), -half + 0.7, 0, half - 0.7);
    room.place(furniture.barrels(), -half + 0.8, 0, -half + 0.7);
  },
];

/** what every room has @param {Room} room @param {Paints} p */
function settleIn(room, p) {
  const { half, height, rings, b, w } = room.floor;
  room.place(furniture.fireplace(p, height), -half + 0.36, 0, 0, PI / 2);
  room.stop(-half + 0.4, 0, 1.1, 2.5, 1.8);
  for (const z of [-half + 0.7, half - 0.8])
    room.stop(-half + 0.7, z, 0.9, 0.9, 1); // whatever stands in the corners
  for (const [x, z] of rings)
    room.place(furniture.chandelier(height - LAMP_AT), x, LAMP_AT, z);
  for (const x of [-3.05, 3.05]) {
    room.place(furniture.tapestry(p), x, 1.35, half - 0.03, PI);
    room.place(furniture.bench(p), x, 0, half - 0.3, PI);
    room.stop(x, half - 0.25, 1.7, 0.5, 0.44);
  }
  for (const x of [-4.25, 4.25])
    room.place(
      [
        box(0.1, 0.3, 0.05, ironMat, 0, -0.1, 0.03),
        box(0.05, 0.04, 0.22, ironMat, 0, -0.1, 0.13),
        ...furniture.candle(0, -0.07, 0.22, 0.2),
      ],
      x,
      2.7,
      -half,
    );
  USES[(w + b) % USES.length](room, p);
  // a frame round the board
  const [bw, bh] = [7.6, 7.6 * 0.15625];
  room.place(
    [-1, 1].flatMap((s) => [
      box(bw + 0.3, 0.16, 0.2, timberMat, 0, (s * (bh + 0.1)) / 2, 0),
      box(0.16, bh + 0.2, 0.2, timberMat, (s * (bw + 0.1)) / 2, 0, 0),
    ]),
    0,
    3,
    -half + 0.08,
  );
}

/**
 * Furnish one floor.
 * @param {THREE.Group} group drawn with this floor's items
 * @param {Floor} floor
 * @param {Block} solid
 * @param {import("./lamps.js").LampLight} light
 */
export function decorate(group, floor, solid, light) {
  const room = new Room(floor, solid);
  panel(room);
  settleIn(room, paintsFor(floor.hue));
  room.things.push(...layFloor(floor));
  group.add(merge(room.things, bakedMat, light), merge(room.flames, flameMat));
}
