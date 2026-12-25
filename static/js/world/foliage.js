// @ts-check
// Plants: trees, bushes, ferns, ivy and flowers. Leaves and petals are pictures
// on small cards (leaves-map.js), on stems and branches with a shape of their own.
import * as THREE from "three";
import {
  ACROSS,
  BLADE,
  BOUGH,
  DOWN,
  FROND,
  IVY,
  PETAL,
  SPIKE,
  TUFT,
  TWIG,
} from "./leaves-map.js";
import { leafMat, paint } from "./materials.js";
import { cyl, mesh } from "./solids.js";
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
export const bark = paint(0x6b5a4a, "bark"),
  rock = paint(0xa3957c, "cliff"),
  sawn = paint(0xc09a68, "wood"),
  stalk = paint(0x4f7a35),
  pollen = paint(0xf0b83c);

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
  add(at, along, side, face, root, tip, look = TWIG) {
    const n = this.count,
      left = (look % ACROSS) / ACROSS,
      low = Math.floor(look / ACROSS) / DOWN;
    for (const [s, t] of [
      [-1, 0],
      [1, 0],
      [-1, 1],
      [1, 1],
    ]) {
      const p = at.clone().addScaledVector(side, s).addScaledVector(along, t);
      this.corner(p, face, t ? tip : root);
      this.uv.push(
        left + (s < 0 ? 0.002 : 0.998) / ACROSS,
        low + (0.002 + t * 0.98) / DOWN,
      );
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

/** a cut log lying along x, with its bark on and its rings showing */
export const log = (/** @type {number} */ r, /** @type {number} */ long) => {
  const parts = [cyl(r, long, bark, 0, 0, 0, r * 1.06, 14)];
  for (const s of [-1, 1])
    parts.push(
      cyl(r * 0.88, 0.02, sawn, 0, s * (long / 2 + 0.004), 0, r * 0.88, 14),
      cyl(r * 0.5, 0.02, bark, 0, s * (long / 2 + 0.007), 0, r * 0.5, 14),
      cyl(r * 0.44, 0.02, sawn, 0, s * (long / 2 + 0.01), 0, r * 0.44, 14),
    );
  for (const o of parts) {
    o.position.set(-o.position.y, 0, 0);
    o.rotation.z = Math.PI / 2;
  }
  return parts;
};

/** a weathered boulder: a ball worn down by a dozen flat faces @param {() => number} roll */
export function boulder(/** @type {number} */ r, roll) {
  const cuts = Array.from({ length: 13 }, () => ({
    way: V(roll() - 0.5, (roll() - 0.4) * 0.9, roll() - 0.5).normalize(),
    at: 0.68 + roll() * 0.26,
  }));
  const geo = new THREE.IcosahedronGeometry(1, 4),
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
  geo.computeVertexNormals(); // no corner is shared: flat faces, like the cliffs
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
        BOUGH,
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

const tint = (/** @type {Shades} */ [dark, bright]) =>
  [dark, bright].map((c) => new THREE.Color(c));
/** a leaf or frond that bends over, in `n` pieces @param {Sprays} leaves
 * @param {{ at: THREE.Vector3, out: THREE.Vector3, long: number, wide: number, lift: number, droop: number, look: number, shades: THREE.Color[], tone?: number }} o */
function arching(
  leaves,
  { at, out, long, wide, lift, droop, look, shades, tone = 1 },
) {
  const [dark, bright] = shades,
    along = out.clone().setY(lift).setLength(long),
    side = V(-out.z, 0, out.x).setLength(wide),
    face = V(-out.x * lift, 1, -out.z * lift).normalize(),
    n = leaves.count;
  leaves.add(
    at,
    along,
    side,
    face,
    dark.clone().multiplyScalar(0.7),
    bright.clone().multiplyScalar(tone),
    look,
  );
  // bend it: two more corners half way, lifted above the straight line
  const p = leaves.position,
    uv = leaves.uv,
    mid = leaves.count;
  for (const c of [0, 1]) {
    const [i, j] = [n + c, n + c + 2];
    const half = [0, 1, 2].map(
      (k) => (p[i * 3 + k] + p[j * 3 + k]) / 2 + (k === 1 ? droop * long : 0),
    );
    leaves.corner(
      V(...half),
      face,
      dark.clone().lerp(bright, 0.55).multiplyScalar(tone),
    );
    uv.push((uv[i * 2] + uv[j * 2]) / 2, (uv[i * 2 + 1] + uv[j * 2 + 1]) / 2);
  }
  leaves.index.splice(-6);
  leaves.index.push(n, n + 1, mid + 1, n, mid + 1, mid);
  leaves.index.push(mid, mid + 1, n + 3, mid, n + 3, n + 2);
}

/** a fern: fronds arching from one crown @param {() => number} roll */
export function fern(roll, size = 0.7, x = 0, y = 0, z = 0) {
  const leaves = new Sprays(),
    shades = tint(GREENS[Math.floor(roll() * 3)]);
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4 + roll() * 0.4,
      inner = i / 17;
    arching(leaves, {
      at: V(x, y, z),
      out: V(Math.cos(a), 0, Math.sin(a)),
      long: size * (1.05 - inner * 0.35) * (0.85 + roll() * 0.3),
      wide: size * 0.24,
      lift: 0.25 + inner * 1.7,
      droop: 0.2 - inner * 0.08,
      ...{ look: FROND, shades, tone: 0.7 + roll() * 0.4 },
    });
  }
  return leaves.sprays();
}

/** dune grass @param {() => number} roll */
export function dune(
  roll,
  size = 0.8,
  shades = /** @type {Shades} */ ([0x7d8450, 0xd8cf94]),
) {
  const leaves = new Sprays();
  const [dark, bright] = tint(shades);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI + roll() * 0.4,
      lean = V((roll() - 0.5) * 0.5, 1, (roll() - 0.5) * 0.5);
    leaves.add(
      V((roll() - 0.5) * 0.25, -0.04, (roll() - 0.5) * 0.25),
      lean.setLength(size * (0.8 + roll() * 0.4)),
      V(Math.cos(a), 0, Math.sin(a)).setLength(size * 0.5),
      V(0, 1, 0),
      dark,
      bright,
      TUFT,
    );
  }
  return [leaves.sprays()];
}

/** a trail of ivy leaves hanging on a wall: `out` is the way the wall faces
 * @param {Sprays} leaves @param {THREE.Vector3} at @param {THREE.Vector3} out @param {() => number} roll */
export function ivySprig(leaves, at, out, roll, long = 0.5, kind = 0) {
  const [dark, bright] = tint(GREENS[kind]),
    flat = V(-out.z, 0, out.x);
  const along = flat
    .clone()
    .multiplyScalar((roll() - 0.5) * 1.8)
    .add(V(0, roll() * 1.3 - 0.75, 0))
    .addScaledVector(out, 0.22)
    .setLength(long * (0.8 + roll() * 0.5));
  leaves.add(
    at,
    along,
    out
      .clone()
      .cross(along)
      .setLength(long * 0.5),
    out
      .clone()
      .add(V(0, 0.5, 0))
      .normalize(),
    dark.clone().multiplyScalar(0.8),
    bright.clone().multiplyScalar(0.6 + roll() * 0.45),
    IVY,
  );
}

/** the kinds of flower: petals in a ring, how far open, how long and wide
 * @type {{ n: number, open: number, wide: number, rows: number }[]} */
const HEADS = [
  { n: 5, open: 0.55, wide: 0.62, rows: 2 }, // a wild rose
  { n: 13, open: 0.12, wide: 0.24, rows: 1 }, // a daisy
  { n: 6, open: 1.5, wide: 0.5, rows: 1 }, // a tulip
];
/** a flower with its head at height `tall`: a rose, a daisy, a tulip or, for
 * every fourth `kind`, a spike of bells */
export function flower(
  /** @type {() => number} */ roll,
  /** @type {number} */ x,
  /** @type {number} */ z,
  /** @type {number} */ tall,
  /** @type {number} */ kind,
  size = 0.14,
) {
  const leaves = new Sprays(),
    shades = tint(PETALS[kind % PETALS.length]),
    [low, high] = tint(GREENS[0]),
    look = kind % 4;
  const lean = V((roll() - 0.5) * 0.25, 1, (roll() - 0.5) * 0.25),
    foot = V(x, 0, z),
    head = foot.clone().addScaledVector(lean, tall);
  // leaves from the foot, and one on the stem
  for (let i = 0; i < 4; i++) {
    const a = i * 2.2 + kind + roll();
    arching(leaves, {
      at: i < 3 ? foot : foot.clone().addScaledVector(lean, tall * 0.4),
      out: V(Math.cos(a), 0, Math.sin(a)),
      long: tall * (i < 3 ? 0.55 : 0.32),
      wide: tall * (i < 3 ? 0.13 : 0.09),
      ...{ lift: 1.3, droop: 0.16, look: BLADE, shades: [low, high] },
      tone: 0.8 + roll() * 0.3,
    });
  }
  const stem = cyl(0.008, tall, stalk, 0, 0, 0, 0.013, 5);
  stem.position.copy(foot).lerp(head, 0.5);
  stem.quaternion.setFromUnitVectors(V(0, 1, 0), lean.clone().normalize());
  if (look === 3) {
    for (const a of [0.3, 1.35, 2.4])
      leaves.add(
        head.clone().addScaledVector(lean, -size * 1.6),
        lean.clone().setLength(size * 4),
        V(Math.cos(a), 0, Math.sin(a)).setLength(size * 1.1),
        V(0, 1, 0),
        shades[0],
        shades[1],
        SPIKE,
      );
    return [leaves.sprays(), stem];
  }
  blossom(leaves, head, size, HEADS[look], shades, roll);
  if (look === 2) return [leaves.sprays(), stem];
  const middle = mesh(new THREE.SphereGeometry(size * 0.24, 7, 5), pollen);
  middle.position.copy(head).addScaledVector(lean, size * 0.08);
  middle.scale.y = 0.6;
  return [leaves.sprays(), stem, middle];
}
/** a ring or two of petals @param {Sprays} leaves */
function blossom(
  leaves,
  /** @type {THREE.Vector3} */ head,
  /** @type {number} */ size,
  /** @type {typeof HEADS[0]} */ { n, open, wide, rows },
  /** @type {THREE.Color[]} */ shades,
  /** @type {() => number} */ roll,
) {
  for (let row = 0; row < rows; row++)
    for (let i = 0; i < n; i++) {
      const a = ((i + row / 2 + (n === 6 ? 0 : roll() * 0.2)) / n) * TAU,
        out = V(Math.cos(a), 0, Math.sin(a));
      arching(leaves, {
        at: head.clone().addScaledVector(out, size * 0.05),
        ...{ out, long: size * (1.15 - row * 0.35), wide: size * wide },
        ...{ lift: open + row * 0.7, droop: open > 1 ? -0.12 : 0.07 },
        ...{ look: PETAL, shades, tone: 0.92 + roll() * 0.16 },
      });
    }
}

/** give a mushroom's rim a slow wave */
function wavy(
  /** @type {THREE.BufferGeometry} */ geo,
  /** @type {number} */ s,
  /** @type {number} */ wave,
) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [u, w] = [p.getX(i), p.getZ(i)],
      far = Math.hypot(u, w) / (0.44 * s),
      a = Math.atan2(w, u);
    const rim = 1 + 0.07 * far * Math.sin(a * 3 + wave);
    p.setXYZ(
      i,
      u * rim,
      p.getY(i) + 0.035 * s * far * far * Math.sin(a * 5 + wave),
      w * rim,
    );
  }
  geo.computeVertexNormals();
  return geo;
}

