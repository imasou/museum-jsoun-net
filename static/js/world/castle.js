// @ts-check
// The outside of a building: stone below and timber framing above, a turret at
// each corner, a chimney, ivy, and a tiled roof over the terrace.
import * as THREE from "three";
import { FLOOR_HEIGHT, HALL_HALF, WALL_THICKNESS } from "../core/config.js";
import { flameMat } from "./lamps.js";
import {
  box,
  floorMat,
  ironMat,
  paint,
  paleStoneMat,
  rockMat,
  stoneMat,
  timberMat,
} from "./materials.js";
import { GREENS, Leaves } from "./foliage.js";
import { PLANKS, SHINGLE } from "./skins.js";
import { cone, cyl } from "./solids.js";

/**
 * `put` adds a mesh to the building, `solid` something to bump into.
 * @typedef {{ hx: number, floors: number, tile: THREE.Material, darkTile: THREE.Material,
 *   roll: () => number, put: (...parts: THREE.Mesh[]) => void,
 *   solid: (o: { x0: number, z0: number, x1: number, z1: number, y0: number, y1: number }) => void,
 *   pillar: (x: number, z: number, r: number, y0: number, y1: number) => void }} Site
 */

const FACE = HALL_HALF + WALL_THICKNESS / 2, // from the middle to the outer wall faces
  TURRET_AT = 10.6,
  TURRET_R = 1.25;

/** a roof like a witch's hat: rows of shingles, steep at the top, spreading at
 * the eaves, and a little bent */
function tiledCone(
  /** @type {Site} */ { put, tile, darkTile, roll },
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
  /** @type {number} */ r,
  /** @type {number} */ h,
  /** @type {number} */ rows,
  sides = 20,
  turned = 0,
) {
  const wide = (/** @type {number} */ t) =>
    r * (0.8 * (1 - t) ** 1.25 + 0.2 * (1 - t) ** 6);
  const [bx, bz] =
    sides > 4 ? [(roll() - 0.5) * 0.7, (roll() - 0.5) * 0.7] : [0, 0];
  for (let i = 0; i < rows; i++) {
    const [t0, t1] = [i / rows, (i + 1) / rows],
      bend = ((t0 + t1) / 2) ** 3;
    const row = cyl(
      wide(t1),
      h / rows + 0.06,
      i % 3 === 1 ? darkTile : tile,
      x + bx * bend,
      y + (h * (i + 0.5)) / rows,
      z + bz * bend,
      wide(t0) + 0.07,
      sides,
    );
    row.rotation.y = turned;
    put(row);
  }
}

/** stones that stand out from a round or flat wall */
function studs(
  /** @type {Site} */ { put, roll },
  /** @type {number} */ n,
  /** @type {() => [number, number, number, number]} */ where,
) {
  for (let i = 0; i < n; i++) {
    const [x, y, z, facing] = where();
    const m = box(
      0.35 + roll() * 0.4,
      0.24 + roll() * 0.14,
      0.2,
      i % 3 ? rockMat : paleStoneMat,
      x,
      y,
      z,
    );
    m.rotation.set(0, facing, (roll() - 0.5) * 0.08);
    put(m);
  }
}

