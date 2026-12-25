// @ts-check
// Ornament in the manner of old ironwork and stonework: mouldings, fluted and
// twisted shafts, scrolls, carved leaves, tracery. Everything man-made on the
// island is trimmed with it.
import * as THREE from "three";
import { flame } from "./fire.js";
import { box, ironMat, paint, paleStoneMat } from "./materials.js";
import { ball, cyl, mesh, turn } from "./solids.js";

const TAU = Math.PI * 2;
/** @typedef {THREE.Material} M */
export const brassMat = paint(0xb08a42);

/** a shape turned on a lathe, from [radius, height] pairs, bottom first */
export const lathe = (
  /** @type {[number, number][]} */ outline,
  /** @type {M} */ m,
  x = 0,
  y = 0,
  z = 0,
  sides = 16,
) =>
  mesh(
    new THREE.LatheGeometry(
      outline.map(([r, h]) => new THREE.Vector2(r, h)),
      sides,
    ),
    m,
    x,
    y,
    z,
  );

/** a shaft from y up `h`, thinner at the top, its side cut by `cuts` grooves
 * that go round `twist` times */
export function shaft(
  /** @type {number} */ r,
  /** @type {number} */ h,
  /** @type {M} */ m,
  x = 0,
  y = 0,
  z = 0,
  { cuts = 8, deep = 0.12, twist = 0, taper = 0.85 } = {},
) {
  const geo = new THREE.CylinderGeometry(
      1,
      1,
      h,
      cuts * 4,
      twist ? Math.ceil(twist * 14) : 1,
      true,
    ),
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / h + 0.5,
      a = Math.atan2(p.getZ(i), p.getX(i));
    const groove = Math.abs(Math.cos(((a + t * twist * TAU) * cuts) / 2)),
      wide = r * (1 + (taper - 1) * t) * (1 - deep * (1 - groove) ** 1.5);
    p.setXYZ(i, wide * Math.cos(a), t * h, wide * Math.sin(a));
  }
  geo.computeVertexNormals();
  return mesh(geo, m, x, y, z);
}

/** a rod bent through some points */
export const rod = (
  /** @type {[number, number, number][]} */ points,
  /** @type {number} */ r,
  /** @type {M} */ m,
  steps = 14,
  sides = 6,
) =>
  mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))),
      steps,
      r,
      sides,
    ),
    m,
  );

/** an iron scroll in the xy plane: from the origin out along x, curling `up`
 * (1) or down (-1) into a spiral with a bead in its eye */
export function scroll(
  /** @type {number} */ size,
  up = 1,
  /** @type {M} */ m = ironMat,
  thick = size * 0.055,
) {
  /** @type {[number, number, number][]} */
  const points = [[0, 0, 0]];
  for (let i = 0; i <= 13; i++) {
    const a = -Math.PI / 2 + i * 0.62,
      r = size * 0.33 * (1 - i / 15);
    points.push([
      size * 0.62 + r * Math.cos(a),
      up * (size * 0.42 + r * Math.sin(a)),
      0,
    ]);
  }
  const [ex, ey] = points[points.length - 1];
  return [
    rod(points, thick, m, 30, 6),
    mesh(new THREE.SphereGeometry(thick * 2, 8, 6), m, ex, ey, 0),
  ];
}

/** turn a few parts together about the upright axis, then move them */
export function set(
  /** @type {THREE.Mesh[]} */ parts,
  x = 0,
  y = 0,
  z = 0,
  round = 0,
) {
  const way = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 1, 0),
    round,
  );
  for (const o of parts) {
    o.position.applyQuaternion(way);
    o.position.x += x;
    o.position.y += y;
    o.position.z += z;
    o.quaternion.premultiply(way);
  }
  return parts;
}
/** `n` copies of what `make` gives, evenly round an upright axis */
export const round = (
  /** @type {number} */ n,
  /** @type {(i: number) => THREE.Mesh[]} */ make,
  start = 0,
) =>
  Array.from({ length: n }, (_, i) =>
    set(make(i), 0, 0, 0, start + (i / n) * TAU),
  ).flat();