/** a mushroom's cap from rim to crown, 1 high with its stalk */
const DOME = /** @type {[number, number][]} */ ([
  [0.43, 0],
  [0.445, 0.05],
  [0.4, 0.17],
  [0.29, 0.29],
  [0.15, 0.36],
  [0.05, 0.4],
  [0.001, 0.405],
]);
/** wild mushrooms: a domed cap with a wavy rim, gills under it, a bent stalk */
export function toadstool(
  /** @type {number} */ x,
  /** @type {number} */ z,
  /** @type {number} */ s,
  /** @type {() => number} */ roll,
) {
  const top = 0.62 * s,
    wave = roll() * TAU,
    lean = (roll() - 0.5) * 0.25;
  const cap = DOME.map(([a, b]) => new THREE.Vector2(a * s, b * s));
  const gills = new THREE.CylinderGeometry(
      0.42 * s,
      0.09 * s,
      0.09 * s,
      72,
      1,
      true,
    ),
    p = gills.attributes.position;
  for (let i = 0; i < p.count; i++)
    if (i % 2 && p.getY(i) < 0) p.setY(i, p.getY(i) + 0.05 * s);
  const parts = [
    mesh(
      wavy(new THREE.LatheGeometry(cap, 26), s, wave),
      CAP,
      x + lean * s * 0.6,
      top,
      z,
    ),
    mesh(wavy(gills, s, wave), GILL, x + lean * s * 0.6, top - 0.035 * s, z),
    cyl(
      0.07 * s,
      0.66 * s,
      PALE,
      x + lean * s * 0.3,
      0.31 * s,
      z,
      0.12 * s,
      10,
    ),
    cyl(
      0.1 * s,
      0.035 * s,
      PALE,
      x + lean * s * 0.42,
      0.47 * s,
      z,
      0.14 * s,
      14,
    ),
  ];
  parts[2].rotation.z = -lean;
  return parts;
}
const CAP = paint(0x9c5f3c, "bark"),
  GILL = paint(0xc9ab84),
  PALE = paint(0xdccfb4, "plaster");
