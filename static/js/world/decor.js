// @ts-check
// The inside of a floor. Every room shares one look: a plank floor, wood panels,
// beams, a lit fireplace and chandeliers. What the room is for takes turns
// (a library, a sitting room, a potion kitchen), and the cloth is in the
// module's colour.
import { FLOOR_HEIGHT, HALL_HEIGHT } from "../core/config.js";
import { halo } from "./fire.js";
import { rosette, scroll, set } from "./ornament.js";
import * as THREE from "three";
import { flameMat } from "./lamps.js";
import { box, cloth, ironMat, paint, timberMat } from "./materials.js";
import { bake } from "./merge.js";
import { furnishCistern } from "./cistern.js";
import * as furniture from "./furniture.js";
import { isCistern } from "./plans.js";
import { cyl, mesh } from "./solids.js";
import { Tiles, boards, shades } from "./tiles.js";

/** @typedef {[number, number]} Point */
/** @typedef {import("./furniture.js").Paints} Paints */
/**
 * Where a floor is: `rings` are the middles of its table rings, `half` the
 * distance to the walls.
 * @typedef {{ hue: number, b: number, w: number, base: number, height: number,
 *   rings: number[][], half: number }} Floor
 */
/** @typedef {(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number) => import("./bumps.js").Solid} Block */

const { PI } = Math,
  TAU = PI * 2,
  LAMP_AT = 3.5; // metres up, out of the way of a jump
/** @param {number} h @param {number} s @param {number} l */
const hsl = (h, s, l) =>
  new THREE.Color().setHSL(((h % 1) + 1) % 1, s, l, THREE.SRGBColorSpace);
/** the cloth of a module @param {number} hue @returns {Paints} */
export const paintsFor = (hue) => ({
  main: cloth(hsl(hue, 0.5, 0.38)),
  pale: cloth(hsl(hue, 0.38, 0.7)),
});
/** the painted wood of its panelling @param {number} hue */
const panelPaint = (hue) => paint(hsl(hue, 0.3, 0.44), "wood");
/** repeatable random numbers, 0 to 1 @param {number} seed */
export function dice(seed) {
  let s = Math.imul(seed + 1, 2654435761);
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) | 0;
    return ((s ^ (s >>> 13)) >>> 0) / 4294967296;
  };
}

