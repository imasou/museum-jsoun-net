// @ts-check
// Launchers: a carved stone with a shaft of light over it. Step on one and it
// throws you in an arc to another planet, or up a tower of a castle.
import * as THREE from "three";
import { state } from "../core/state.js";
import { frameAt, turnBack, turnBy } from "../core/planets.js";
import { player, stance, wrap } from "../player/physics.js";
import { beamOfLight } from "./fire.js";
import { glowPaint, paleStoneMat, stoneMat } from "./materials.js";
import { lathe, round, set } from "./ornament.js";
import { cyl, mesh, ring, turn } from "./solids.js";

/** @typedef {import("../core/planets.js").Vec} Vec */
/** `to` is where you land, and which way you look then
 * @typedef {{ planet: number, at: Vec, name: string, high: number, time: number,
 *   to: { x: number, y: number, z: number, yaw: number } }} Pad */
/** @type {Pad[]} */
export const pads = [];
export const PAD_R = 1.05;

/** what a launcher looks like, `s` times the usual size @returns {THREE.Mesh[]} */
export function padParts(s = 1, high = 9) {
  const light = glowPaint(0x7fe9ff),
    soft = glowPaint(0x2f7fb0);
  return [
    lathe(
      [
        [1.75 * s, -0.4],
        [1.75 * s, 0.06],
        [1.6 * s, 0.13],
        [1.42 * s, 0.14],
        [1.36 * s, 0.09],
        [0, 0.09],
      ],
      ...[stoneMat, 0, 0, 0, 40],
    ),
    cyl(1.08 * s, 0.02, soft, 0, 0.1, 0, 1.08 * s, 40),
    turn(ring(1.2 * s, 0.035, light, 0, 0.12, 0), Math.PI / 2),
    // a star of eight points
    ...round(8, (i) => {
      const long = (i % 2 ? 0.55 : 0.95) * s,
        shape = new THREE.Shape();
      shape
        .moveTo(-0.13 * s, 0)
        .lineTo(0.13 * s, 0)
        .lineTo(0, long);
      const ray = mesh(new THREE.ShapeGeometry(shape), light, 0, 0.118, 0);
      return [turn(ray, -Math.PI / 2, 0, 0)];
    }),
    ...round(5, () => {
      const shard = mesh(new THREE.OctahedronGeometry(0.15 * s), light);
      shard.scale.y = 2.2;
      return [
        ...set([shard], 0, 0.55, 1.62 * s),
        cyl(0.07 * s, 0.3, paleStoneMat, 0, 0.2, 1.62 * s, 0.13 * s, 8),
      ];
    }),
    ...beamOfLight(1.0 * s, high),
  ];
}

/** throw the player to where a pad leads */
export function launch(/** @type {Pad} */ pad) {
  const { to, high, time } = pad,
    from = /** @type {Vec} */ ([player.x, player.y, player.z]);
  const [a, b] = [stance.q, frameAt(to.x, to.y, to.z).q].map((q) =>
    turnBy(q, [0, 1, 0]),
  );
  const over = [to.x, to.y, to.z].map(
    (v, k) => (from[k] + v) / 2 + (a[k] + b[k]) * high,
  );
  // look where you are going on the way, and to where it says on landing
  const ahead = turnBack(stance.q, [
    to.x - from[0],
    to.y - from[1],
    to.z - from[2],
  ]);
  if (time > 2.5) player.yaw = Math.atan2(-ahead[0], -ahead[2]);
  Object.assign(state, { tween: null, sitting: null, stepOff: 0 });
  state.flight = {
    ...{ t: 0, time, from, over, to: [to.x, to.y, to.z] },
    ...{ q: stance.q, yaw: player.yaw, turn: wrap(to.yaw - player.yaw) },
  };
}
/** the launcher under your feet, if any */
export function stepOn() {
  if (state.flight || state.tween || !state.wasGrounded) return;
  const pad = pads.find(
    (o) =>
      o.planet === stance.p.i &&
      Math.hypot(player.x - o.at[0], player.y - o.at[1], player.z - o.at[2]) <
        PAD_R,
  );
  if (pad) launch(pad);
}
