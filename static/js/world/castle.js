// @ts-check
// The outside of a building: stone below and timber framing above, a turret at
// each corner, a chimney, ivy, and a tiled roof over the terrace.
import * as THREE from "three";
import { FLOOR_HEIGHT, HALL_HALF, WALL_THICKNESS } from "../core/config.js";
import {
  arch,
  column,
  finial,
  lantern,
  quatrefoil,
  rod,
  rosette,
  scroll,
  set,
} from "./ornament.js";
import { SITES } from "./sites.js";
import { flameMat } from "./lamps.js";
import {
  box,
  floorMat,
  ironMat,
  paint,
  paleStoneMat,
  stoneMat,
  timberMat,
  woodMat,
} from "./materials.js";
import { flatWalls, roundWall } from "./masonry.js";
import { Sprays, ivySprig } from "./foliage.js";
import { tiledRoof } from "./roof.js";
import { turned, cone, cyl, ring, turn } from "./solids.js";
import { Tiles, boards, shades } from "./tiles.js";

/**
 * `put` adds a mesh to the building, `solid` something to bump into.
 * @typedef {{ b: number, hx: number, floors: number, tile: THREE.MeshBasicMaterial,
 *   roll: () => number, put: (...parts: THREE.Mesh[]) => void,
 *   solid: (o: { x0: number, z0: number, x1: number, z1: number, y0: number, y1: number }) => void,
 *   pillar: (x: number, z: number, r: number, y0: number, y1: number) => void }} Site
 */

const FACE = HALL_HALF + WALL_THICKNESS / 2, // from the middle to the outer wall faces
  TURRET_AT = 10.6,
  TURRET_R = 1.25;
const DECK = shades(new THREE.Color(0xa8865c), [1, 0.96, 1.03]);

/** round towers at the corners, with pointed roofs @param {Site} site */
function turrets(site) {
  const { hx, floors, put, pillar, roll, tile } = site,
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
          TURRET_R,
          16,
        ),
      );
      const out = (/** @type {number} */ a) =>
        new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
      put(roundWall(x, z, TURRET_R + 0.01, 0, tall - 1, roll));
      for (let w = 1; w <= floors; w += 2)
        put(cyl(TURRET_R + 0.12, 0.3, paleStoneMat, x, w * FLOOR_HEIGHT, z));
      // it widens under the roof, on brackets
      put(cyl(TURRET_R + 0.3, 1.2, stoneMat, x, tall - 0.4, z));
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        const m = box(
          0.2,
          0.42,
          0.34,
          paleStoneMat,
          x + out(a).x * (TURRET_R + 0.14),
          tall - 1.16,
          z + out(a).z * (TURRET_R + 0.14),
        );
        m.rotation.y = a;
        put(m);
      }
      put(cyl(TURRET_R + 0.42, 0.16, paleStoneMat, x, tall + 0.16, z));
      put(
        ...tiledRoof(
          {
            ...{ x, y: tall + 0.24, z, r: TURRET_R + 0.8, h: 5 },
            ...{ rows: 12, sides: 20, turned: 0 },
          },
          tile,
          roll,
        ),
      );
      put(finial(1, ironMat, x, tall + 5.1, z));
      slits(site, x, z, Math.atan2(sx, sz));
      pillar(x, z, TURRET_R, 0, tall + 0.3);
    }
}

