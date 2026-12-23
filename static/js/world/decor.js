// @ts-check
// What makes one floor look unlike another: a patterned floor and rugs in the
// module's colour, lamps that come on at night, and plants, furniture and
// pictures. Everything follows from the module and the week, so a floor always
// looks the same. The lists have different lengths, so their combinations do
// not come round again within a building.
import * as THREE from "three";
import { std } from "./clouds.js";
import { dark } from "./items.js";
import { GLOW, box, pageMat } from "./materials.js";
import { merge } from "./merge.js";
import { ball, cone, cyl, mesh, turn } from "./solids.js";

/** @typedef {[number, number]} Point */
/** @typedef {THREE.Object3D} Thing */
/** @typedef {{ main: THREE.Material, pale: THREE.Material, other: THREE.Material, leaf: THREE.Material }} Paints */

const { PI } = Math,
  TAU = PI * 2;
/** @param {number} h @param {number} s @param {number} l */
const hsl = (h, s, l) =>
  new THREE.Color().setHSL(((h % 1) + 1) % 1, s, l, THREE.SRGBColorSpace);
/** a colour to bake into a merged mesh @param {THREE.Color} color */
const paint = (color) => new THREE.MeshBasicMaterial({ color });
const pick = (/** @type {any[]} */ list, /** @type {number} */ n) =>
  list[n % list.length];
/** repeatable random numbers, 0 to 1 @param {number} seed */
function dice(seed) {
  let s = (seed + 1) * 2654435761;
  return () => {
    s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9;
    return ((s ^ (s >>> 13)) >>> 0) / 4294967296;
  };
}

const flatMat = std(0xffffff, 1, GLOW); // the floor itself, as bright as the walls
flatMat.vertexColors = true;
const thingMat = std(0xffffff, 0.8);
thingMat.vertexColors = true;

// ---- flat shapes lying on the floor -----------------------------------------------------
/** many flat coloured polygons gathered into one mesh */
class Flat {
  /** @type {number[]} */ position = [];
  /** @type {number[]} */ color = [];
  /** @param {Point[]} points convex, in (x, z) @param {number} y @param {THREE.Color[]} colors one, or one a corner */
  add(points, y, ...colors) {
    const put = (/** @type {number} */ i) => {
      const c = colors[i] ?? colors[0];
      this.position.push(points[i][0], y, points[i][1]);
      this.color.push(c.r, c.g, c.b);
    };
    let area = 0; // which way round it goes: the face has to look up
    points.forEach(([x, z], i) => {
      const [u, v] = points[(i + 1) % points.length];
      area += x * v - u * z;
    });
    for (let i = 1; i + 1 < points.length; i++)
      (area < 0 ? [0, i, i + 1] : [0, i + 1, i]).forEach(put);
  }
  /** @param {THREE.Material} material */
  mesh(material) {
    const geo = new THREE.BufferGeometry();
    const set = (/** @type {string} */ name, /** @type {number[]} */ list) =>
      geo.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
    set("position", this.position);
    set("color", this.color);
    geo.computeVertexNormals();
    const out = new THREE.Mesh(geo, material);
    out.receiveShadow = true;
    return out;
  }
}

/**
 * Cut a convex polygon to a rectangle.
 * @param {Point[]} points
 * @param {{ x0: number, z0: number, x1: number, z1: number }} to
 */
