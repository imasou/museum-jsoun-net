// @ts-check
// Tiled roofs: rows of rounded shingles, each hanging over the row below.
import * as THREE from "three";
import { cyl } from "./solids.js";
import { Tiles, shades } from "./tiles.js";

/** the middle of the roof's foot, how wide and high it is, how many rows of
 * tiles, how many flat sides, and how far it is turned
 * @typedef {{ x: number, y: number, z: number, r: number, h: number, rows: number, sides: number, turned: number }} Roof */

/** how wide a roof is, `t` of the way up: steep at the top, spreading at the eaves */
const share = (/** @type {number} */ t) =>
  0.8 * (1 - t) ** 1.25 + 0.2 * (1 - t) ** 6;

/** one row of shingles @type {(tiles: Tiles, roof: Roof, i: number, at: (q: number, r: number, y: number) => THREE.Vector3, tones: THREE.Color[], roll: () => number) => void} */
function shingles(tiles, { y, r, h, rows, sides }, i, at, tones, roll) {
  const [w0, w1] = [r * share(i / rows), r * share((i + 1) / rows)],
    [y0, high] = [y + (h * i) / rows, h / rows];
  const round = sides > 4,
    each = round ? 1 : sides; // a tile must not bend round a corner
  const long = 2 * sides * Math.sin(Math.PI / sides) * w0,
    n = Math.max(6, Math.round(long / 0.42 / each)) * each;
  for (let k = 0; k < n; k++) {
    const q = (/** @type {number} */ s) =>
      ((k + s + (round ? (i % 2) / 2 : 0)) / n) % 1;
    const drop = 0.05 + roll() * 0.07; // how far it hangs over the row below
    const spot = (/** @type {number} */ s, /** @type {number} */ f) =>
      at(q(s), w0 + 0.1 - f * (w0 - w1), y0 + high * f - drop * (1 - f));
    tiles.add(
      [
        spot(0.03, 1.1),
        spot(0.97, 1.1),
        spot(0.96, 0.32),
        spot(0.74, 0.08),
        spot(0.5, 0),
        spot(0.26, 0.08),
        spot(0.04, 0.32),
      ],
      at(q(0.5), 1, 0)
        .sub(at(q(0.5), 0, 0))
        .setY(0.5),
      tones[Math.floor(roll() * tones.length)],
      0.04,
      0.03,
    );
  }
}

/** a roof like a witch's hat, a little bent if it is round
 * @param {Roof} roof @param {THREE.MeshBasicMaterial} tile @param {() => number} roll */
export function tiledRoof(roof, tile, roll) {
  const { x, y, z, r, h, rows, sides, turned } = roof,
    tiles = new Tiles(),
    tones = shades(tile.color, [1, 0.93, 1.07, 0.97, 0.88]),
    parts = [];
  const lean = sides > 4 ? 0.7 : 0,
    [bx, bz] = [(roll() - 0.5) * lean, (roll() - 0.5) * lean];
  for (let i = 0; i < rows; i++) {
    const bend = ((i + 0.5) / rows) ** 3,
      [cx, cz] = [x + bx * bend, z + bz * bend];
    /** the place `q` of the way round @type {(q: number, r: number, y: number) => THREE.Vector3} */
    const at = (q, away, up) => {
      const k = Math.floor(q * sides),
        f = q * sides - k;
      const [a, b] = [k, k + 1].map((c) => (c / sides) * Math.PI * 2 + turned);
      const u = Math.sin(a) * (1 - f) + Math.sin(b) * f,
        v = Math.cos(a) * (1 - f) + Math.cos(b) * f;
      return new THREE.Vector3(cx + u * away, up, cz + v * away);
    };
    const [w0, w1] = [r * share(i / rows), r * share((i + 1) / rows)];
    const under = cyl(
      w1,
      h / rows + 0.02,
      tile,
      cx,
      y + (h * (i + 0.5)) / rows,
      cz,
      w0 + 0.02,
      sides,
    );
    under.rotation.y = turned;
    parts.push(under);
    shingles(tiles, roof, i, at, tones, roll);
  }
  const white = tile.clone();
  white.color.set(0xffffff);
  return [...parts, tiles.mesh(white)];
}
