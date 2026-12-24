// @ts-check
// Leaves, and what is made of them: bushes, trees, ivy and flowers. A leaf is a
// folded diamond, dark at its stalk and bright at its tip, like the grass.
import * as THREE from "three";
import { leafMat, paint } from "./materials.js";
import { ball, cyl, mesh } from "./solids.js";
import { Gather } from "./tiles.js";

const TAU = Math.PI * 2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** @typedef {[THREE.ColorRepresentation, THREE.ColorRepresentation]} Shades dark and bright */
export const GREENS = /** @type {Shades[]} */ ([
  [0x48683a, 0xa9c46a],
  [0x4b7039, 0x9cbd62],
  [0x5a6f38, 0xbcc474],
]);
export const FIR = /** @type {Shades} */ ([0x2a5f48, 0x8cc47c]);
const PETALS = /** @type {Shades[]} */ ([
  [0x96304f, 0xd9849c],
  [0xc08426, 0xecca6a],
  [0xc9bfd6, 0xf6f2e6],
  [0x5c4590, 0xa98fd0],
]);
const bark = paint(0x6b5a4a, "bark"),
  rock = paint(0x8a8276, "stone"),
  stalk = paint(0x4f7a35),
  pollen = paint(0xf0b83c);

/** many leaves gathered into one mesh */
export class Leaves extends Gather {
  /**
   * @param {THREE.Vector3} at the stalk's end
   * @param {THREE.Vector3} along where it points, as long as the leaf
   * @param {THREE.Vector3} face the way it looks, for the light
   * @param {number} wide
   * @param {THREE.Color} dark
   * @param {THREE.Color} bright
   */
  add(at, along, face, wide, dark, bright) {
    const side = V()
        .crossVectors(along, face)
        .setLength(wide / 2),
      fold = face.clone().setLength(wide * 0.22);
    const middle = at.clone().addScaledVector(along, 0.45),
      n = this.count;
    const half = dark.clone().lerp(bright, 0.55);
    for (const [p, c] of /** @type {[THREE.Vector3, THREE.Color][]} */ ([
      [at, dark],
      [middle.clone().add(side).add(fold), half],
      [middle.clone().sub(side).add(fold), half],
      [at.clone().add(along), bright],
    ]))
      this.corner(p, face, c);
    // seen from both sides
    this.index.push(n, n + 1, n + 3, n, n + 3, n + 2);
    this.index.push(n, n + 3, n + 1, n, n + 2, n + 3);
  }
}

/** sprays of leaves: each a flat picture of a twig (leaves-map.js) */
export class Sprays extends Gather {
  /** @type {number[]} */ uv = [];
  /**
   * @param {THREE.Vector3} at where the stem starts
   * @param {THREE.Vector3} along which way it grows, as long as the spray
   * @param {THREE.Vector3} side to its right, half its width
   * @param {THREE.Vector3} face the way it looks, for the light
   * @param {THREE.Color} root @param {THREE.Color} tip
   */
  add(at, along, side, face, root, tip, fir = false) {
    const n = this.count,
      left = fir ? 0.5 : 0;
    for (const [s, t] of [
      [-1, 0],
      [1, 0],
      [-1, 1],
      [1, 1],
    ]) {
      const p = at.clone().addScaledVector(side, s).addScaledVector(along, t);
      this.corner(p, face, t ? tip : root);
      this.uv.push(left + (s < 0 ? 0.002 : 0.498), t);
    }
    this.index.push(n, n + 1, n + 3, n, n + 3, n + 2);
  }
  sprays() {
    const m = this.mesh(leafMat);
    m.geometry.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    return m;
  }
}

/** a head of leaves: twigs growing outwards from all through it, darker inside
 * and below @param {Sprays} leaves @param {THREE.Vector3} middle @param {number} r
 * @param {Shades} shades @param {() => number} roll @param {number} long of a twig */
export function clump(leaves, middle, r, shades, roll, long, thick = 1) {
  const n = Math.round((thick * 26 * r * r) / (long * long)) + 4;
  const [dark, bright] = shades.map((c) => new THREE.Color(c));
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n,
      a = i * 2.39996 + roll() * 0.9,
      s = Math.sqrt(1 - y * y);
    const out = V(s * Math.cos(a), y, s * Math.sin(a)),
      deep = 0.15 + 0.85 * Math.sqrt(roll()); // how near the outside it ends
    const along = out
      .clone()
      .add(V((roll() - 0.5) * 1.5, (roll() - 0.3) * 0.9, (roll() - 0.5) * 1.5))
      .setLength(long * (0.8 + roll() * 0.4));
    const at = middle
      .clone()
      .addScaledVector(out, r * deep * 0.95)
      .addScaledVector(along, -0.55);
    const side = V(roll() - 0.5, roll() - 0.5, roll() - 0.5)
      .cross(along)
      .setLength(long * 0.5);
    const sun = (0.25 + 0.75 * deep) * (0.6 + 0.4 * y) * (0.75 + roll() * 0.4);
    const face = out
      .clone()
      .add(V(0, 0.45, 0))
      .normalize();
    leaves.add(
      at,
      along,
      side,
      face,
      dark.clone().multiplyScalar(0.5 + 0.4 * sun),
      dark.clone().lerp(bright, Math.max(0, Math.min(1, sun * 1.1))),
    );
  }
}