function clip(points, to) {
  /** @type {[0 | 1, number, number][]} */
  const edges = [
    [0, 1, to.x0],
    [0, -1, -to.x1],
    [1, 1, to.z0],
    [1, -1, -to.z1],
  ];
  for (const [axis, sign, limit] of edges) {
    /** @type {Point[]} */
    const kept = [];
    points.forEach((p, i) => {
      const q = points[(i + 1) % points.length],
        a = p[axis] * sign - limit,
        b = q[axis] * sign - limit;
      if (a >= 0) kept.push(p);
      if (a * b < 0) {
        const t = a / (a - b);
        kept.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    });
    points = kept;
  }
  return points;
}

/**
 * Floor patterns: each calls `tile` with polygons over the square from -R to R
 * and the shade of each, 0 to 2.
 */
const R = 11;
/** @param {number} x @param {number} z @param {number} w @param {number} d @returns {Point[]} */
const rect = (x, z, w, d) => [
  [x, z],
  [x + w, z],
  [x + w, z + d],
  [x, z + d],
];
/** @type {((tile: (points: Point[], shade: number) => void) => void)[]} */
const PATTERNS = [
  // a chequerboard
  (tile) => {
    for (let i = 0; i < 18; i++)
      for (let j = 0; j < 18; j++)
        tile(rect(i * 1.25 - R, j * 1.25 - R, 1.25, 1.25), (i + j) % 2);
  },
  // staggered planks
  (tile) => {
    for (let i = 0; i < 40; i++)
      for (let j = -1; j < 9; j++) {
        const z = j * 2.6 - R + ((i * 1.7) % 2.6);
        tile(rect(i * 0.56 - R, z, 0.56, 2.6), (i * 5 + j * 7) % 3);
      }
  },
  // diamonds
  (tile) => {
    const r = 1.1;
    for (let i = 0; i < 22; i++)
      for (let j = 0; j < 22; j++) {
        const x = i * r - R,
          z = j * r - R;
        if ((i + j) % 2) continue;
        const shade = i % 2;
        tile(
          [
            [x - r, z],
            [x, z - r],
            [x + r, z],
            [x, z + r],
          ],
          shade,
        );
      }
  },
  // honeycomb
  (tile) => {
    const r = 0.85,
      wide = r * Math.sqrt(3);
    for (let j = 0; j < 19; j++)
      for (let i = 0; i < 17; i++) {
        const x = (i + (j % 2) / 2) * wide - R,
          z = j * r * 1.5 - R;
        /** @type {Point[]} */
        const hexagon = Array.from({ length: 6 }, (_, k) => [
          x + r * Math.sin((k * TAU) / 6),
          z + r * Math.cos((k * TAU) / 6),
        ]);
        tile(hexagon, (i + (j % 2) * 2) % 3);
      }
  },
  // squares inside squares
  (tile) => {
    for (let k = 0; k < 9; k++) {
      const a = R - k * 1.2,
        d = 1.2;
      if (a <= d) break;
      const shade = k % 3;
      tile(rect(-a, -a, 2 * a, d), shade);
      tile(rect(-a, a - d, 2 * a, d), shade);
      tile(rect(-a, -a + d, d, 2 * (a - d)), shade);
      tile(rect(a - d, -a + d, d, 2 * (a - d)), shade);
    }
  },
  // triangles
  (tile) => {
    const s = 1.8;
    for (let i = 0; i < 13; i++)
      for (let j = 0; j < 13; j++) {
        const [a, b, c, d] = rect(i * s - R, j * s - R, s, s);
        const flip = (i + j) % 2;
        tile(flip ? [a, b, c] : [a, b, d], 0);
        tile(flip ? [a, c, d] : [b, c, d], 1 + (i % 2));
      }
  },
];

/** rugs: how many sides, and the outer edge of each band */
const RUGS = [
  { sides: 40, bands: [2.35, 2.2, 1.5, 1.35] },
  { sides: 4, bands: [2.9, 2.6, 2.4] },
  { sides: 8, bands: [2.4, 2.0, 1.0, 0.6] },
  { sides: 40, bands: [2.35, 1.9, 1.45, 1.0, 0.55] },
  { sides: 6, bands: [2.5, 2.35, 1.2] },
];

/** @param {Flat} flat @param {number} cx @param {number} cz @param {number} y @param {{ sides: number, bands: number[] }} rug @param {THREE.Color[]} colors */
function layRug(flat, cx, cz, y, { sides, bands }, colors) {
  const at = (/** @type {number} */ r, /** @type {number} */ k) => {
    const a = ((k + 0.5) / sides) * TAU;
    return /** @type {Point} */ ([cx + r * Math.sin(a), cz + r * Math.cos(a)]);
  };
  bands.forEach((r, i) => {
    const inner = bands[i + 1] ?? 0;
    for (let k = 0; k < sides; k++)
      flat.add(
        inner
          ? [at(r, k), at(r, k + 1), at(inner, k + 1), at(inner, k)]
          : [at(r, k), at(r, k + 1), [cx, cz]],
        y,
        colors[i % colors.length],
      );
  });
}

// ---- lamps ------------------------------------------------------------------------------
export const lampMat = new THREE.MeshStandardMaterial({
  color: 0xfff4dc,
  emissive: 0xffc070,
  emissiveIntensity: 0,
});
// the pool of light under a lamp: added to the floor, black at its edge
const poolMat = new THREE.MeshBasicMaterial({
  vertexColors: true,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});
const WARM = new THREE.Color(0.5, 0.3, 0.13),
  LAMP_AT = 3.5; // metres up, out of the way of a jump
/** @param {number} night 0 by day, 1 at night */
export function lightLamps(night) {
  const on = THREE.MathUtils.smoothstep(night, 0.35, 0.8);
  lampMat.emissiveIntensity = 1.6 * on;
  poolMat.color.setScalar(on);
  poolMat.visible = on > 0;
}

/** the bulb hangs at y = 0, the ceiling is `up` above it @type {((p: Paints, up: number) => { shade: Thing[], bulb: Thing[] })[]} */
const LAMPS = [
  (p, up) => ({
    shade: [cyl(0.1, 0.34, p.main, 0, 0.14, 0, 0.42), cord(up)],
    bulb: [ball(0.13, lampMat, 0, 0, 0)],
  }),
  (p, up) => ({
    shade: [cyl(0.08, 0.1, p.main, 0, 0.27, 0), cord(up)],
    bulb: [ball(0.26, lampMat, 0, 0.05, 0)],
  }),
  (p, up) => ({
    shade: [
      cyl(0.4, 0.05, p.main, 0, 0.26, 0),
      cyl(0.4, 0.05, p.main, 0, -0.06, 0),
      cord(up),
    ],
    bulb: [cyl(0.34, 0.26, lampMat, 0, 0.1, 0)],
  }),
  (p, up) => ({
    shade: [box(0.09, 0.09, 1.3, p.main, 0, 0.12, 0), cord(up)],
    bulb: [-0.5, 0, 0.5].map((z) => ball(0.12, lampMat, 0, 0, z)),
  }),
];
const cord = (/** @type {number} */ up) =>
  box(0.025, up - 0.2, 0.025, dark, 0, 0.2 + (up - 0.2) / 2, 0);

// ---- plants, furniture and pictures: built round the origin, standing on y = 0 ------------
/** a leaf from the ground or a stem, leaning out by `lean` */
function leaf(
  /** @type {THREE.Material} */ m,
  /** @type {number} */ long,
  /** @type {number} */ wide,
  /** @type {number} */ round,
  /** @type {number} */ lean,
  /** @type {number} */ y,
) {
  const blade = mesh(new THREE.ConeGeometry(wide, long, 5), m, 0, long / 2, 0);
  blade.scale.z = 0.35;
  const tilt = new THREE.Group();
  tilt.add(blade);
  tilt.rotation.set(lean, 0, 0);
  const g = new THREE.Group();
  g.add(tilt);
  g.position.y = y;
  g.rotation.y = round;
  return g;
}
const leaves = (/** @type {number} */ n) =>
  Array.from({ length: n }, (_, i) => (i / n) * TAU);
const pot = (/** @type {Paints} */ p) => [
  cyl(0.3, 0.42, p.main, 0, 0.21, 0, 0.22),
  cyl(0.27, 0.02, dark, 0, 0.42, 0),
];
const bush = (
  /** @type {Paints} */ p,
  /** @type {number} */ r,
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
) => mesh(new THREE.IcosahedronGeometry(r, 1), p.leaf, x, y, z);
/** @type {((p: Paints) => Thing[])[]} */
const PLANTS = [
  // a round bush
  (p) => [
    ...pot(p),
    bush(p, 0.4, 0, 0.8, 0),
    bush(p, 0.28, 0.2, 1.1, 0.12),
    bush(p, 0.24, -0.2, 1.05, -0.1),
  ],
  // a palm
  (p) => [
    ...pot(p),
    cyl(0.05, 1.1, p.other, 0, 0.95, 0, 0.07, 8),
    ...leaves(8).map((a, i) =>
      leaf(p.leaf, 0.85, 0.13, a, 1.1 + (i % 2) * 0.5, 1.48),
    ),
  ],
  // tall upright leaves
  (p) => [
    ...pot(p),
    ...leaves(9).map((a, i) =>
      leaf(p.leaf, 0.9 + (i % 3) * 0.25, 0.1, a, 0.12 + (i % 2) * 0.16, 0.42),
    ),
  ],
  // a cactus
  (p) => [
    ...pot(p),
    cyl(0.15, 1.0, p.leaf, 0, 0.92, 0, 0.17, 10),
    ball(0.15, p.leaf, 0, 1.42, 0),
    cyl(0.07, 0.24, p.leaf, 0.27, 0.95, 0, 0.07, 8),
    cyl(0.07, 0.2, p.leaf, 0.2, 0.86, 0, 0.07, 8).rotateZ(PI / 2),
    cyl(0.07, 0.3, p.leaf, -0.27, 1.15, 0, 0.07, 8),
    cyl(0.07, 0.2, p.leaf, -0.2, 1.03, 0, 0.07, 8).rotateZ(PI / 2),
  ],
  // a clipped tree
  (p) => [
    ...pot(p),
    cyl(0.04, 0.4, p.other, 0, 0.6, 0, 0.04, 8),
    cone(0.42, 0.6, p.leaf, 0, 1.0, 0, 9),
    cone(0.34, 0.5, p.leaf, 0, 1.3, 0, 9),
    cone(0.24, 0.42, p.leaf, 0, 1.6, 0, 9),
  ],
];
/** 2.2 m wide and 0.45 m deep, facing +z; `tall` is how high it blocks you @type {{ tall: number, build: (p: Paints) => Thing[] }[]} */
const FURNITURE = [
  {
    tall: 0.44, // a bench
    build: (p) => [
      box(2.2, 0.08, 0.45, p.main, 0, 0.4, 0),
      box(0.08, 0.36, 0.4, pageMat, -0.9, 0.18, 0),
      box(0.08, 0.36, 0.4, pageMat, 0.9, 0.18, 0),
    ],
  },
  {
    tall: 1, // a low bookcase
    build: (p) => {
      const books = Array.from({ length: 26 }, (_, i) => {
        const h = 0.26 + ((i * 7) % 5) * 0.025,
          m = pick([p.main, p.pale, p.other, dark], i * 3 + (i >> 2));
        const y = i < 13 ? 0.09 : 0.54;
        return box(0.11, h, 0.28, m, -0.96 + (i % 13) * 0.155, y + h / 2, 0.03);
      });
      return [
        box(2.2, 0.05, 0.42, pageMat, 0, 0.065, 0),
        box(2.2, 0.05, 0.42, pageMat, 0, 0.515, 0),
        box(2.2, 0.05, 0.42, pageMat, 0, 0.975, 0),
        box(0.05, 1, 0.42, pageMat, -1.1, 0.5, 0),
        box(0.05, 1, 0.42, pageMat, 1.1, 0.5, 0),
        box(2.2, 0.95, 0.03, p.pale, 0, 0.5, -0.19),
        ...books,
      ];
    },
  },
  {
    tall: 0.44, // three stools
    build: (p) =>
      [-0.8, 0, 0.8].flatMap((x, i) => [
        cyl(0.24, 0.12, pick([p.main, p.other, p.pale], i), x, 0.38, 0),
        cyl(0.07, 0.32, pageMat, x, 0.16, 0, 0.18),
      ]),
  },
  {
    tall: 1, // a sculpture on a plinth
    build: (p) => [
      box(0.44, 0.95, 0.44, pageMat, 0, 0.475, 0),
      turn(
        mesh(new THREE.TorusKnotGeometry(0.2, 0.06, 64, 8), p.main, 0, 1.3, 0),
        0,
        0.5,
        0,
      ),
      ...[-0.8, 0.8].flatMap((x) => [
        box(0.36, 0.5, 0.36, pageMat, x, 0.25, 0),
        ball(0.17, p.other, x, 0.67, 0),
      ]),
    ],
  },
];

const WIDE = 2.6,
  HIGH = 1.7;
/** a flat shape on a picture @param {Point[]} points @param {THREE.Material} m @param {number} layer */
const cutout = (points, m, layer) =>
  mesh(
    new THREE.ShapeGeometry(
      new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))),
    ),
    m,
    0,
    0,
    0.04 + layer * 0.006,
  );
