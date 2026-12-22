// @ts-check
// The things to be remembered: a book shape, or a cue object from things.js.
import { std } from "./clouds.js";
import * as THREE from "three";
import { BUILDS } from "./things.js";
import { box, pageMat } from "./materials.js";

export const dark = std(0x2b2b30, 0.6);

// ---- books and pages -----------------------------------------------------------------
/**
 * @param {string} kind
 * @param {THREE.ColorRepresentation} color
 */
export function makeObj(kind, color) {
  // lies flat: the group's origin sits on the surface it rests on
  const cover = std(new THREE.Color(color), 0.45);
  const g = new THREE.Group(),
    o = new THREE.Group();
  const build = /** @type {Record<string, import("./things.js").Build>} */ (
    BUILDS
  )[kind];
  if (build) {
    // whatever the builder does, rest the lowest point on the table
    o.add(...build(cover, pageMat, dark));
    o.position.y = -new THREE.Box3().setFromObject(o).min.y;
    return g.add(o);
  }
  let lift = 0.08;
  if (kind === "open") {
    const l = box(0.5, 0.02, 0.7, pageMat, -0.26, 0.04, 0),
      r = box(0.5, 0.02, 0.7, pageMat, 0.26, 0.04, 0);
    l.rotation.z = 0.08;
    r.rotation.z = -0.08;
    g.add(box(1.1, 0.03, 0.76, cover, 0, 0.015, 0), l, r);
    lift = 0;
  } else if (kind === "page") {
    g.add(
      box(0.62, 0.86, 0.01, pageMat),
      box(0.4, 0.04, 0.012, cover, 0, 0.25, 0),
      box(0.4, 0.04, 0.012, cover, 0, 0.1, 0),
    );
    g.rotation.x = -Math.PI / 2;
    lift = 0.006;
  } else if (kind === "stack") {
    for (let i = 0; i < 3; i++) {
      const b = box(
        0.8 - i * 0.06,
        0.14,
        0.55,
        i % 2 ? cover : pageMat,
        0,
        (i - 1) * 0.15,
        0,
      );
      b.rotation.y = i * 0.35;
      g.add(b);
    }
    lift = 0.22;
  } else {
    g.add(
      box(0.56, 0.76, 0.02, cover, 0, 0, 0.07),
      box(0.56, 0.76, 0.02, cover, 0, 0, -0.07),
      box(0.52, 0.72, 0.12, pageMat, 0.02, 0, 0),
      box(0.03, 0.76, 0.16, cover, -0.27, 0, 0),
    );
    g.rotation.x = -Math.PI / 2;
  }
  g.position.y = lift;
  o.add(g);
  return o;
}