/** a carved acanthus leaf growing up the z side of a post and curling outwards */
export function acanthus(
  /** @type {number} */ wide,
  /** @type {number} */ high,
  /** @type {M} */ m,
  curl = 0.5,
) {
  const [across, up] = [4, 5],
    geo = new THREE.PlaneGeometry(1, 1, across, up),
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2,
      t = p.getY(i) + 0.5;
    // three lobes a side, and a rib up the middle
    const width =
      wide *
      0.5 *
      Math.sin(Math.min(1, 0.22 + t * 0.95) * Math.PI) ** 0.6 *
      (0.8 + 0.2 * Math.abs(Math.sin(t * 9.5)));
    const out =
      high * curl * t ** 3 +
      wide * 0.12 * (1 - Math.abs(u)) -
      wide * 0.1 * u * u;
    p.setXYZ(
      i,
      u * width,
      high * (t - curl * 0.55 * Math.max(0, t - 0.7) ** 1.2 * 2),
      out,
    );
  }
  geo.computeVertexNormals();
  // the same leaf again, seen from behind
  const n = p.count,
    index = [.../** @type {THREE.BufferAttribute} */ (geo.index).array],
    normal = geo.attributes.normal;
  const both = new THREE.BufferGeometry();
  both.setAttribute(
    "position",
    new THREE.Float32BufferAttribute([...p.array, ...p.array], 3),
  );
  both.setAttribute(
    "normal",
    new THREE.Float32BufferAttribute(
      [...normal.array, ...[...normal.array].map((v) => -v)],
      3,
    ),
  );
  const back = [];
  for (let i = 0; i < index.length; i += 3)
    back.push(index[i] + n, index[i + 2] + n, index[i + 1] + n);
  both.setIndex([...index, ...back]);
  return mesh(both, m);
}
/** a ring of such leaves round a post of radius `r`, standing at y */
export const leafRing = (
  /** @type {number} */ n,
  /** @type {number} */ r,
  /** @type {number} */ high,
  /** @type {M} */ m,
  y = 0,
  curl = 0.5,
) =>
  round(n, () => {
    const leaf = acanthus((TAU * r) / n / 0.85, high, m, curl);
    leaf.position.set(0, y, r);
    return [leaf];
  });

/** a column with a moulded foot and a carved capital, `h` high in all */
export function column(
  /** @type {number} */ r,
  /** @type {number} */ h,
  /** @type {M} */ m,
  x = 0,
  y = 0,
  z = 0,
  /** @type {{ cuts?: number, deep?: number, twist?: number }} */ cut = {},
) {
  const cap = r * 2.4,
    foot = r * 1.5;
  return set(
    [
      box(r * 3.1, r * 0.6, r * 3.1, m, 0, r * 0.3, 0),
      lathe(
        [
          [r * 1.45, r * 0.6],
          [r * 1.52, r * 0.78],
          [r * 1.4, r * 0.98],
          [r * 1.12, r * 1.05],
          [r * 1.1, r * 1.18],
          [r * 1.24, r * 1.3],
          [r * 1.18, r * 1.42],
          [r, foot],
        ],
        m,
      ),
      shaft(r, h - cap - foot, m, 0, foot, 0, cut),
      lathe(
        [
          [r * 0.86, h - cap],
          [r * 1.06, h - cap + r * 0.1],
          [r * 0.86, h - cap + r * 0.24],
          [r * 0.92, h - r * 1.3],
          [r * 1.4, h - r * 0.4],
        ],
        m,
      ),
      ...leafRing(8, r * 0.9, r * 1.25, m, h - cap + r * 0.2, 0.45),
      ...leafRing(4, r * 0.96, r * 1.9, m, h - cap + r * 0.25, 0.6),
      box(r * 3, r * 0.42, r * 3, m, 0, h - r * 0.21, 0),
    ],
    x,
    y,
    z,
  );
}

/** a carved flower, facing z */
export const rosette = (
  /** @type {number} */ r,
  /** @type {M} */ m,
  x = 0,
  y = 0,
  z = 0,
) => [
  turn(
    lathe(
      [
        [r, 0],
        [r, r * 0.16],
        [r * 0.86, r * 0.24],
        [r * 0.8, r * 0.12],
        [0, r * 0.12],
      ],
      m,
      x,
      y,
      z,
      14,
    ),
    Math.PI / 2,
  ),
  ...Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * TAU,
      petal = mesh(new THREE.SphereGeometry(r * 0.3, 7, 5), m);
    petal.position.set(
      x + r * 0.42 * Math.cos(a),
      y + r * 0.42 * Math.sin(a),
      z + r * 0.14,
    );
    petal.scale.set(1.15, 0.72, 0.6);
    petal.rotation.z = a;
    return petal;
  }),
  mesh(new THREE.SphereGeometry(r * 0.2, 8, 6), m, x, y, z + r * 0.24),
];