/** slits of light on the way up a turret, each in a stone frame */
function slits(
  /** @type {Site} */ { floors, put },
  /** @type {number} */ x,
  /** @type {number} */ z,
  /** @type {number} */ a,
) {
  const place = (
    /** @type {THREE.Mesh} */ m,
    /** @type {number} */ side,
    /** @type {number} */ out,
  ) => {
    m.position.x = x + Math.sin(a) * out + Math.cos(a) * side;
    m.position.z = z + Math.cos(a) * out - Math.sin(a) * side;
    m.rotation.y = a;
    put(m);
  };
  for (let w = 0; w < floors; w++) {
    const y = (w + 0.6) * FLOOR_HEIGHT;
    place(box(0.24, 0.9, 0.2, flameMat, 0, y, 0), 0, TURRET_R + 0.01);
    for (const s of [-1, 1]) {
      place(
        box(0.16, 1.0, 0.24, paleStoneMat, 0, y, 0),
        s * 0.2,
        TURRET_R + 0.04,
      );
      place(
        box(0.62, 0.16, 0.3, paleStoneMat, 0, y + s * 0.52, 0),
        0,
        TURRET_R + 0.04,
      );
    }
    place(box(0.03, 0.9, 0.03, ironMat, 0, y, 0), 0, TURRET_R + 0.14);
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

/** carved ends of the floor's beams, sticking out under the wall above, and the
 * pegs that hold the posts @returns {THREE.Mesh[]} */
function brackets(
  /** @type {number} */ hx,
  /** @type {number} */ turn,
  /** @type {number} */ y,
) {
  /** @type {THREE.Mesh[]} */ const parts = [];
  const at = (
    /** @type {THREE.Mesh} */ m,
    /** @type {number} */ a,
    /** @type {number} */ out,
  ) => {
    m.position.x = hx + a * Math.cos(turn) + (FACE + out) * Math.sin(turn);
    m.position.z = -a * Math.sin(turn) + (FACE + out) * Math.cos(turn);
    m.rotation.y = turn;
    parts.push(m);
  };
  for (const a of [-8.4, -7, -5.6, -4.15, -2.7, 2.7, 4.15, 5.6, 7, 8.4]) {
    at(box(0.2, 0.22, 0.4, timberMat, 0, y, 0), a, 0.12);
    at(box(0.14, 0.16, 0.22, timberMat, 0, y - 0.17, 0), a, 0.06);
  }
  for (const a of [-9.2, -4.15, 4.15, 9.2])
    at(box(0.09, 0.09, 0.06, woodMat, 0, y + 0.72, 0), a, 0.16);
  return parts;
}

/** posts, beams and braces on the upper floors @param {Site} site */
function timbers({ hx, floors, put }) {
  for (let side = 0; side < 4; side++) {
    const turn = (side * Math.PI) / 2; // south, east, north, west
    for (let w = 1; w <= floors; w++) {
      const y = w * FLOOR_HEIGHT;
      put(bar(hx, turn, -9.6, y - 0.1, 9.6, y - 0.1, 0.42));
      if (side || w > 1) put(...brackets(hx, turn, y - 0.42)); // not behind the sign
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
    box(0.86, top, 2.16, stoneMat, x, top / 2, 0),
    box(1.2, 1.4, 2.7, stoneMat, x - 0.1, 0.7, 0),
    box(1.3, 0.24, 2.6, paleStoneMat, x, top, 0),
    box(1.1, 0.2, 2.4, paleStoneMat, x, top - 0.26, 0),
  );
  for (const z of [-0.6, 0.6])
    put(
      cyl(0.24, 0.8, paint(0xa8583a), x, top + 0.5, z, 0.3, 12),
      cyl(0.32, 0.14, paint(0xb5653f), x, top + 0.9, z, 0.28, 12),
      cyl(0.33, 0.1, paint(0xb5653f), x, top + 0.24, z, 0.35, 12),
    );
  solid({ x0: x - 0.6, x1: x + 0.45, z0: -1.35, z1: 1.35, y0: 0, y1: top });
}

/** a railing with a gap-toothed top @param {Site} site */
function terrace(site) {
  const { hx, floors, put, solid } = site,
    y = floors * FLOOR_HEIGHT,
    edge = FACE - 0.2;
  const deck = new Tiles(),
    inner = edge - 0.2,
    band = hx + 6.6; // the stairs come up east of here
  for (const [x0, x1, z0, z1] of [
    [hx - inner, band, -inner, inner],
    [band, hx + inner, -inner, -4.6],
    [band, hx + inner, 4.6, inner],
  ])
    boards(deck, { x0, x1, z0, z1 }, y + 0.004, DECK);
  put(deck.mesh(paint(0xffffff, "wood"), 2));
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
      put(
        box(1.1, 0.5, 0.4, stoneMat, hx + k * 2, y + 1.25, s * edge),
        box(1.24, 0.1, 0.54, paleStoneMat, hx + k * 2, y + 1.52, s * edge),
        box(0.4, 0.5, 1.1, stoneMat, hx + s * edge, y + 1.25, k * 2),
        box(0.54, 0.1, 1.24, paleStoneMat, hx + s * edge, y + 1.52, k * 2),
      );
    }
  }
}

/** its roof, with a point on top */
function pavilionRoof(
  /** @type {Site} */ { put, tile, roll },
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ half,
) {
  const roof = { x, y: y + 0.2, z: 0, r: (half + 1) * Math.SQRT2, h: 6.4 },
    square = { rows: 15, sides: 4, turned: Math.PI / 4 };
  put(...tiledRoof({ ...roof, ...square }, tile, roll));
  put(finial(1.4, ironMat, x, y + 6.4, 0));
}

/** two benches under the pavilion */
function seats(
  /** @type {Site} */ { put, solid, tile },
  /** @type {number} */ cx,
  /** @type {number} */ y,
) {
  for (const s of [-1, 1]) {
    put(
      box(3.4, 0.1, 0.5, timberMat, cx, y + 0.45, s * 2.6),
      box(3.2, 0.08, 0.44, tile, cx, y + 0.53, s * 2.6),
    );
    put(box(3.2, 0.06, 0.08, timberMat, cx, y + 0.14, s * 2.6));
    for (const x of [-1.5, 0, 1.5])
      for (const z of [-0.17, 0.17])
        put(turned(0.055, 0.42, timberMat, cx + x, y, s * 2.6 + z));
    for (const [x, a] of [
      [-1.45, 0],
      [1.45, Math.PI],
    ])
      put(
        ...set(
          scroll(0.3, 1, timberMat, 0.022),
          cx + x,
          y + 0.17,
          s * 2.6 + 0.2,
          a,
        ),
      );
    solid({
      ...{ x0: cx - 1.7, x1: cx + 1.7, y0: y, y1: y + 0.57 },
      ...{ z0: s * 2.6 - 0.25, z1: s * 2.6 + 0.25 },
    });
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
      put(...column(0.17, tall - 0.1, timberMat, px, y, pz, { twist: 1 }));
      put(
        ...set(
          scroll(1, 1, timberMat, 0.05),
          px,
          y + tall - 0.95,
          pz,
          sx > 0 ? Math.PI : 0,
        ),
      );
      put(
        ...set(
          scroll(1, 1, timberMat, 0.05),
          px,
          y + tall - 0.95,
          pz,
          (sz * Math.PI) / 2,
        ),
      );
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
    ...set(lantern(1.7), cx, y + 2.35, 0),
    box(2 * half, 0.12, 0.2, timberMat, cx, y + 4, 0),
  );
  for (let k = -3; k <= 3; k++)
    put(box(0.18, 0.24, 2 * half + 0.6, timberMat, cx + k * 1.35, y + tall, 0));
  seats(site, cx, y);
  put(
    box(2 * half + 1.1, 0.08, 2 * half + 1.1, floorMat, cx, y + tall + 0.14, 0),
  );
  pavilionRoof(site, cx, y + tall, half);
}

/** ivy climbing the front and the sides @param {Site} site */
function ivy({ hx, floors, roll, put }) {
  const leaves = new Sprays();
  const strand = (
    /** @type {number} */ turn,
    /** @type {number} */ from,
    /** @type {number} */ high,
  ) => {
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)],
      out = new THREE.Vector3(sin, 0, cos);
    let a = from;
    for (let y = 0.15; y < high; y += 0.13) {
      a += (roll() - 0.5) * 0.3;
      const wide = 1.0 * (1 - y / high) + 0.22;
      for (let k = 0; k < 2; k++) {
        const at = a + (roll() + roll() - 1) * wide,
          off = FACE + 0.04 + roll() * 0.1;
        const foot = new THREE.Vector3(
          hx + at * cos + off * sin,
          y,
          -at * sin + off * cos,
        );
        ivySprig(leaves, foot, out, roll, 0.5, turn ? 1 : 0);
      }
    }
  };
  const top = floors * FLOOR_HEIGHT;
  strand(0, -8.7, top * (0.35 + roll() * 0.3));
  strand(0, 8.7, 4 + roll() * 9);
  strand(Math.PI / 2, 8.6, top * (0.3 + roll() * 0.3));
  strand(-Math.PI / 2, -8.6, 6 + roll() * 12);
  put(leaves.sprays());
}

