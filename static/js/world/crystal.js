// @ts-check
// Crystals: six-sided shards with a light of their own, darker at the root.
import * as THREE from "three";
import { glowPaint } from "./materials.js";
import { mesh } from "./solids.js";

const shine = glowPaint(0xffffff);
/** one shard, `h` high and `r` thick, standing at 0 @param {number} h @param {number} r
 * @param {THREE.Color} color @param {(() => number)} roll */
export function shard(h, r, color, roll) {
  /** @type {number[]} */ const position = [],
    /** @type {number[]} */ tints = [];
  const white = new THREE.Color(0xffffff),
    c = new THREE.Color();
  const corner = (
    /** @type {number} */ k,
    /** @type {number} */ wide,
    /** @type {number} */ y,
  ) => {
    const a = (k / 6) * Math.PI * 2;
    return [Math.cos(a) * r * wide, y * h, Math.sin(a) * r * wide, y];
  };
  for (let k = 0; k < 6; k++) {
    const side = 0.55 + 0.6 * roll();
    const [a, b] = [corner(k, 0.7, -0.1), corner(k + 1, 0.7, -0.1)],
      [d, e] = [corner(k, 1, 0.68), corner(k + 1, 1, 0.68)],
      top = [r * 0.15, h, 0, 1];
    const facets = [
      [a, d, b, 1],
      [b, d, e, 1],
      [d, top, e, 1.35],
    ];
    for (const [p, q, s, more] of /** @type {any[]} */ (facets))
      for (const [x, y, z, up] of [p, q, s]) {
        position.push(x, y, z);
        c.copy(color)
          .multiplyScalar(side * more * (0.25 + 0.75 * Math.max(0, up)))
          .lerp(white, up > 0.9 ? 0.35 : 0);
        tints.push(c.r, c.g, c.b);
      }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(tints, 3));
  geo.computeVertexNormals();
  return mesh(geo, shine);
}
/** a cluster of them, the tallest in the middle @param {number} h @param {THREE.Color} color @param {() => number} roll */
export function crystals(h, color, roll) {
  return Array.from({ length: 6 }, (_, i) => {
    const a = i * 2.4 + roll(),
      out = i ? 0.28 * h * (0.6 + 0.6 * roll()) : 0,
      s = shard(
        h * (i ? 0.35 + 0.4 * roll() : 1),
        h * (i ? 0.1 : 0.14),
        color,
        roll,
      );
    s.position.set(Math.cos(a) * out, 0, Math.sin(a) * out);
    s.rotation.set(Math.sin(a) * out * 0.7, 0, -Math.cos(a) * out * 0.7);
    return s;
  });
}