/** a small bush, for pots and flower beds */
export function bush(
  /** @type {number} */ r,
  /** @type {() => number} */ roll,
  x = 0,
  y = 0,
  z = 0,
  kind = 0,
) {
  const leaves = new Sprays(),
    at = V(x, y, z),
    shades = GREENS[kind % GREENS.length];
  clump(leaves, at, r * 0.85, shades, roll, Math.max(0.16, r * 0.75), 1.4);
  return [leaves.sprays()];
}

/** a trunk that leans a little, with roots spreading at its foot */
function trunk(
  /** @type {number} */ r,
  /** @type {number} */ h,
  /** @type {THREE.Vector3} */ lean,
) {
  const geo = new THREE.CylinderGeometry(1, 1, h, 15, 7);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / h + 0.5,
      a = Math.atan2(p.getZ(i), p.getX(i)),
      flare = Math.max(0, 1 - t * 4) ** 2;
    const wide =
      r *
      (1.05 - 0.5 * t + flare * (0.7 + 0.75 * Math.cos(a * 5))) *
      Math.hypot(p.getX(i), p.getZ(i));
    p.setXYZ(
      i,
      wide * Math.cos(a) + lean.x * t * t,
      t * h - 0.06,
      wide * Math.sin(a) + lean.z * t * t,
    );
  }
  geo.computeVertexNormals();
  return mesh(geo, bark);
}
/** a branch from `a` to `b` */
function branch(
  /** @type {THREE.Vector3} */ a,
  /** @type {THREE.Vector3} */ b,
  /** @type {number} */ r,
) {
  const way = b.clone().sub(a);
  const m = cyl(r * 0.5, way.length(), bark, 0, 0, 0, r, 7);
  m.position.copy(a).addScaledVector(way, 0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), way.normalize());
  return m;
}

/** a broad leafy tree @param {() => number} roll */
export function leafyTree(roll) {
  const tall = 2.7 + roll() * 0.9,
    lean = V((roll() - 0.5) * 1.1, 0, (roll() - 0.5) * 1.1),
    shades = GREENS[Math.floor(roll() * GREENS.length)];
  const leaves = new Sprays(),
    top = V(lean.x, tall, lean.z);
  /** @type {THREE.Object3D[]} */
  const parts = [trunk(0.34, tall + 0.7, lean)];
  // forks: each limb ends in a head of leaves, with smaller ones on its twigs
  const n = 5 + Math.floor(roll() * 2);
  for (let i = 0; i <= n; i++) {
    const a = ((i + roll() * 0.6) / n) * TAU,
      d = i < n ? 1.25 + roll() * 0.6 : 0.2;
    const from = top.clone().setY(tall - 0.9 + roll() * 0.6),
      at = V(
        d * Math.cos(a),
        tall + (i < n ? 0.5 + roll() * 1.1 : 2),
        d * Math.sin(a),
      ).add(lean),
      elbow = from
        .clone()
        .lerp(at, 0.5)
        .add(V(0, -0.22, 0));
    parts.push(branch(from, elbow, 0.15), branch(elbow, at, 0.085));
    clump(
      leaves,
      at,
      i < n ? 0.75 + roll() * 0.25 : 1.05,
      shades,
      roll,
      0.24,
      0.62,
    );
    for (let k = 0; k < 2; k++) {
      const twig = at
        .clone()
        .add(
          V((roll() - 0.5) * 1.7, 0.15 + roll() * 0.5, (roll() - 0.5) * 1.7),
        );
      parts.push(branch(elbow, twig, 0.05));
      clump(leaves, twig, 0.42 + roll() * 0.2, shades, roll, 0.75, 1.7);
    }
  }
  return [...parts, leaves.sprays()];
}

/** a weathered boulder: a ball worn down by a dozen flat faces @param {() => number} roll */
export function boulder(/** @type {number} */ r, roll) {
  const cuts = Array.from({ length: 13 }, () => ({
    way: V(roll() - 0.5, (roll() - 0.4) * 0.9, roll() - 0.5).normalize(),
    at: 0.68 + roll() * 0.26,
  }));
  const geo = new THREE.SphereGeometry(1, 30, 20),
    p = geo.attributes.position,
    out = V();
  for (let i = 0; i < p.count; i++) {
    out.fromBufferAttribute(p, i).normalize();
    let far = 1;
    for (const { way, at } of cuts) {
      const facing = out.dot(way);
      if (facing > 0.1) far = Math.min(far, at / facing);
    }
    far += 0.02 * Math.sin(out.x * 9 + out.y * 7) * Math.sin(out.z * 8);
    p.setXYZ(
      i,
      out.x * far * r,
      out.y * far * r * 0.72,
      out.z * far * r * 0.85,
    );
  }
  geo.computeVertexNormals();
  return mesh(geo, rock, 0, r * 0.28, 0);
}

