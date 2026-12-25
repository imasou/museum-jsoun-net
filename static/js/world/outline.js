// @ts-check
// Solids with the shape of what is drawn: a trunk with its roots, a boulder. The
// thing is cut into layers, and each layer gets the outline its triangles have
// there, hollows between the roots and all.
import * as THREE from "three";

/** @typedef {import("./bumps.js").Solid} Solid */
/** @typedef {[number, number]} Flat */

/** the corners of a mesh's triangles, as it stands @returns {THREE.Vector3[]} */
function corners(/** @type {THREE.Mesh} */ m) {
  const { index } = m.geometry,
    { position } = m.geometry.attributes;
  m.updateMatrix();
  return Array.from({ length: index?.count ?? position.count }, (_, i) =>
    new THREE.Vector3()
      .fromBufferAttribute(position, index ? index.getX(i) : i)
      .applyMatrix4(m.matrix),
  );
}
/** the part of a triangle between two heights, as points round it */
function between(
  /** @type {THREE.Vector3[]} */ triangle,
  /** @type {number} */ y0,
  /** @type {number} */ y1,
) {
  let points = triangle;
  for (const [y, side] of [
    [y0, 1],
    [y1, -1],
  ])
    points = points.flatMap((a, i) => {
      const b = points[(i + 1) % points.length],
        [p, q] = [(a.y - y) * side, (b.y - y) * side];
      const kept = p >= 0 ? [a] : [];
      if (p * q < 0) kept.push(a.clone().lerp(b, p / (p - q)));
      return kept;
    });
  return points;
}
/** how far out some shapes reach from their middle, each way round
 * @param {THREE.Vector3[][]} shapes @param {number} sides @returns {Flat[]} */
function around(shapes, sides) {
  const box = new THREE.Box3().setFromPoints(shapes.flat()),
    { x: cx, z: cz } = box.getCenter(new THREE.Vector3());
  const far = new Float32Array(sides),
    at = new THREE.Vector3();
  for (const points of shapes)
    points.forEach((a, i) => {
      const b = points[(i + 1) % points.length],
        n = Math.ceil(a.distanceTo(b) / 0.06) + 1;
      for (let k = 0; k < n; k++) {
        at.lerpVectors(a, b, k / n);
        const turn = Math.atan2(at.z - cz, at.x - cx) / (2 * Math.PI) + 1,
          side = Math.round(turn * sides) % sides;
        far[side] = Math.max(far[side], Math.hypot(at.x - cx, at.z - cz));
      }
    });
  return Array.from(far, (r, i) => {
    const a = (i / sides) * 2 * Math.PI,
      // nothing seen that way: as far as its neighbours
      own = r || (far[(i + 1) % sides] + far[(i + sides - 1) % sides]) / 2;
    return [cx + own * Math.cos(a), cz + own * Math.sin(a)];
  });
}
/** a solid with an outline @returns {Solid} */
function ringSolid(
  /** @type {Flat[]} */ ring,
  /** @type {number} */ y0,
  /** @type {number} */ y1,
) {
  const [xs, zs] = [ring.map((p) => p[0]), ring.map((p) => p[1])];
  return {
    ...{ x0: Math.min(...xs), x1: Math.max(...xs) },
    ...{ z0: Math.min(...zs), z1: Math.max(...zs) },
    ...{ y0, y1, on: true, ring },
  };
}
/** the solids of some meshes, cut at these heights
 * @param {THREE.Mesh[]} meshes @param {number[]} heights @returns {Solid[]} */
export function outlines(meshes, heights, sides = 24) {
  const all = meshes.flatMap(corners),
    /** @type {Solid[]} */ solids = [];
  heights.slice(1).forEach((y1, i) => {
    const y0 = heights[i],
      shapes = [];
    for (let k = 0; k < all.length; k += 3) {
      const shape = between(all.slice(k, k + 3), y0, y1);
      if (shape.length > 1) shapes.push(shape);
    }
    if (!shapes.length) return;
    // no higher than what is there
    const top = Math.max(...shapes.flat().map((p) => p.y));
    solids.push(ringSolid(around(shapes, sides), y0, top));
  });
  return solids;
}
/** the same solids, `size` times as big @returns {Solid[]} */
export const sized = (
  /** @type {Solid[]} */ solids,
  /** @type {number} */ size,
) =>
  solids.map((o) =>
    ringSolid(
      /** @type {Flat[]} */ (o.ring).map(([x, z]) => [x * size, z * size]),
      o.y0 * size,
      o.y1 * size,
    ),
  );
/** heights from a to b, `by` apart */
export const layers = (
  /** @type {number} */ a,
  /** @type {number} */ b,
  /** @type {number} */ by,
) =>
  Array.from(
    { length: Math.round((b - a) / by) + 1 },
    (_, i) => a + (i * (b - a)) / Math.round((b - a) / by),
  );