/** round towers at the corners, with pointed roofs @param {Site} site */
function turrets(site) {
  const { hx, floors, put, pillar } = site,
    top = floors * FLOOR_HEIGHT + 2.4;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const [x, z] = [hx + sx * TURRET_AT, sz * TURRET_AT];
      const tall = top + (sz < 0 ? 2.5 : 0); // the back pair stands higher
      put(
        cyl(
          TURRET_R,
          tall + 0.1,
          stoneMat,
          x,
          tall / 2 - 0.05,
          z,
          TURRET_R + 0.1,
        ),
      );
      for (let w = 1; w <= floors; w += 2)
        put(cyl(TURRET_R + 0.12, 0.3, paleStoneMat, x, w * FLOOR_HEIGHT, z));
      put(cyl(TURRET_R + 0.3, 0.5, paleStoneMat, x, tall, z, TURRET_R));
      tiledCone(site, x, tall + 0.2, z, TURRET_R + 0.75, 5, 9);
      put(cone(0.06, 1.2, ironMat, x, tall + 5.4, z, 6));
      put(cyl(TURRET_R + 0.32, 0.9, stoneMat, x, tall - 0.6, z, TURRET_R)); // it widens under the roof
      studs(site, 44, () => {
        const a = site.roll() * Math.PI * 2;
        const r = TURRET_R + 0.03;
        return [
          x + r * Math.sin(a),
          site.roll() * tall,
          z + r * Math.cos(a),
          a,
        ];
      });
      // slits of light on the way up
      for (let w = 0; w < floors; w++) {
        const a = Math.atan2(sx, sz),
          y = (w + 0.6) * FLOOR_HEIGHT;
        const slit = box(0.22, 0.9, 0.12, flameMat, 0, y, 0);
        slit.position.set(
          x + Math.sin(a) * (TURRET_R + 0.02),
          y,
          z + Math.cos(a) * (TURRET_R + 0.02),
        );
        slit.rotation.y = a;
        put(slit);
      }
      pillar(x, z, TURRET_R, 0, tall + 0.3);
    }
}

/** a bar on an outside wall, from (a0, y0) to (a1, y1) along it @returns {THREE.Mesh} */
function bar(
  /** @type {number} */ hx,
  /** @type {number} */ turn,
  /** @type {number} */ a0,
  /** @type {number} */ y0,
  /** @type {number} */ a1,
  /** @type {number} */ y1,
  thick = 0.3,
) {
  const [da, dy] = [a1 - a0, y1 - y0];
  // hewn by hand: no two the same
  const own = Math.sin(a0 * 12.9 + y0 * 78.2 + a1 * 3.7 + turn) * 0.5;
  const m = box(
    Math.hypot(da, dy) + 0.1,
    thick * (1 + 0.24 * own),
    0.2 + 0.05 * own,
    timberMat,
  );
  const a = (a0 + a1) / 2,
    out = FACE + 0.04;
  m.position.set(
    hx + a * Math.cos(turn) + out * Math.sin(turn),
    (y0 + y1) / 2,
    -a * Math.sin(turn) + out * Math.cos(turn),
  );
  m.rotation.set(0, turn, Math.atan2(dy, da) + 0.012 * own, "YXZ");
  return m;
}

/** posts, beams and braces on the upper floors @param {Site} site */
function timbers({ hx, floors, put }) {
  for (let side = 0; side < 4; side++) {
    const turn = (side * Math.PI) / 2; // south, east, north, west
    for (let w = 1; w <= floors; w++) {
      const y = w * FLOOR_HEIGHT;
      put(bar(hx, turn, -9.6, y - 0.1, 9.6, y - 0.1, 0.42));
      if (w === floors) continue;
      for (const s of [-1, 1]) {
        put(bar(hx, turn, s * 4.15, y, s * 4.15, y + FLOOR_HEIGHT - 0.2, 0.26));
        put(bar(hx, turn, s * 9.2, y, s * 9.2, y + FLOOR_HEIGHT - 0.2, 0.26));
        put(bar(hx, turn, s * 9.1, y + 4.0, s * 8.2, y + 5.0, 0.2));
        put(bar(hx, turn, s * 4.1, y + 4.2, s * 3.3, y + 5.0, 0.2));
      }
      // crossed timbers behind the board
      if (side !== 2) continue;
      put(bar(hx, turn, -4, y + 0.2, 4, y + 5, 0.24));
      put(bar(hx, turn, -4, y + 5, 4, y + 0.2, 0.24));
    }
  }
}

/** the fireplaces' chimney up the west wall @param {Site} site */
function chimney({ hx, floors, put, solid }) {
  const top = floors * FLOOR_HEIGHT + 4,
    x = hx - FACE - 0.4;
  put(
    box(0.9, top, 2.2, stoneMat, x, top / 2, 0),
    box(1.2, 1.4, 2.7, stoneMat, x - 0.1, 0.7, 0),
    box(1.2, 0.3, 2.5, paleStoneMat, x, top, 0),
  );
  for (let w = 1; w <= floors; w++)
    put(box(1.0, 0.2, 2.3, paleStoneMat, x, w * FLOOR_HEIGHT - 1.4, 0));
  for (const z of [-0.6, 0.6])
    put(cyl(0.24, 0.8, paint(0xa8583a, SHINGLE), x, top + 0.5, z, 0.3, 10));
  solid({ x0: x - 0.6, x1: x + 0.45, z0: -1.35, z1: 1.35, y0: 0, y1: top });
}