const disc = (
  /** @type {number} */ r,
  /** @type {THREE.Material} */ m,
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ layer,
) => mesh(new THREE.CircleGeometry(r, 32), m, x, y, 0.04 + layer * 0.006);
/** what is on a picture, inside WIDE x HIGH about the origin @type {((p: Paints, roll: () => number) => Thing[])[]} */
const PICTURES = [
  // hills or waves, one behind another
  (p, roll) =>
    [p.pale, p.main, p.other].map((m, i) => {
      const [f, at] = [2 + roll() * 2, roll() * TAU];
      /** @type {Point[]} */
      const top = Array.from({ length: 25 }, (_, k) => {
        const x = (k / 24 - 0.5) * WIDE;
        return [x, 0.35 - i * 0.38 + 0.16 * Math.sin(x * f + at)];
      });
      return cutout(
        [...top, [WIDE / 2, -HIGH / 2], [-WIDE / 2, -HIGH / 2]],
        m,
        i,
      );
    }),
  // circles
  (p, roll) =>
    Array.from({ length: 6 }, (_, i) => {
      const r = 0.42 - i * 0.05;
      return disc(
        r,
        pick([p.pale, p.main, p.other], i),
        (roll() - 0.5) * (WIDE - 2 * r),
        (roll() - 0.5) * (HIGH - 2 * r),
        i,
      );
    }),
  // bars
  (p, roll) =>
    Array.from({ length: 9 }, (_, i) => {
      const h = 0.3 + roll() * (HIGH - 0.45),
        x = (i - 4) * 0.27;
      return cutout(
        [
          [x - 0.1, -HIGH / 2],
          [x + 0.1, -HIGH / 2],
          [x + 0.1, h - HIGH / 2],
          [x - 0.1, h - HIGH / 2],
        ],
        pick([p.main, p.pale, p.other], i),
        0,
      );
    }),
  // mountains under a sun
  (p, roll) => [
    disc(0.24, p.other, (roll() - 0.5) * 1.6, 0.42, 0),
    ...[p.pale, p.main, p.pale, p.main].map((m, i) => {
      const x = -0.9 + i * 0.6,
        h = 0.7 + roll() * 0.6;
      return cutout(
        [
          [Math.max(-WIDE / 2, x - 0.6), -HIGH / 2],
          [Math.min(WIDE / 2, x + 0.6), -HIGH / 2],
          [x, h - HIGH / 2],
        ],
        m,
        i + 1,
      );
    }),
  ],
  // rings inside rings
  (p) =>
    [-0.62, 0.62].flatMap((x, k) =>
      [0.58, 0.46, 0.34, 0.22, 0.1].map((r, i) =>
        disc(r, pick([p.main, p.pale, p.other], i + k), x, 0, i),
      ),
    ),
];

