// @ts-check
// Many small raised pieces gathered into one mesh: the
// boards of a floor, the leaves of a tree. Each is a flat shape with its edge
// rolled over, and darker where it meets what is behind it.
import * as THREE from "three";
import { paint } from "./materials.js";
import { mesh } from "./solids.js";

/** @typedef {[number, number]} Point */
const waste = paint(0xffffff); // the corners have their own colours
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
  mesh() {
    const geo = new THREE.BufferGeometry();
    for (const name of /** @type {const} */ (["position", "normal", "color"]))
      geo.setAttribute(name, new THREE.Float32BufferAttribute(this[name], 3));
    geo.setIndex(this.index);
    return mesh(geo, waste);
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
