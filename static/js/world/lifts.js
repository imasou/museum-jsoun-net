// @ts-check
// The corner towers carry you up: a launcher at the foot of each one lands you
// on the terrace, and another beside its spire brings you down.
import * as THREE from "three";
import { FLOOR_HEIGHT } from "../core/config.js";
import { TURRET_AT } from "./castle.js";
import { padParts, pads } from "./launch.js";
import { DARK } from "./lamps.js";
import { bake } from "./merge.js";

const FOOT = 13.5, // from the middle of a wing to the launcher outside
  TOP = 7.9;
/** @param {{ b: number, k: number, n: number, y: number, group: THREE.Group,
 *   turn: (x: number, z: number) => [number, number] }} wing */
export function lifts({ b, n, y, group, turn }) {
  const high = n * FLOOR_HEIGHT;
  /** @type {THREE.Object3D[]} */ const parts = [];
  for (const s of [-1, 1]) {
    const [x0, z0] = turn(s * TURRET_AT, -FOOT),
      [x1, z1] = turn(s * TOP, -TOP),
      [u0, v0] = turn(s * TURRET_AT, -FOOT - 2.6),
      [u1, v1] = turn(s * (TOP - 2.2), -TOP + 1.6);
    const out = Math.atan2(-(u0 - x0), -(v0 - z0)),
      into = Math.atan2(-(u1 - x1), -(v1 - z1));
    const rest = { planet: b + 1, high: 3, time: 2 };
    pads.push(
      {
        ...{ ...rest, at: [x0, y, z0], name: "up the tower" },
        to: { x: u1, y: y + high, z: v1, yaw: into },
      },
      {
        ...{ ...rest, at: [x1, y + high, z1], name: "down the tower" },
        to: { x: u0, y, z: v0, yaw: out },
      },
    );
    for (const [x, h, z] of [
      [s * TURRET_AT, 0, -FOOT],
      [s * TOP, high, -TOP],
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
