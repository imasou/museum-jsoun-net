// @ts-check
// Many small raised pieces gathered into one mesh: the
// boards of a floor, the leaves of a tree. Each is a flat shape with its edge
// rolled over, and darker where it meets what is behind it.
import * as THREE from "three";
import { paint } from "./materials.js";
import { mesh } from "./solids.js";

/** @typedef {[number, number]} Point */
const V = () => new THREE.Vector3();

/** corners and triangles, collected until there is a mesh to make */
export class Gather {
  /** @type {number[]} */ position = [];
  /** @type {number[]} */ normal = [];
  /** @type {number[]} */ color = [];
  /** @type {number[]} */ index = [];
  get count() {
    return this.position.length / 3;
  }
  /** @param {THREE.Vector3} p @param {THREE.Vector3} n @param {THREE.Color} c */
  corner(p, n, c, shade = 1) {
    this.position.push(p.x, p.y, p.z);
    this.normal.push(n.x, n.y, n.z);
    this.color.push(c.r * shade, c.g * shade, c.b * shade);
  }
  /** @param {THREE.Material} made the corners have their own colours, so it is white
   * @param {number} [along] the axis the grain runs along, if it cannot be told */
  mesh(made = paint(0xffffff), along) {
    const geo = new THREE.BufferGeometry();
    for (const name of /** @type {const} */ (["position", "normal", "color"]))
      geo.setAttribute(name, new THREE.Float32BufferAttribute(this[name], 3));
    geo.setIndex(this.index);
    geo.userData.along = along;
    return mesh(geo, made);
  }
}

export class Tiles extends Gather {
  /**
   * @param {THREE.Vector3[]} points its outline, convex, going round either way
   * @param {THREE.Vector3} out roughly the way it faces
   * @param {THREE.Color} color
   * @param {number} lift how far it stands out
   * @param {number} edge how wide the rolled edge is
   */
  add(points, out, color, lift, edge, shade = 1) {
    const n = points.length,
      first = this.count,
      middle = V();
    for (const p of points) middle.addScaledVector(p, 1 / n);
    const up = V()
      .crossVectors(
        V().subVectors(points[1], points[0]),
        V().subVectors(points[2], points[0]),
      )
      .normalize();
    const flip = up.dot(out) < 0;
    if (flip) up.negate();
    for (const p of points) {
      const away = V().subVectors(p, middle),
        far = away.length();
      away.divideScalar(far);
      this.corner(
        p,
        V().copy(away).addScaledVector(up, 0.6).normalize(),
        color,
        0.72 * shade,
      );
      const top = V()
        .copy(p)
        .addScaledVector(away, -Math.min(edge * 1.3, far * 0.45))
        .addScaledVector(up, lift);
      this.corner(
        top,
        V().copy(up).addScaledVector(away, 0.22).normalize(),
        color,
        shade,
      );
    }
    const face = (
      /** @type {number} */ a,
      /** @type {number} */ b,
      /** @type {number} */ c,
    ) =>
      flip
        ? this.index.push(first + a, first + c, first + b)
        : this.index.push(first + a, first + b, first + c);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      face(i * 2, j * 2, i * 2 + 1);
      face(i * 2 + 1, j * 2, j * 2 + 1);
      if (i > 1) face(1, i * 2 - 1, i * 2 + 1);
    }
  }
}

/** a few shades of one colour @param {THREE.Color} color @param {number[]} by */
export const shades = (color, by) =>
  by.map((k) => color.clone().multiplyScalar(k));

/**
 * Boards laid over a level rectangle, running north to south.
 * @param {Tiles} tiles
 * @param {{ x0: number, z0: number, x1: number, z1: number }} area
 * @param {number} y
 * @param {THREE.Color[]} colors
 */
export function boards(
  tiles,
  { x0, z0, x1, z1 },
  y,
  colors,
  up = 1,
  wide = 0.4,
  long = 1.7,
) {
  const n = Math.max(1, Math.round((x1 - x0) / wide)),
    out = new THREE.Vector3(0, up, 0);
  for (let i = 0; i < n; i++) {
    const [a, b] = [
      x0 + ((x1 - x0) * i) / n + 0.006,
      x0 + ((x1 - x0) * (i + 1)) / n - 0.006,
    ];
    for (let k = -2; z0 + k * long < z1; k++) {
      const start = z0 + k * long + ((i * 2.3) % (2 * long));
      const [c, d] = [Math.max(z0, start), Math.min(z1, start + long - 0.008)];
      if (d - c < 0.05) continue;
      const ring = /** @type {Point[]} */ ([
        [a, c],
        [b, c],
        [b, d],
        [a, d],
      ]);
      tiles.add(
        ring.map(([x, z]) => new THREE.Vector3(x, y, z)),
        out,
        colors[(i * 5 + (k + 2) * 3) % colors.length],
        0.014,
        0.014,
      );
    }
  }
}

/** stones of one colour, no two quite the same @param {THREE.Color} color */
export const stonesOf = (color) => shades(color, [1, 0.94, 1.05, 0.97, 0.89]);

/**
 * Rows of stones over a wall. `at` turns (along, up) into a place in the world
 * and `out` gives the way the wall faces there; `gaps` lists what a row must
 * leave free, as [from, to] along it.
 * @param {Tiles} tiles
 * @param {{ from: number, to: number, y0: number, y1: number, row?: number, long?: number, lift?: number,
 *   colors: THREE.Color[], roll: () => number,
 *   at: (a: number, y: number) => THREE.Vector3, out: (a: number) => THREE.Vector3,
 *   gaps?: (y0: number, y1: number) => Point[] }} wall
 */
export function courses(tiles, wall) {
  const { from, to, y0, y1, colors, roll, at, out, gaps } = wall,
    { row = 0.42, long = 0.72, lift = 0.035 } = wall;
  const rows = Math.max(1, Math.round((y1 - y0) / row)),
    high = (y1 - y0) / rows;
  const nudge = () => (roll() - 0.5) * 0.12 * row;
  /** one row between two gaps @type {(a0: number, a1: number, y: number, odd: number) => void} */
  const fill = (a0, a1, y, odd) => {
    const n = Math.max(1, Math.round((a1 - a0) / long)),
      wide = (a1 - a0) / n;
    // joints move sideways from row to row, but not the ends
    const joint = (/** @type {number} */ i) =>
      i === 0
        ? a0
        : i === n
          ? a1
          : a0 + wide * (i + (odd ? 0.25 : -0.25) + (roll() - 0.5) * 0.4);
    let left = joint(0);
    for (let i = 1; i <= n; i++) {
      const [a, right] = [left + 0.01, joint(i)],
        b = right - 0.01,
        [c, d] = [y + 0.008, y + high - 0.008];
      left = right;
      if (b - a < 0.06) continue;
      tiles.add(
        [
          at(a, c + nudge()),
          at(b, c + nudge()),
          at(b, d + nudge()),
          at(a, d + nudge()),
        ],
        out((a + b) / 2),
        colors[Math.floor(roll() * colors.length)],
        lift * (0.5 + roll()),
        high * 0.1,
      );
    }
  };
  for (let r = 0; r < rows; r++) {
    const y = y0 + r * high;
    let a = from;
    const free = (gaps?.(y, y + high) ?? []).sort((p, q) => p[0] - q[0]);
    for (const [g0, g1] of free) {
      if (g0 - a > 0.08) fill(a, g0, y, r % 2);
      a = Math.max(a, g1);
    }
    if (to - a > 0.08) fill(a, to, y, r % 2);
  }
}
