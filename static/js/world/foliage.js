// @ts-check
// Leaves, and what is made of them: bushes, trees, ivy and flowers. A leaf is a
// folded diamond, dark at its stalk and bright at its tip, like the grass.
import * as THREE from "three";
import { paint } from "./materials.js";
import { ball, cyl, mesh } from "./solids.js";
import { Gather } from "./tiles.js";

const TAU = Math.PI * 2;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** @typedef {[THREE.ColorRepresentation, THREE.ColorRepresentation]} Shades dark and bright */
export const GREENS = /** @type {Shades[]} */ ([
  [0x35502c, 0x8faa58],
  [0x3a5a30, 0x83a352],
  [0x47592b, 0xa9b163],
]);
export const FIR = /** @type {Shades} */ ([0x2a5f48, 0x8cc47c]);
const PETALS = /** @type {Shades[]} */ ([
  [0x96304f, 0xd9849c],
  [0xc08426, 0xecca6a],
  [0xc9bfd6, 0xf6f2e6],
  [0x5c4590, 0xa98fd0],
]);
const bark = paint(0x67503f),
  rock = paint(0x857d70),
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

/** a round clump of leaves: a lumpy green ball, and leaves growing out of it that
 * lie over each other like feathers, all brighter towards the top
 * @param {Leaves} leaves @param {THREE.Vector3} middle @param {number} r
 * @param {Shades} shades @param {() => number} roll */
export function clump(leaves, middle, r, shades, roll, leaf = 0.42, thick = 1) {
  const n = Math.round((thick * 9 * r * r) / (leaf * leaf));
  const [dark, bright] = shades.map((c) => new THREE.Color(c));
  const sunny = (/** @type {number} */ y) =>
    0.38 + 0.5 * Math.max(0, 0.45 + 0.55 * y);
  const deep = (/** @type {number} */ y) =>
    dark
      .clone()
      .multiplyScalar(0.8)
      .lerp(bright, 0.5 * sunny(y));
  ballOf(leaves, middle, r, deep);
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n,
      a = i * 2.39996 + roll() * 0.6,
      s = Math.sqrt(1 - y * y);
    const out = V(s * Math.cos(a), y, s * Math.sin(a));
    // the stalk is inside the ball; the leaf lies down its side, its tip lifting
    const at = middle.clone().addScaledVector(out, r * 0.84);
    const along = V((roll() - 0.5) * 0.9, -0.8, (roll() - 0.5) * 0.9);
    along
      .addScaledVector(out, -along.dot(out))
      .setLength(1)
      .addScaledVector(out, 0.5 + roll() * 0.3)
      .setLength(leaf * (0.85 + roll() * 0.45));
    const sun = sunny(y) + roll() * 0.2;
    leaves.add(
      at,
      along,
      out,
      leaf * (0.62 + roll() * 0.25),
      deep(y), // it grows out of the ball, so starts in its colour
      deep(y).lerp(bright, Math.min(1, sun * sun)),
    );
  }
}
/** the ball a clump grows on
 * @param {Leaves} leaves @param {THREE.Vector3} middle @param {number} r
 * @param {(y: number) => THREE.Color} tone */
function ballOf(leaves, middle, r, tone) {
  const [round, high] = r > 0.6 ? [14, 9] : [8, 5],
    first = leaves.count;
  for (let j = 0; j <= high; j++)
    for (let i = 0; i <= round; i++) {
      const [t, a] = [(j / high) * Math.PI, (i / round) * TAU];
      const out = V(
        Math.sin(t) * Math.cos(a),
        Math.cos(t),
        Math.sin(t) * Math.sin(a),
      );
      const lump = 0.9 + 0.045 * Math.sin(a * 5 + j * 2.4) * Math.sin(t);
      leaves.corner(
        middle.clone().addScaledVector(out, r * lump),
        out,
        tone(out.y),
      );
      if (!i || !j) continue;
      const k = first + j * (round + 1) + i;
      leaves.index.push(
        k,
        k - round - 2,
        k - 1,
        k,
        k - round - 1,
        k - round - 2,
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
  const leaves = new Leaves(),
    at = V(x, y, z),
    shades = GREENS[kind % GREENS.length];
  clump(leaves, at, r, shades, roll, Math.max(0.1, r * 0.42), 0.8);
  return [leaves.mesh()];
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
  const leaves = new Leaves(),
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
      clump(leaves, twig, 0.42 + roll() * 0.2, shades, roll, 0.22, 0.62);
    }
  }
  return [...parts, leaves.mesh()];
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
  const leaves = new Leaves(),
    high = 6.3 + roll() * 1.6,
    rows = 11;
  const [dark, bright] = FIR.map((c) => new THREE.Color(c));
  /** @type {THREE.Object3D[]} */
  const parts = [trunk(0.27, high * 0.6, V())];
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
      leaves.add(
        at,
        along,
        face,
        0.3 + r * 0.24,
        dark.clone().multiplyScalar(0.7),
        dark.clone().lerp(bright, (0.45 + 0.5 * t) * tone),
      );
    }
  }
  const core = mesh(
    new THREE.ConeGeometry(1.0, high - 2, 9),
    paint(FIR[0]),
    0,
    high / 2 + 1.2,
    0,
  );
  return [...parts, core, leaves.mesh()];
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