/** where this floor's lamps are, before anything is built @param {Pick<Floor, "base" | "rings" | "half">} floor */
export const lampsOn = ({ base, rings, half }) => [
  ...rings.map(([x, z]) => ({
    x: x,
    y: base + LAMP_AT + 0.2,
    z,
    power: 3.1,
  })),
  { x: -half + 1.1, y: base + 0.8, z: 0, power: 2 },
  ...[-4.25, 4.25].map((x) => ({
    x: x,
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
  /** an edge `deep` high under the outline of a flat shape @param {Point[]} points @param {number} y @param {number} deep @param {THREE.Color} c */
  skirt(points, y, deep, c) {
    points.forEach(([x, z], i) => {
      const [u, v] = points[(i + 1) % points.length];
      for (const [px, py, pz] of [
        [x, y, z],
        [x, y - deep, z],
        [u, y, v],
        [u, y, v],
        [x, y - deep, z],
        [u, y - deep, v],
      ]) {
        this.position.push(px, py, pz);
        this.color.push(c.r, c.g, c.b);
      }
    });
  }
  mesh() {
    const geo = new THREE.BufferGeometry();
    const set = (/** @type {string} */ name, /** @type {number[]} */ list) =>
      geo.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
    set("position", this.position);
    set("color", this.color);
    geo.computeVertexNormals();
    return mesh(geo, paint(0xffffff, "cloth"));
  }
}

const FLOOR = shades(new THREE.Color(0xcfa673), [1, 0.96, 1.04, 0.98]),
  CEILING = shades(new THREE.Color(0xeadfc8), [1, 0.97, 1.02]);

/** planks over a level place in a hall, or under its ceiling
 * @param {{ x0: number, z0: number, x1: number, z1: number }} area */
export function planked(area, /** @type {number} */ y, ceiling = false) {
  const planks = new Tiles();
  if (ceiling) boards(planks, area, y - 0.005, CEILING, -1, 0.5, 2.1);
  else boards(planks, area, y + 0.01, FLOOR);
  return planks.mesh(paint(0xffffff, "wood"), 2);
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
  /** a ring from r in to s */
  const band = (
    /** @type {number} */ r,
    /** @type {number} */ s,
    /** @type {THREE.Color} */ c,
  ) => {
    for (let k = 0; k < sides; k++)
      flat.add([at(r, k), at(r, k + 1), at(s, k + 1), at(s, k)], y, c);
  };
  const [main, pale, deep, gold] = colors;
  band(2.4, 2.3, gold);
  band(2.3, 1.98, deep);
  band(1.98, 1.92, pale);
  band(1.92, 0.01, main);
  flat.skirt(
    Array.from({ length: sides }, (_, k) => at(2.4, k)),
    y,
    0.05,
    deep,
  );
  weave(flat, { cx, cz, y, sides }, colors);
}
/** the pattern on a rug
 * @param {Flat} flat @param {{ cx: number, cz: number, y: number, sides: number }} rug
 * @param {THREE.Color[]} colors */
function weave(flat, { cx, cz, y, sides }, [, pale, deep, gold]) {
  /** a ring of diamonds, or of long petals, on what is already there */
  const row = (
    /** @type {number} */ n,
    /** @type {number} */ from,
    /** @type {number} */ to,
    /** @type {number} */ wide,
    /** @type {THREE.Color} */ c,
    layer = 0.008,
  ) => {
    // the middle of a side is nearer than a corner
    const step = TAU / sides;
    const reach = (/** @type {number} */ a) =>
      Math.cos(step / 2) / Math.cos(a - step * Math.round(a / step));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU,
        mid = (from + to) / 2;
      const spot = (/** @type {number} */ r, /** @type {number} */ turn) => {
        const far = r * (from > 1.5 ? reach(a) : 1);
        return /** @type {Point} */ ([
          cx + far * Math.sin(a + turn),
          cz + far * Math.cos(a + turn),
        ]);
      };
      flat.add(
        [spot(from, 0), spot(mid, wide), spot(to, 0), spot(mid, -wide)],
        y + layer,
        c,
      );
    }
  };
  row(32, 2.02, 2.26, 0.055, pale);
  row(16, 1.45, 1.86, 0.07, deep);
  row(8, 0.18, 1.3, 0.2, pale);
  row(8, 0.3, 1.1, 0.12, deep, 0.014);
  row(8, 0.02, 0.5, 0.5, gold, 0.02);
}

/** @param {Floor} floor */
function layFloor({ hue, w, b, base, height, rings, half }) {
  const planks = new Tiles(),
    rugs = new Flat(),
    area = { x0: -half, z0: -half, x1: half, z1: half };
  boards(planks, area, base + 0.01, FLOOR);
  boards(planks, area, base + height - 0.005, CEILING, -1, 0.5, 2.1);
  const field = hsl(hue, 0.42, 0.34),
    colors = [
      field,
      new THREE.Color(0xd9cdb4),
      hsl(hue, 0.4, 0.22),
      new THREE.Color(0xb08a42),
    ];
  for (const [x, z] of rings)
    layRug(rugs, x, z, base + 0.055, (w + b) % 2 ? 8 : 40, colors);
  return [planks.mesh(paint(0xffffff, "wood"), 2), rugs.mesh()];
}

// ---- the room ---------------------------------------------------------------------------
/** puts things on one floor and keeps their meshes */
export class Room {
  /** @type {THREE.Mesh[]} */ things = [];
  /** @param {Floor} floor @param {Block} solid */
  constructor(floor, solid) {
    this.floor = floor;
    this.solid = solid;
  }
  /** stand some parts at a place, turned `round` @param {THREE.Object3D[]} parts */
  place(parts, x = 0, y = 0, z = 0, round = 0) {
    const g = new THREE.Group();
    g.add(...parts);
    g.position.set(x, this.floor.base + y, z);
    g.rotation.y = round;
    g.updateMatrixWorld(true);
    g.traverse((o) => {
      if (o instanceof THREE.Mesh) this.things.push(o);
    });
  }
  /** you cannot walk through this box round (x, z); `seat` if you can sit on it: which way you look then */
  stop(
    /** @type {number} */ x,
    /** @type {number} */ z,
    /** @type {number} */ w,
    /** @type {number} */ d,
    /** @type {number} */ h,
    /** @type {number | undefined} */ seat = undefined,
  ) {
    const { base } = this.floor;
    const o = this.solid(
      x - w / 2,
      z - d / 2,
      x + w / 2,
      z + d / 2,
      base,
      base + h,
    );
    o.seat = seat;
  }
}

/** wood panels low on the walls, beams, and a string of lights @param {Room} room */
function panel(room) {
  const { half, hue } = room.floor,
    painted = panelPaint(hue),
    h = 1.02;
  /** one stretch of panelling, facing the room @type {(x: number, z: number, long: number, round: number) => void} */
  const stretch = (x, z, long, round) => {
    room.place(furniture.panelling(long, h, painted), x, 0, z, round);
  };
  const wall = half - 0.02;
  stretch(0, -wall, 2 * half, 0);
  stretch(-wall, 0, 2 * half, PI / 2);
  stretch(wall, 0, 2 * half, -PI / 2);
  for (const s of [-1, 1])
    stretch((s * (half + 1.7)) / 2, wall, half - 1.7, PI);
  for (const z of [-7.6, -2.6, 2.6, 7.6]) {
    room.place([box(2 * half, 0.32, 0.3, timberMat)], 0, 4.84, z);
  }
  room.place([box(0.3, 0.26, 2 * half, timberMat)], -1, 4.87, 0);
  // carved brackets where the beams meet the walls, a flower where they cross
  for (const z of [-7.6, -2.6, 2.6, 7.6]) {
    const bracket = () => scroll(0.62, 1, timberMat, 0.045);
    room.place(bracket(), -half, 4.18, z);
    room.place(bracket(), half, 4.18, z, PI);
    const boss = rosette(0.2, timberMat);
    for (const o of boss) o.updateMatrix();
    const g = new THREE.Group();
    g.add(...boss);
    g.rotation.x = PI / 2;
    room.place([g], -1, 4.7, z);
  }
  // little lights along the north and south walls
  for (const z of [-half + 0.2, half - 0.2])
    for (let i = 0; i <= 38; i++) {
      const x = -9.2 + i * 0.4,
        sag = 0.28 * Math.sin(((i % 9.5) / 9.5) * PI);
      const bulb = mesh(new THREE.OctahedronGeometry(0.05), flameMat);
      room.place([bulb, halo(0.16)], x, 4.55 - sag, z);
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
    room.stop(0, -half + 0.55, 2.6, 1, 0.9, 0);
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
      room.stop(-half + 0.75, z, 1, 1.1, 0.9, PI / 2);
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

/** a candle on a bracket, on a wall behind it */
const sconce = () => [
  ...rosette(0.09, ironMat, 0, -0.12, 0.02),
  ...set(scroll(0.3, -1, ironMat, 0.014), 0, -0.1, 0.02, -PI / 2),
  cyl(0.075, 0.025, ironMat, 0, -0.08, 0.22, 0.04, 8),
  ...furniture.candle(0, -0.07, 0.22, 0.2),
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
    room.place(furniture.bench(p), x, 0, half - 0.32, PI);
    room.stop(x, half - 0.3, 1.9, 0.6, 0.5, PI);
  }
  for (const x of [-4.25, 4.25]) room.place(sconce(), x, 2.7, -half);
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
 * Gives the meshes, to be drawn with this floor's items.
 * @param {Floor} floor
 * @param {Block} solid
 * @param {import("./lamps.js").LampLight} light
 */
export function decorate(floor, solid, light) {
  const room = new Room(floor, solid),
    paints = paintsFor(floor.hue);
  if (isCistern(floor.b, floor.w)) {
    const extra = furnishCistern(room, paints, panelPaint(floor.hue));
    return [...bake(room.things, light), ...extra];
  }
  panel(room);
  settleIn(room, paints);
  room.things.push(...layFloor(floor));
  return bake(room.things, light);
}

/** what is left of a level place in the hall of stairs around its carpet:
 * planks seen edge on would show through the cloth
 * @param {{ x0: number, z0: number, x1: number, z1: number }} area */
export function besideCarpet({ x0, z0, x1, z1 }) {
  const [a, b] = [Math.max(x0, -1), Math.min(x1, 1)];
  const [c, d] = [Math.max(z0, -9.2), Math.min(z1, 9.4)];
  if (a >= b || c >= d) return [{ x0, z0, x1, z1 }];
  return [
    { x0, z0, x1: a, z1 },
    { x0: b, z0, x1, z1 },
    { x0: a, z0, x1: b, z1: c },
    { x0: a, z0: d, x1: b, z1 },
  ].filter((r) => r.x1 - r.x0 > 0.05 && r.z1 - r.z0 > 0.05);
}
/** the lights and a long carpet in the hall of stairs @returns {THREE.Mesh[]} */
export function decorateHub(
  /** @type {number} */ n,
  /** @type {number} */ hue,
  /** @type {Block} */ solid,
) {
  /** @type {THREE.Mesh[]} */ const parts = [];
  for (let w = 0; w < n; w++) parts.push(...furnishHub(w, hue, solid));
  const carpet = new Flat(),
    edge = new THREE.Color(0xb08a42),
    field = hsl(hue, 0.42, 0.34);
  for (let w = 0; w < n; w++) {
    const y = w * FLOOR_HEIGHT;
    for (const [x, z] of [
      [1.6, 3.4],
      [1.6, -5],
    ]) {
      const g = new THREE.Group();
      g.add(...furniture.chandelier(HALL_HEIGHT - LAMP_AT));
      g.position.set(x, y + LAMP_AT, z);
      g.updateMatrixWorld(true);
      g.traverse((o) => {
        if (o instanceof THREE.Mesh) parts.push(o);
      });
    }
    // from the gate to the north door, clear of the stairs
    const strip = (
      /** @type {number} */ r,
      /** @type {number} */ up,
      /** @type {THREE.Color} */ c,
    ) => {
      /** @type {Point[]} */ const ring = [
        [-r, 9.4 + r / 8],
        [r, 9.4 + r / 8],
        [r, -9.2 - r / 8],
        [-r, -9.2 - r / 8],
      ];
      carpet.add(ring, y + up, c);
      if (up < 0.06) carpet.skirt(ring, y + up, 0.024, c);
    };
    strip(1.1, 0.052, edge);
    strip(0.96, 0.061, field);
  }
  return [...parts, carpet.mesh()];
}
/** the candles on the walls of the hall of stairs */
export const HUB_SCONCES = [
  { x: 6.7, z: -2.4, round: -PI / 2 },
  { x: 6.7, z: 7.6, round: -PI / 2 },
  { x: -6.7, z: 1.4, round: PI / 2 },
  { x: -6.7, z: 7.6, round: PI / 2 },
  { x: 3.4, z: -9.7, round: 0 },
  { x: -2.6, z: -9.7, round: 0 },
];
/** seats under hangings along the east wall, and green in the corners
 * @param {number} w @param {number} hue @param {Block} solid */
function furnishHub(w, hue, solid) {
  const floor = {
    ...{ hue, b: 0, w, base: w * FLOOR_HEIGHT, height: HALL_HEIGHT },
    ...{ half: 9.7, rings: [] },
  };
  const room = new Room(floor, solid),
    p = paintsFor(hue),
    wall = 6.7;
  for (const z of [-4.2, -0.6]) {
    room.place(furniture.tapestry(p), wall - 0.03, 1.35, z, -PI / 2);
    room.place(furniture.bench(p), wall - 0.32, 0, z, -PI / 2);
    room.stop(wall - 0.3, z, 0.6, 1.9, 0.5, -PI / 2);
  }
  for (const [x, z, kind] of [
    [wall - 0.65, 9, 1],
    [-wall + 0.65, 9, 2],
    [wall - 0.65, -9, 2],
  ]) {
    room.place(furniture.plant(kind), x, 0, z);
    room.stop(x, z, 0.8, 0.8, 1);
  }
  const painted = panelPaint(hue),
    high = 0.76; // under the window sills
  /** panelling from a to b along a wall @type {(a: number, b: number, at: number, round: number) => void} */
  const stretch = (a, b, at, round) => {
    const parts = furniture.panelling(b - a, high, painted);
    const [mid, out] = [(a + b) / 2, at];
    if (round === 0 || round === PI) room.place(parts, mid, 0, out, round);
    else room.place(parts, out, 0, mid, round);
  };
  stretch(-9.7, 2.2, wall, -PI / 2);
  stretch(5.8, 9.7, wall, -PI / 2);
  stretch(5.8, 9.7, -wall, PI / 2);
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [-wall, -1.8] : [1.8, wall];
    if (s > 0) stretch(a, b, -9.7, 0); // the stairs are on the other side
    stretch(a, b, 9.7, PI);
  }
  if (w) stretch(-1.8, 1.8, 9.7, PI);
  for (const { x, z, round } of HUB_SCONCES)
    room.place(sconce(), x, 2.5, z, round);
  // beams, clear of the stairs
  for (const z of [-7.2, -2.4, 2.4, 7.2])
    room.place(
      [box(wall + 3.2, 0.3, 0.3, timberMat, (wall - 3.2) / 2)],
      0,
      4.85,
      z,
    );
  room.place(furniture.globe(p), -wall + 0.8, 0, 6.6);
  room.stop(-wall + 0.8, 6.6, 0.9, 0.9, 1);
  return room.things;
}