/** a railing with a gap-toothed top @param {Site} site */
function terrace(site) {
  const { hx, floors, put, solid } = site,
    y = floors * FLOOR_HEIGHT,
    edge = FACE - 0.2;
  for (const s of [-1, 1]) {
    put(box(2 * edge, 1, 0.4, stoneMat, hx, y + 0.5, s * edge));
    put(box(0.4, 1, 2 * edge, stoneMat, hx + s * edge, y + 0.5, 0));
    solid({
      x0: hx - FACE,
      x1: hx + FACE,
      z0: s * edge - 0.2,
      z1: s * edge + 0.2,
      y0: y,
      y1: y + 1,
    });
    solid({
      x0: hx + s * edge - 0.2,
      x1: hx + s * edge + 0.2,
      z0: -FACE,
      z1: FACE,
      y0: y,
      y1: y + 1,
    });
    for (let k = -4; k <= 4; k++) {
      put(box(1.1, 0.5, 0.4, stoneMat, hx + k * 2, y + 1.25, s * edge));
      put(box(0.4, 0.5, 1.1, stoneMat, hx + s * edge, y + 1.25, k * 2));
    }
  }
}

/** a tiled roof on posts, with a lantern over two benches @param {Site} site */
function pavilion(site) {
  const { hx, floors, put, solid } = site,
    y = floors * FLOOR_HEIGHT;
  const [cx, half, tall] = [hx - 1.8, 5.4, 3.4];
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const [px, pz] = [cx + sx * half, sz * half];
      put(box(0.4, tall, 0.4, timberMat, px, y + tall / 2, pz));
      solid({
        x0: px - 0.2,
        x1: px + 0.2,
        z0: pz - 0.2,
        z1: pz + 0.2,
        y0: y,
        y1: y + tall,
      });
    }
  for (const s of [-1, 1]) {
    put(box(2 * half + 1, 0.35, 0.35, timberMat, cx, y + tall, s * half));
    put(box(0.35, 0.35, 2 * half + 1, timberMat, cx + s * half, y + tall, 0));
  }
  put(
    box(0.04, 1.2, 0.04, ironMat, cx, y + 3.4, 0),
    cone(0.36, 0.3, ironMat, cx, y + 2.85, 0, 6),
    box(0.34, 0.5, 0.34, flameMat, cx, y + 2.45, 0),
    box(0.46, 0.08, 0.46, ironMat, cx, y + 2.17, 0),
    box(2 * half, 0.12, 0.2, timberMat, cx, y + 4, 0),
  );
  for (const s of [-1, 1]) {
    put(
      box(3.4, 0.1, 0.5, timberMat, cx, y + 0.45, s * 2.6),
      box(3.2, 0.08, 0.44, site.tile, cx, y + 0.53, s * 2.6),
    );
    for (const x of [-1.4, 1.4])
      put(box(0.14, 0.42, 0.44, timberMat, cx + x, y + 0.21, s * 2.6));
    solid({
      ...{ x0: cx - 1.7, x1: cx + 1.7, y0: y, y1: y + 0.57 },
      ...{ z0: s * 2.6 - 0.25, z1: s * 2.6 + 0.25 },
    });
  }
  put(
    box(2 * half + 1.1, 0.08, 2 * half + 1.1, floorMat, cx, y + tall + 0.14, 0),
  );
  tiledCone(
    site,
    cx,
    y + tall + 0.2,
    0,
    (half + 1) * Math.SQRT2,
    6.4,
    8,
    4,
    Math.PI / 4,
  );
  put(cone(0.1, 1.4, ironMat, cx, y + tall + 7, 0, 6));
}