/**
 * Where a floor is and what it is like: `rings` are the middles of its table
 * rings, `half` the distance to the walls and `east` where the stairs begin.
 * @typedef {{ hue: number, b: number, w: number, hx: number, base: number, height: number,
 *   rings: number[][], half: number, east: number }} Floor
 */
/** @typedef {(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number) => void} Block */

/** the pattern and the rugs @param {Floor} floor */
function layFloor({ hue, b, w, hx, base, rings, half, east }) {
  const flat = new Flat(),
    room = { x0: -half, z0: -half, x1: east, z1: half };
  const shades = [
    hsl(hue, 0.3, 0.95),
    hsl(hue, 0.3, 0.86 - (w % 2) * 0.03),
    hsl(hue, 0.28, 0.91),
  ];
  const pattern = pick(PATTERNS, w + b * 2);
  pattern((/** @type {Point[]} */ points, /** @type {number} */ shade) => {
    const inside = clip(points, room).map(
      ([x, z]) => /** @type {Point} */ ([hx + x, z]),
    );
    if (inside.length > 2) flat.add(inside, base + 0.018, shades[shade]);
  });
  const bands = [hsl(hue, 0.5, 0.42), hsl(hue, 0.35, 0.8), hsl(hue, 0.45, 0.6)];
  for (const [x, z] of rings)
    layRug(flat, hx + x, z, base + 0.026, pick(RUGS, w + b * 3), bands);
  return flat.mesh(flatMat);
}