/** a fir: rows of drooping boughs @param {() => number} roll */
export function firTree(roll) {
  const leaves = new Sprays(),
    high = 6.3 + roll() * 1.6,
    rows = 14;
  const [dark, bright] = FIR.map((c) => new THREE.Color(c));
  /** @type {THREE.Object3D[]} */
  const parts = [trunk(0.27, high * 0.8, V())];
  for (let k = 0; k < rows; k++) {
    const t = k / rows,
      r = 2.05 * (1 - t) ** 0.85 + 0.12,
      y = 2.3 + t * (high - 2.15),
      n = Math.round(7 + 13 * (1 - t));
    for (let i = 0; i < n * 2; i++) {
      const a = ((i / 2 + (k % 2) / 2 + roll() * 0.35) / n) * TAU,
        inner = i % 2; // a shorter bough between each two
      const out = V(Math.cos(a), 0, Math.sin(a));
      const long = r * (inner ? 0.72 : 0.95 + roll() * 0.2);
      const at = V(0, y + 0.32 * r + (inner ? 0.12 : 0), 0).addScaledVector(
        out,
        r * 0.1,
      );
      const along = out
        .clone()
        .multiplyScalar(long)
        .add(V(0, -0.42 * long - 0.1, 0));
      const face = V(out.x * 0.6, 0.85, out.z * 0.6).normalize();
      const tone = 0.75 + roll() * 0.35;
      const wide = 0.24 + long * 0.26;
      leaves.add(
        at,
        along.multiplyScalar(1.08),
        V(-out.z * wide, 0, out.x * wide),
        face,
        dark.clone().multiplyScalar(0.55),
        dark.clone().lerp(bright, (0.4 + 0.5 * t) * tone),
        true,
      );
    }
  }
  const core = mesh(
    new THREE.ConeGeometry(0.5, high - 2.4, 9),
    paint(0x1d3b2e),
    0,
    high / 2 + 1.3,
    0,
  );
  return [...parts, core, leaves.sprays()];
}

/** a flower with petals and two leaves, its head at height `tall` */
export function flower(
  /** @type {() => number} */ roll,
  /** @type {number} */ x,
  /** @type {number} */ z,
  /** @type {number} */ tall,
  /** @type {number} */ kind,
  size = 0.14,
) {
  const leaves = new Leaves(),
    [dark, bright] = PETALS[kind % PETALS.length].map(
      (c) => new THREE.Color(c),
    ),
    n = 6 + (kind % 2) * 2;
  const tilt = V((roll() - 0.5) * 0.7, 1, (roll() - 0.5) * 0.7).normalize(),
    head = V(x, tall, z);
  const spin = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), tilt);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const along = V(Math.cos(a), 0.35, Math.sin(a))
      .applyQuaternion(spin)
      .setLength(size);
    leaves.add(head, along, tilt, size * 0.75, dark, bright);
  }
  const [low, high] = GREENS[0].map((c) => new THREE.Color(c));
  for (const s of [0, 2.4]) {
    const along = V(Math.cos(s + kind), 1.1, Math.sin(s + kind)).setLength(
      tall * 0.42,
    );
    leaves.add(V(x, tall * 0.12, z), along, V(0, 1, 0), 0.09, low, high);
  }
  return [
    leaves.mesh(),
    cyl(0.011, tall, stalk, x, tall / 2, z, 0.016, 5),
    mesh(
      new THREE.IcosahedronGeometry(size * 0.3, 1),
      pollen,
      x + tilt.x * 0.02,
      tall + 0.02,
      z + tilt.z * 0.02,
    ),
  ];
}

/** fat toadstools with spots and a skirt */
export function toadstool(
  /** @type {number} */ x,
  /** @type {number} */ z,
  /** @type {number} */ s,
  /** @type {() => number} */ roll,
) {
  const red = paint(0x8f4a38),
    pale = paint(0xe2d6bd),
    under = paint(0xcbb28c);
  const cap = [
    [0.02, 0.4],
    [0.2, 0.37],
    [0.36, 0.25],
    [0.44, 0.08],
    [0.42, 0],
    [0.3, 0.03],
  ].map(([a, b]) => new THREE.Vector2(a * s, b * s));
  const top = 0.62 * s;
  const spots = Array.from({ length: 9 }, (_, i) => {
    const a = i * 2.4,
      r = (0.08 + (i / 9) * 0.32) * s,
      y = top + s * 0.41 * Math.sqrt(1 - (r / (0.45 * s)) ** 2);
    const spot = ball(
      (0.035 + roll() * 0.03) * s,
      pale,
      x + r * Math.cos(a),
      y - 0.01,
      z + r * Math.sin(a),
    );
    spot.scale.y = 0.5;
    return spot;
  });
  return [
    mesh(new THREE.LatheGeometry(cap.reverse(), 18), red, x, top, z),
    cyl(0.31 * s, 0.03 * s, under, x, top + 0.02 * s, z, 0.1 * s, 16),
    cyl(0.085 * s, 0.68 * s, pale, x, 0.32 * s, z, 0.15 * s, 10),
    cyl(0.1 * s, 0.07 * s, pale, x, 0.45 * s, z, 0.17 * s, 10),
    ...spots,
  ];
}