/** a four-leafed opening in stone or iron, facing z */
export const quatrefoil = (
  /** @type {number} */ r,
  /** @type {M} */ m,
  x = 0,
  y = 0,
  z = 0,
  thick = r * 0.13,
) =>
  [0, 1, 2, 3].map((i) => {
    const a = (i * Math.PI) / 2,
      o = mesh(
        new THREE.TorusGeometry(r * 0.5, thick, 6, 12, Math.PI * 1.25),
        m,
        x + r * 0.46 * Math.cos(a),
        y + r * 0.46 * Math.sin(a),
        z,
      );
    o.rotation.z = a - Math.PI * 0.625;
    return o;
  });

/** a tall point for a roof or a post: beads, a bulb and a spike */
export const finial = (
  /** @type {number} */ s,
  /** @type {M} */ m,
  x = 0,
  y = 0,
  z = 0,
) =>
  lathe(
    [
      [0.3, 0],
      [0.32, 0.06],
      [0.14, 0.14],
      [0.1, 0.26],
      [0.22, 0.34],
      [0.27, 0.46],
      [0.2, 0.58],
      [0.08, 0.66],
      [0.06, 0.8],
      [0.13, 0.86],
      [0.05, 0.94],
      [0, 1.5],
    ].map(([r, h]) => [r * s, h * s]),
    m,
    x,
    y,
    z,
    10,
  );

/** a roof with an ogee curve, a vent and a finial, on eaves at y1 */
const lanternRoof = (
  /** @type {number} */ s,
  /** @type {M} */ m,
  /** @type {number} */ y1,
) => [
  lathe(
    [
      [0.24 * s, y1 - 0.01 * s],
      [0.235 * s, y1 + 0.03 * s],
      [0.16 * s, y1 + 0.07 * s],
      [0.1 * s, y1 + 0.15 * s],
      [0.07 * s, y1 + 0.2 * s],
      [0.1 * s, y1 + 0.215 * s],
      [0.1 * s, y1 + 0.24 * s],
      [0.03 * s, y1 + 0.3 * s],
    ],
    m,
    0,
    0,
    0,
    6,
  ),
  finial(0.16 * s, m, 0, y1 + 0.28 * s, 0),
];
/** an iron lantern with a flame in it, six-sided, its middle at y = 0 */
export function lantern(/** @type {number} */ s, /** @type {M} */ m = ironMat) {
  const [low, top] = [0.115 * s, 0.185 * s],
    [y0, y1] = [-0.22 * s, 0.22 * s];
  const hoop = (/** @type {number} */ r, /** @type {number} */ y) =>
    turn(
      mesh(new THREE.TorusGeometry(r, 0.014 * s, 5, 6), m, 0, y, 0),
      Math.PI / 2,
    );
  return [
    lathe(
      [
        [0, y0 - 0.15 * s],
        [0.03 * s, y0 - 0.12 * s],
        [0.03 * s, y0 - 0.06 * s],
        [0.13 * s, y0 - 0.02 * s],
        [0.14 * s, y0 + 0.01 * s],
        [0, y0 + 0.02 * s],
      ],
      m,
      0,
      0,
      0,
      12,
    ),
    hoop(low + 0.01 * s, y0 + 0.02 * s),
    hoop(top + 0.01 * s, y1),
    hoop((low + top * 2) / 3 + 0.008 * s, y1 - 0.14 * s),
    ...round(6, () => [
      rod(
        [
          [low, y0, 0],
          [(low + top) / 2, 0, 0],
          [top, y1, 0],
        ],
        0.011 * s,
        m,
        1,
        5,
      ),
      // a crest of little leaves along the eaves
      mesh(
        new THREE.ConeGeometry(0.022 * s, 0.09 * s, 5),
        m,
        top * 1.12,
        y1 + 0.06 * s,
        0,
      ),
    ]),
    ...lanternRoof(s, m, y1),
    cyl(0.028 * s, 0.1 * s, paint(0xf3e6c8), 0, y0 + 0.06 * s, 0, 0.03 * s, 8),
    ...flame(0.075 * s, 0.26 * s, 0, y0 + 0.11 * s, 0, 0.75 * s),
  ];
}