/** the light a lamp throws on the floor, fading outwards @param {Floor} floor */
function lightPools({ hx, base, rings }) {
  const flat = new Flat(),
    y = base + 0.05,
    sides = 32;
  /** each step out: how far, and how bright there @type {[number, number][]} */
  const steps = [
    [0, 1],
    [1.2, 0.55],
    [2.3, 0.12],
    [3.4, 0],
  ];
  for (const [x, z] of rings)
    for (let k = 0; k < sides; k++) {
      const at = (/** @type {number} */ r, /** @type {number} */ i) => {
        const a = (i / sides) * TAU;
        return /** @type {Point} */ ([
          hx + x + r * Math.sin(a),
          z + r * Math.cos(a),
        ]);
      };
      for (let i = 0; i + 1 < steps.length; i++) {
        const [[r0, k0], [r1, k1]] = [steps[i], steps[i + 1]];
        const near = WARM.clone().multiplyScalar(k0),
          far = WARM.clone().multiplyScalar(k1);
        const [a, c, d, e] = [
          at(r0, k),
          at(r1, k),
          at(r1, k + 1),
          at(r0, k + 1),
        ];
        flat.add([a, c, d], y, near, far, far);
        if (r0) flat.add([a, d, e], y, near, far, near);
      }
    }
  const light = flat.mesh(poolMat);
  light.receiveShadow = false;
  light.renderOrder = 4; // over everything solid
  return light;
}

