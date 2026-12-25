// @ts-check
// The great willow on the first planet: a twisted trunk, long limbs that bend
// over, and strands that hang from them almost to the ground.
import * as THREE from "three";
import { HOME, surface } from "../core/planets.js";
import { dice } from "./decor.js";
import { Sprays, bark, clump } from "./foliage.js";
import { ACROSS, DOWN, STRAND } from "./leaves-map.js";
import { shine } from "./lamps.js";
import { willowMat } from "./materials.js";
import { layers, outlines } from "./outline.js";
import { outside, place, worlds } from "./place.js";
import { mesh } from "./solids.js";

const TAU = Math.PI * 2,
  roll = dice(97),
  between = (/** @type {number} */ a, /** @type {number} */ b) =>
    a + (b - a) * roll();
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const FORK = 10; // how high the trunk divides

/** a limb along some points, thinning from r0 to r1, with ridges in its bark
 * @param {THREE.Vector3[]} points @param {number} r0 @param {number} r1 */
function limb(points, r0, r1, rows = 22, sides = 12, flare = 0) {
  const curve = new THREE.CatmullRomCurve3(points),
    frames = curve.computeFrenetFrames(rows, false);
  const geo = new THREE.CylinderGeometry(1, 1, 1, sides, rows, true),
    p = geo.attributes.position;
  for (let j = 0; j <= rows; j++) {
    const t = j / rows,
      at = curve.getPointAt(t),
      r = r0 + (r1 - r0) * t ** 0.8;
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * TAU,
        twist = a * 5 + t * 5;
      const wide =
        r * (1 + 0.1 * Math.sin(twist)) +
        flare * Math.max(0, 1 - t * 3.2) ** 2 * (0.7 + 0.6 * Math.cos(a * 6));
      // level at the foot, or one side of it would stand clear of the ground
      const level = flare ? THREE.MathUtils.smoothstep(t, 0.06, 0.3) : 1;
      const out = frames.normals[j]
        .clone()
        .multiplyScalar(Math.cos(a) * wide)
        .addScaledVector(frames.binormals[j], Math.sin(a) * wide)
        .add(at);
      out.y = at.y + (out.y - at.y) * level;
      // the cylinder's rows run from its top down
      p.setXYZ((rows - j) * (sides + 1) + i, out.x, out.y, out.z);
    }
  }
  geo.computeVertexNormals();
  return { curve, part: mesh(geo, bark) };
}

/** the smaller boughs of one limb
 * @param {THREE.CatmullRomCurve3} from @param {THREE.Vector3} out
 * @param {THREE.Mesh[]} parts @param {THREE.CatmullRomCurve3[]} curves */
function fork(from, out, parts, curves) {
  for (const [t, side] of [
    [0.42, 1],
    [0.55, -1],
    [0.68, 1],
    [0.5, 0.2],
  ]) {
    const at = from.getPointAt(t),
      way = V().copy(out);
    way
      .applyAxisAngle(V(0, 1, 0), side * between(0.6, 1.0))
      .multiplyScalar(between(4.5, 7));
    const half = V(0, 1.5, 0).add(at).addScaledVector(way, 0.5),
      end = V(0, 0.7, 0).add(at).add(way);
    const twig = limb([at, half, end], ...[0.3, 0.06, 9, 7]);
    parts.push(twig.part);
    curves.push(twig.curve);
  }
}
/** the limbs and boughs: what is drawn, and the curves the strands hang from */
function wood() {
  const base = limb(
    [
      V(0, -1.3, 0),
      V(0, 0.4, 0),
      V(0.8, 3.4, 0.4),
      V(-0.5, 7, 0.3),
      V(0, FORK + 1.4, 0),
    ],
    ...[2.6, 2.1, 34, 48, 4.6],
  );
  const parts = [base.part];
  /** @type {THREE.CatmullRomCurve3[]} */ const curves = [];
  // nine that spread, and four more that rise in the middle
  const n = 9;
  for (let i = 0; i < n + 4; i++) {
    const top = i >= n,
      a = ((i + between(-0.2, 0.2)) / (top ? 4 : n)) * TAU,
      out = V(Math.sin(a), 0, Math.cos(a)),
      reach = top ? between(6, 8) : between(14, 17.5),
      high = top ? between(27, 30) : between(19, 24.5);
    const at = (/** @type {number} */ far, /** @type {number} */ y, turn = 0) =>
      V(Math.sin(a + turn) * far, y, Math.cos(a + turn) * far);
    const bend = between(-0.25, 0.25);
    const main = limb(
      [
        out
          .clone()
          .multiplyScalar(0.6)
          .setY(FORK - 0.8),
        at(2.2, FORK + 2.6),
        at(reach * 0.45, high * 0.88, bend * 0.5),
        at(reach * 0.78, high * 0.96, bend),
        at(reach, high * 0.7, bend * 1.3),
      ],
      ...[1.25, 0.15],
    );
    parts.push(main.part);
    curves.push(main.curve);
    fork(main.curve, out, parts, curves);
  }
  return { parts, curves };
}