/** the ladder bar, and scrolls that carry the lantern */
const lampArms = (/** @type {number} */ neck) => [
  ...[0, Math.PI].flatMap((a) =>
    set(
      [
        rod(
          [
            [0, 0, 0],
            [0.18, 0, 0],
            [0.3, 0, 0],
          ],
          0.014,
          ironMat,
          2,
        ),
        mesh(new THREE.SphereGeometry(0.032, 8, 6), ironMat, 0.31, 0, 0),
      ],
      0,
      neck - 0.31,
      0,
      a,
    ),
  ),
  ...round(4, () => set(scroll(0.24, 1), 0.045, neck - 0.2, 0)),
];
const lampFoot = (/** @type {M} */ stone) => [
  lathe(
    [
      [0.33, -0.3],
      [0.33, 0.1],
      [0.29, 0.14],
      [0.29, 0.24],
      [0.22, 0.3],
      [0, 0.3],
    ],
    stone,
    0,
    0,
    0,
    8,
  ),
  lathe(
    [
      [0.19, 0.3],
      [0.2, 0.34],
      [0.15, 0.4],
      [0.13, 0.46],
      [0.165, 0.6],
      [0.17, 0.7],
      [0.12, 0.84],
      [0.085, 0.92],
      [0.115, 0.95],
      [0.115, 0.99],
      [0.07, 1.03],
    ],
    ironMat,
  ),
];
/** a street lamp: a stone foot, a fluted iron post with collars of leaves, and
 * a lantern whose flame is `high` above the ground */
export function lampPost(/** @type {number} */ high, /** @type {M} */ stone) {
  const neck = high - 0.42;
  return [
    ...lampFoot(stone),
    ...leafRing(8, 0.125, 0.3, ironMat, 0.45, 0.28),
    shaft(0.068, neck - 1.35, ironMat, 0, 1.02, 0, { deep: 0.22, taper: 0.8 }),
    lathe(
      [
        [0.05, neck - 0.36],
        [0.095, neck - 0.33],
        [0.095, neck - 0.29],
        [0.05, neck - 0.25],
        [0.045, neck - 0.1],
        [0.09, neck - 0.02],
        [0.05, neck + 0.06],
      ],
      ironMat,
    ),
    ...leafRing(6, 0.05, 0.2, ironMat, neck - 0.27, 0.55),
    ...lampArms(neck),
    ...set(lantern(1.15), 0, high, 0, Math.PI / 6),
  ];
}

/** half-round arch of wedge stones over an opening `wide` across, its spring at
 * y = 0, facing z @param {{ wide: number, rise: number, thick?: number, deep?: number, n?: number }} o */
export function arch(
  { wide, rise, thick = 0.34, deep = 0.3, n = 13 },
  m = paleStoneMat,
) {
  const at = (/** @type {number} */ t, out = 0) => {
    const a = Math.PI * (1 - t);
    return [(wide / 2 + out) * Math.cos(a), (rise + out) * Math.sin(a)];
  };
  /** @type {THREE.Mesh[]} */ const parts = [];
  for (let i = 0; i < n; i++) {
    const key = i === (n - 1) / 2,
      [x, y] = at((i + 0.5) / n, thick / 2),
      [x0, y0] = at(i / n, thick / 2),
      [x1, y1] = at((i + 1) / n, thick / 2);
    const stone = box(
      Math.hypot(x1 - x0, y1 - y0) * (key ? 1.15 : 0.95),
      thick * (key ? 1.45 : 1),
      deep * (key ? 1.35 : 1),
      m,
      x,
      y + (key ? 0.04 : 0),
      0,
    );
    stone.rotation.z = Math.atan2(y1 - y0, x1 - x0);
    parts.push(stone);
  }
  const hood = Array.from({ length: 15 }, (_, i) => {
    const [x, y] = at(i / 14, thick + 0.05);
    return /** @type {[number, number, number]} */ ([x, y, deep * 0.4]);
  });
  parts.push(rod(hood, 0.055, m, 28, 6));
  return parts;
}

/** a plain ball on a neck, for gate posts and chair backs */
export const knob = (
  /** @type {number} */ r,
  /** @type {M} */ m,
  x = 0,
  y = 0,
  z = 0,
) => [
  ball(r, m, x, y + r * 1.5, z),
  cyl(r * 0.45, r, m, x, y + r * 0.4, z, r * 0.8, 10),
];