/** stand some solids at a place on the floor, and collect their meshes */
function place(
  /** @type {Floor} */ { hx, base },
  /** @type {THREE.Mesh[]} */ into,
  /** @type {Thing[]} */ parts,
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
  round = 0,
) {
  const g = new THREE.Group();
  g.add(...parts);
  g.position.set(hx + x, base + y, z);
  g.rotation.y = round;
  g.updateMatrixWorld(true);
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) into.push(o);
  });
}

/** plants, and furniture under the board and on the west wall */
function furnish(
  /** @type {Floor} */ floor,
  /** @type {Paints} */ p,
  /** @type {() => number} */ roll,
  /** @type {THREE.Mesh[]} */ things,
  /** @type {Block} */ solid,
) {
  const { b, w, hx, base, half } = floor;
  /** @type {Point[]} */
  const spots = [
    [-half + 0.6, -half + 0.6],
    [-half + 0.6, half - 0.6],
    [w % 2 ? 2.2 : -2.2, half - 0.55],
  ];
  spots.forEach(([x, z], i) => {
    const plant = pick(PLANTS, w + b * 4 + i * 2)(p);
    place(floor, things, plant, x, 0, z, roll() * TAU);
    solid(hx + x - 0.3, z - 0.3, hx + x + 0.3, z + 0.3, base, base + 1);
  });
  const n = w + b,
    side = w % 2 ? 3 : -3,
    west = -half + 0.25;
  const [first, second] = [
    pick(FURNITURE, n),
    pick(FURNITURE, n + 1 + (w % 3)),
  ];
  place(floor, things, first.build(p), 0, 0, west);
  solid(hx - 1.1, -half, hx + 1.1, -half + 0.48, base, base + first.tall);
  place(floor, things, second.build(p), west, 0, side, PI / 2);
  const [x0, x1] = [hx - half, hx - half + 0.48];
  solid(x0, side - 1.1, x1, side + 1.1, base, base + second.tall);
}

/** two pictures on the south wall and one on the west, across from the furniture */
function hangPictures(
  /** @type {Floor} */ floor,
  /** @type {Paints} */ p,
  /** @type {() => number} */ roll,
  /** @type {THREE.Mesh[]} */ things,
) {
  const { b, w, half } = floor,
    wall = half - 0.03;
  /** @type {[number, number, number][]} */
  const spots = [
    [-3.35, wall, PI],
    [3.35, wall, PI],
    [-wall, w % 2 ? -3 : 3, PI / 2],
  ];
  spots.forEach(([x, z, round], i) => {
    const picture = [
      box(WIDE + 0.12, HIGH + 0.12, 0.05, dark),
      box(WIDE, HIGH, 0.02, pageMat, 0, 0, 0.025),
      ...pick(PICTURES, w + b * 3 + i * 2)(p, roll),
    ];
    place(floor, things, picture, x, 2.4, z, round);
  });
}

/**
 * Decorate one floor.
 * @param {THREE.Group} group drawn with this floor's items
 * @param {Floor} floor
 * @param {Block} solid
 */
export function decorate(group, floor, solid) {
  const { hue, b, w, height, rings } = floor,
    roll = dice(b * 97 + w);
  /** @type {Paints} */
  const p = {
    main: paint(hsl(hue, 0.5, 0.42)),
    pale: paint(hsl(hue, 0.4, 0.74)),
    other: paint(hsl(hue + 0.45 + (w % 3) * 0.07, 0.5, 0.55)),
    leaf: paint(hsl(0.27 + roll() * 0.12, 0.42, 0.34)),
  };
  /** @type {THREE.Mesh[]} */
  const things = [];
  /** @type {THREE.Mesh[]} */
  const bulbs = [];
  furnish(floor, p, roll, things, solid);
  hangPictures(floor, p, roll, things);
  for (const [x, z] of rings) {
    const { shade, bulb } = pick(LAMPS, w + b * 3)(p, height - LAMP_AT);
    place(floor, things, shade, x, LAMP_AT, z);
    place(floor, bulbs, bulb, x, LAMP_AT, z);
  }
  group.add(layFloor(floor), merge(things, thingMat, true));
  if (rings.length) group.add(merge(bulbs, lampMat), lightPools(floor));
}
