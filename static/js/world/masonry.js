// @ts-check
// The stones of the towers: round the turrets, up the chimney and over the walls
// of the ground floor.
import * as THREE from "three";
import { FLOOR_HEIGHT, HALL_HALF, WALL_THICKNESS } from "../core/config.js";
import { paint, stoneMat } from "./materials.js";
import { Tiles, courses, stonesOf } from "./tiles.js";
import { gapsIn, openings } from "./windows.js";

const FACE = HALL_HALF + WALL_THICKNESS / 2;
const STONES = stonesOf(stoneMat.color.clone().multiplyScalar(1.12));
const made = paint(0xffffff, "stone");

/** a round wall @param {() => number} roll */
export function roundWall(
  /** @type {number} */ x,
  /** @type {number} */ z,
  /** @type {number} */ r,
  /** @type {number} */ y0,
  /** @type {number} */ y1,
  roll,
) {
  const tiles = new Tiles(),
    out = (/** @type {number} */ a) =>
      new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
  courses(tiles, {
    ...{ from: 0, to: Math.PI * 2, y0, y1, row: 0.5, long: 0.7 },
    ...{ colors: STONES, roll, out },
    at: (a, y) =>
      out(a)
        .multiplyScalar(r)
        .add(new THREE.Vector3(x, y, z)),
  });
  return tiles.mesh(made);
}

/** the ground floor of building b, round its openings, and its chimney
 * @param {{ b: number, hx: number, roll: () => number, chimney: { x: number, top: number } }} site */
export function flatWalls({ b, hx, roll, chimney }) {
  const tiles = new Tiles();
  /** a flat wall `away` from (cx, 0), facing `turn` @type {(cx: number, turn: number, away: number, rest: Partial<Parameters<typeof courses>[1]> & { half: number, y0: number, y1: number }) => void} */
  const flat = (cx, turn, away, { half, ...rest }) => {
    const out = new THREE.Vector3(Math.sin(turn), 0, Math.cos(turn));
    courses(tiles, {
      ...{ from: -half, to: half, colors: STONES, roll, out: () => out },
      at: (a, y) =>
        new THREE.Vector3(cx + a * out.z, y, -a * out.x).addScaledVector(
          out,
          away,
        ),
      ...rest,
    });
  };
  /** @type {[import("./windows.js").Side, number][]} */
  const sides = [
    ["south", 1],
    ["east", -1],
    ["north", -1],
    ["west", 1],
  ];
  sides.forEach(([side, way], i) => {
    const gaps = gapsIn(openings(side, b, 0), way);
    const y1 = FLOOR_HEIGHT - 0.35;
    flat(hx, (i * Math.PI) / 2, FACE, {
      half: 9.5,
      y0: 0,
      y1,
      gaps,
      row: 0.46,
      long: 0.85,
    });
  });
  const { x, top } = chimney,
    up = { y0: 1.4, y1: top - 0.4, row: 0.4, long: 0.6 };
  flat(x, -Math.PI / 2, 0.45, { half: 1.1, ...up });
  for (const turn of [0, Math.PI]) flat(x, turn, 1.1, { half: 0.45, ...up });
  return tiles.mesh(made);
}
