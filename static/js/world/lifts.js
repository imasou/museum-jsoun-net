// @ts-check
// The corner towers carry you up: a launcher beside the foot of each one lands you
// on the terrace, and another beside its spire brings you down.
import * as THREE from "three";
import { FLOOR_HEIGHT } from "../core/config.js";
import { covered, roundSolid } from "./bumps.js";
import { padParts, pads } from "./launch.js";
import { DARK } from "./lamps.js";
import { bake } from "./merge.js";

// The places are such that free fall between them passes clear of every roof, the
// lean of a round planet's pull included. x is to either side of the wing's back.
const FOOT = 16.1, // from the middle of a wing to the launcher outside
  TOP = 7.9, // and to the one behind the parapet
  UP = { from: 6, to: 5.4 },
  DOWN = 2.3;
/** @param {{ b: number, k: number, n: number, y: number, group: THREE.Group,
 *   turn: (x: number, z: number) => [number, number] }} wing */
export function lifts({ b, n, y, group, turn }) {
  const high = n * FLOOR_HEIGHT;
  /** @type {THREE.Object3D[]} */ const parts = [];
  for (const s of [-1, 1]) {
    const [x0, z0] = turn(s * UP.from, -FOOT),
      [u1, v1] = turn(s * UP.to, -TOP),
      [x1, z1] = turn(s * DOWN, -TOP),
      [u0, v0] = turn(s * DOWN, -FOOT);
    covered[b + 1].push(roundSolid(x0, z0, 1.5, -1, 1));
    pads.push(
      {
        ...{ planet: b + 1, at: [x0, y, z0], name: "up the tower" },
        to: { planet: b + 1, x: u1, y: y + high, z: v1 },
        // or a little to either side
        or: [-1, 0.8, -2, -3].map((aside) => {
          const [x, z] = turn(s * (UP.to + aside), -TOP);
          return { planet: b + 1, x, y: y + high, z };
        }),
      },
      {
        ...{ planet: b + 1, at: [x1, y + high, z1], name: "down the tower" },
        to: { planet: b + 1, x: u0, y, z: v0 },
      },
    );
    for (const [x, h, z] of [
      [s * UP.from, 0, -FOOT],
      [s * DOWN, high, -TOP],
    ]) {
      const g = new THREE.Group();
      g.add(...padParts(0.72, 5));
      g.position.set(x, h, z);
      g.updateMatrixWorld(true);
      g.traverse((o) => {
        if (o instanceof THREE.Mesh) parts.push(o);
      });
    }
  }
  group.add(...bake(/** @type {THREE.Mesh[]} */ (parts), DARK));
}