const SHADES = [
  [0x16505c, 0x7fd8c4],
  [0x1a5064, 0x86d2dc],
  [0x24507a, 0x9cc4ee],
].map((pair) => pair.map((c) => new THREE.Color(c)));
const CROWN = /** @type {import("./foliage.js").Shades} */ ([
  0x174a5a, 0x74ccc0,
]);
/** the strands: long thin cards, one below another, and how each corner looks */
class Strands {
  /** @type {number[]} */ position = [];
  /** @type {number[]} */ normal = [];
  /** @type {number[]} */ color = [];
  /** @type {number[]} */ uv = [];
  /** @type {number[]} */ hang = [];
  /** @type {number[]} */ lamp = [];
  /** @type {number[]} */ index = [];
  tint = new THREE.Color();
  /** @param {THREE.Vector3} foot of the tree */
  constructor(foot) {
    this.foot = foot;
    this.light = shine(outside[HOME.i].lamps);
  }
  /** one corner: s to the side, t up the picture, `down` metres below `from`
   * @param {THREE.Vector3} p @param {THREE.Vector3} face @param {number} s @param {number} t
   * @param {number} down @param {THREE.Color[]} shades @param {number} tone */
  corner(p, face, s, t, down, [dark, bright], tone) {
    this.position.push(p.x, p.y, p.z);
    this.normal.push(face.x, face.y, face.z);
    const deep = Math.min(1, down / 15);
    this.tint
      .copy(dark)
      .lerp(bright, 0.12 + 0.75 * deep * tone)
      .multiplyScalar(0.55 + 0.45 * deep)
      .toArray(this.color, this.color.length);
    this.uv.push(
      ((STRAND % ACROSS) + (s < 0 ? 0.004 : 0.996)) / ACROSS,
      (Math.floor(STRAND / ACROSS) + 0.004 + t * 0.99) / DOWN,
    );
    this.hang.push(Math.max(0, down));
    const { x, y, z } = this.foot;
    this.lamp.push(this.light(p.x + x, p.y + y, p.z + z, 0, 0.3, 0));
  }
  /** let one down from a bough @param {THREE.Vector3} from */
  add(from) {
    const shades = SHADES[roll() < 0.62 ? 0 : roll() < 0.6 ? 1 : 2],
      far = Math.hypot(from.x, from.z);
    // shorter in the middle, where you walk up to the trunk
    // and parted where the path comes in
    const gate = from.z > 0 && Math.abs(from.x) < 3.2 ? 5 : 0;
    const full = from.y - between(2, 4) - Math.max(0, 11 - far) - gate,
      long = full * (roll() < 0.4 ? 1 : between(0.3, 0.9));
    if (long < 1.5) return;
    const turn = roll() * TAU,
      tone = between(0.75, 1.1),
      n = Math.ceil(long / between(2.0, 2.6)),
      face = V(from.x, 6, from.z).normalize();
    for (let k = 0; k < n; k++) {
      const first = this.position.length / 3,
        w = 0.5 * (1 - 0.35 * (k / n)),
        a = turn + k * 0.5;
      for (const t of [1, 0])
        for (const s of [-1, 1]) {
          const down = ((k + t) * long) / n - (1 - t) * 0.12;
          const p = V(s * w * Math.cos(a), -down, s * w * Math.sin(a)).add(
            from,
          );
          this.corner(p, face, s, t, down, shades, tone);
        }
      this.index.push(first, first + 1, first + 3);
      this.index.push(first, first + 3, first + 2);
    }
  }
  mesh() {
    const geo = new THREE.BufferGeometry(),
      put = (
        /** @type {string} */ name,
        /** @type {number[]} */ list,
        /** @type {number} */ size,
      ) => geo.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
    put("position", this.position, 3);
    put("normal", this.normal, 3);
    put("color", this.color, 3);
    put("uv", this.uv, 2);
    put("hang", this.hang, 1);
    put("lamp", this.lamp, 1);
    geo.setIndex(this.index);
    const drawn = new THREE.Mesh(geo, willowMat);
    drawn.position.copy(this.foot);
    drawn.castShadow = drawn.receiveShadow = true;
    return drawn;
  }
}
/** strands along every bough @param {THREE.CatmullRomCurve3[]} curves @param {THREE.Vector3} foot */
function strands(curves, foot) {
  const all = new Strands(foot);
  for (const [i, curve] of curves.entries()) {
    const main = i % 5 === 0,
      n = Math.round(curve.getLength() * 2.6),
      start = main ? 0.4 : 0.15;
    for (let k = 0; k < n; k++) {
      const at = curve.getPointAt(start + (1 - start) * ((k + roll()) / n));
      all.add(at.add(V(between(-0.5, 0.5), 0, between(-0.5, 0.5))));
    }
  }
  return all.mesh();
}

/** plant it on top of the first planet; the lamps there must be known */
export function plantWillow() {
  const { parts, curves } = wood();
  place(HOME, parts, {
    ...{ x: 0, z: 0, sunk: 0, reach: 9 },
    solids: outlines(
      parts.slice(0, 1), // the trunk
      [...layers(-1.2, 3, 0.3), ...layers(4, FORK + 1.4, 1.2)],
      48,
    ),
  });
  // a crown of leaves over the boughs, where the strands begin
  const leaves = new Sprays();
  for (const [i, curve] of curves.entries())
    for (const t of i % 5 ? [0.45, 0.95] : [0.4, 0.6, 0.8, 1]) {
      const at = curve.getPointAt(t).add(V(0, 0.5, 0));
      clump(leaves, at, between(2.3, 3.4), CROWN, roll, 1.5, 0.8);
    }
  place(HOME, [leaves.sprays()], { x: 0, z: 0, sunk: 0 });
  worlds[HOME.i].add(strands(curves, V(...surface(HOME, 0, 0))));
}