/** the lanterns by every door, where the buildings stand */
export const allDoorLamps = () =>
  SITES.flatMap((site) =>
    doorLamps(site.x).map((l) => ({
      ...l,
      y: l.y + site.y,
      z: l.z + site.z,
    })),
  );
/** where the lanterns by the door hang @param {number} hx */
export const doorLamps = (hx) =>
  [-2.5, 2.5].map((x) => ({ x: hx + x, y: 2.9, z: FACE + 0.55, power: 1.6 }));

/** columns and an arch round the door, with carving over it */
function portal(
  /** @type {number} */ hx,
  /** @type {(...parts: THREE.Mesh[]) => void} */ put,
) {
  for (const s of [-1, 1]) {
    put(...column(0.13, 2.95, paleStoneMat, hx + s * 2.0, 0.06, FACE + 0.2));
    put(
      ...column(0.09, 2.95, paleStoneMat, hx + s * 2.3, 0.06, FACE + 0.12, {
        ...{ twist: 2, cuts: 3, deep: 0.35 },
      }),
    );
    put(box(0.95, 0.16, 0.5, paleStoneMat, hx + s * 2.13, 3.07, FACE + 0.2));
  }
  const over = arch({ wide: 3.7, rise: 0.6, thick: 0.23, n: 17, deep: 0.36 });
  put(...set(over, hx, 3.13, FACE + 0.16));
}