/** ivy climbing the front and the sides @param {Site} site */
function ivy({ hx, floors, roll, put }) {
  const leaves = new Leaves();
  const strand = (
    /** @type {number} */ turn,
    /** @type {number} */ from,
    /** @type {number} */ high,
  ) => {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)],
      out = new THREE.Vector3(sin, 0, cos),
      [low, bright] = GREENS[turn ? 1 : 0].map((c) => new THREE.Color(c));
    let a = from;
    for (let y = 0.15; y < high; y += 0.1) {
      a += (roll() - 0.5) * 0.3;
      const wide = 1.0 * (1 - y / high) + 0.22;
      for (let k = 0; k < 3; k++) {
        const at = a + (roll() + roll() - 1) * wide,
          off = FACE + 0.05 + roll() * 0.14;
        const stalk = new THREE.Vector3(
          hx + at * cos + off * sin,
          y,
          -at * sin + off * cos,
        );
        const side = (roll() - 0.5) * 1.5;
        const along = new THREE.Vector3(side * cos, -0.8, -side * sin)
          .addScaledVector(out, 0.35)
          .setLength(0.24 + roll() * 0.16);
        const face = out
          .clone()
          .add(new THREE.Vector3(0, 0.5, 0))
          .normalize();
        const tone = bright.clone().multiplyScalar(0.55 + roll() * 0.5);
        leaves.add(stalk, along, face, 0.2 + roll() * 0.08, low, tone);
      }
    }
  };
  const top = floors * FLOOR_HEIGHT;
  strand(0, -8.7, top * (0.35 + roll() * 0.3));
  strand(0, 8.7, 4 + roll() * 9);
  strand(Math.PI / 2, 8.6, top * (0.3 + roll() * 0.3));
  strand(-Math.PI / 2, -8.6, 6 + roll() * 12);
  put(leaves.mesh());
}

/** big stones up the corners of the ground floor, and here and there in its walls @param {Site} site */
function masonry(site) {
  const { hx, roll } = site;
  studs(site, 70, () => {
    const turn = (Math.floor(roll() * 4) * Math.PI) / 2;
    // clear of the door, the windows and the chimney
    const a =
      [-8.9, -3.4, 3.4, 8.9][Math.floor(roll() * 4)] + (roll() - 0.5) * 0.7;
    const out = FACE + 0.02;
    return [
      hx + a * Math.cos(turn) + out * Math.sin(turn),
      0.2 + roll() * 4.6,
      -a * Math.sin(turn) + out * Math.cos(turn),
      turn,
    ];
  });
}

/** where the lanterns by the door hang @param {number} hx */
export const doorLamps = (hx) =>
  [-2.5, 2.5].map((x) => ({ x: hx + x, y: 2.9, z: FACE + 0.55, power: 1.6 }));

/** the open doors and their lanterns @param {Site} site */
function entrance({ hx, put, solid, tile }) {
  const door = paint(/** @type {any} */ (tile).color, PLANKS);
  for (const s of [-1, 1]) {
    const x = hx + s * 1.72;
    put(box(0.1, 3.0, 1.5, door, x, 1.5, FACE + 0.8));
    for (const y of [0.6, 2.3])
      put(box(0.14, 0.14, 1.5, ironMat, x, y, FACE + 0.8));
    solid({
      x0: x - 0.06,
      x1: x + 0.06,
      z0: FACE,
      z1: FACE + 1.55,
      y0: 0,
      y1: 3,
    });
  }
  for (const { x, y, z } of doorLamps(hx))
    put(
      box(0.08, 0.08, 0.6, ironMat, x, y + 0.42, z - 0.25),
      cone(0.24, 0.2, ironMat, x, y + 0.28, z, 6),
      box(0.22, 0.34, 0.22, flameMat, x, y, z),
      box(0.3, 0.06, 0.3, ironMat, x, y - 0.2, z),
    );
  put(box(4.4, 0.16, 1.6, stoneMat, hx, 0, FACE + 0.7)); // the doorstep
}

/** @param {Site} site */
export function dressUp(site) {
  turrets(site);
  timbers(site);
  chimney(site);
  terrace(site);
  pavilion(site);
  masonry(site);
  ivy(site);
  entrance(site);
}