/** a cornice under the parapet: a moulding on a row of small blocks, a carved
 * flower between each few of them */
function cornice(/** @type {Site} */ { hx, floors, put }) {
  const y = floors * FLOOR_HEIGHT;
  for (let side = 0; side < 4; side++) {
    /** @type {THREE.Mesh[]} */ const parts = [
      box(18.9, 0.14, 0.42, paleStoneMat, 0, y - 0.02, FACE + 0.12),
      box(18.9, 0.1, 0.28, paleStoneMat, 0, y - 0.14, FACE + 0.08),
    ];
    for (let i = -22; i <= 22; i++)
      parts.push(
        box(0.18, 0.22, 0.26, paleStoneMat, i * 0.42, y - 0.29, FACE + 0.08),
      );
    for (let k = -4; k <= 3; k++)
      parts.push(
        ...quatrefoil(0.27, paleStoneMat, k * 2 + 1, y + 0.5, FACE + 0.01),
      );
    for (let k = -4; k <= 4; k++)
      parts.push(...rosette(0.2, paleStoneMat, k * 2, y + 0.56, FACE + 0.0));
    put(...set(parts, hx, 0, 0, (side * Math.PI) / 2));
  }
}

/** the open doors and their lanterns @param {Site} site */
function entrance({ hx, put, solid, tile }) {
  for (const s of [-1, 1]) {
    const x = hx + s * 1.72;
    // five boards, straps with studs, and a ring to pull
    for (let i = 0; i < 5; i++)
      put(box(0.1, 3.0 - i * 0.02, 0.29, tile, x, 1.5, FACE + 0.2 + i * 0.3));
    for (const y of [0.6, 2.3]) {
      put(box(0.14, 0.12, 1.35, ironMat, x, y, FACE + 0.74));
      put(turn(cone(0.1, 0.24, ironMat, x, y, FACE + 1.5, 4), Math.PI / 2));
      for (let i = 0; i < 4; i++)
        put(box(0.19, 0.06, 0.06, ironMat, x, y, FACE + 0.2 + i * 0.35));
    }
    for (const t of [-1, 1])
      put(
        turn(
          ring(0.12, 0.02, ironMat, x + t * 0.08, 1.35, FACE + 1.25),
          0,
          Math.PI / 2,
        ),
      );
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
      ...set(lantern(1.05), x, y - 0.16, z),
      ...set(scroll(0.62, -1, ironMat, 0.022), x, y + 0.42, FACE, -Math.PI / 2),
      rod(
        [
          [x, y + 0.42, FACE],
          [x, y + 0.46, z],
        ],
        0.02,
        ironMat,
        1,
      ),
      ...rosette(0.12, ironMat, x, y + 0.42, FACE + 0.02),
    );
  portal(hx, put);
  // the board's frame: a moulding, and a carved flower at each corner
  const [w, h, z] = [6.05, 1.0, FACE + 0.12];
  for (const s of [-1, 1]) {
    put(
      box(2 * w + 0.2, 0.12, 0.16, timberMat, hx, 5 + s * h, z),
      box(0.12, 2 * h, 0.16, timberMat, hx + s * w, 5, z),
    );
    for (const t of [-1, 1])
      put(...rosette(0.17, timberMat, hx + s * w, 5 + t * h, z + 0.08));
  }
  put(box(4.4, 0.16, 1.6, stoneMat, hx, 0, FACE + 0.7)); // the doorstep
}

/** @param {Site} site */
export function dressUp(site) {
  turrets(site);
  site.put(
    flatWalls({
      ...site,
      chimney: { x: site.hx - FACE - 0.4, top: site.floors * FLOOR_HEIGHT + 4 },
    }),
  );
  timbers(site);
  chimney(site);
  terrace(site);
  cornice(site);
  pavilion(site);
  ivy(site);
  entrance(site);
}
