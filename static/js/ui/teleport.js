// @ts-check
// Move where you want to be: the move button (v) puts a ring on the place you are
// looking at, and a click takes you there. The mouse wheel lifts the ring through
// the floors of a castle, up or down. A click on a seat always sits you on it.
import * as THREE from "three";
import {
  BODY_HEIGHT,
  BODY_RADIUS,
  EYE_HEIGHT,
  GROUND_RADIUS,
  STEP_HEIGHT,
  select,
} from "../core/config.js";
import {
  PLANETS,
  above,
  frameAt,
  indoors,
  fromSpace,
  groundNormal,
  toSpace,
  turnBack,
  turnBy,
} from "../core/planets.js";
import { camera } from "../core/renderer.js";
import { state } from "../core/state.js";
import { free, player, put, stance, support } from "../player/physics.js";
import { beside, castles, props } from "../world/bumps.js";
import { worlds } from "../world/place.js";
import { card, fade } from "./elements.js";

/** @typedef {import("../core/planets.js").Vec} Vec */
/** @typedef {import("../world/bumps.js").Solid} Solid */
/** @typedef {import("../world/bumps.js").Prop} Prop */
/** @typedef {import("../core/planets.js").Planet} Planet */
const REACH = 420; // metres
const SIT = 7;

/** the same for an outline, from where the ray is in its box
 * @param {Solid} o @param {Vec} from @param {Vec} way @param {[number, number]} along
 * @param {number} axis @returns {{ t: number, axis: number, way: number } | null} */
function meetRing(o, from, way, [t0, t1], axis) {
  const inside = (/** @type {number} */ t) =>
    beside(o, from[0] + way[0] * t, from[2] + way[2] * t) === 0;
  if (inside(t0 + 1e-6))
    return { t: t0, axis: axis === 1 ? 1 : 0, way: way[axis] };
  const n = Math.ceil((t1 - t0) * 8);
  for (let i = 1; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n;
    if (inside(t)) return { t, axis: 0, way: way[0] };
  }
  return null;
}
/** where a ray first meets a box: how far, and which face @returns {{ t: number, axis: number, way: number } | null} */
function meet(
  /** @type {Solid} */ o,
  /** @type {Vec} */ from,
  /** @type {Vec} */ way,
  /** @type {number} */ most,
) {
  let [t0, t1, axis] = [0, most, -1];
  const [lo, hi] = [
    [o.x0, o.y0, o.z0],
    [o.x1, o.y1, o.z1],
  ];
  for (let k = 0; k < 3; k++) {
    const inv = 1 / (way[k] || 1e-9);
    const [a, b] = [(lo[k] - from[k]) * inv, (hi[k] - from[k]) * inv];
    const near = Math.min(a, b);
    if (near > t0) [t0, axis] = [near, k];
    t1 = Math.min(t1, Math.max(a, b));
    if (t0 > t1) return null;
  }
  if (axis >= 0 && o.ring) return meetRing(o, from, way, [t0, t1], axis);
  return axis < 0 ? null : { t: t0, axis, way: way[axis] };
}
/** @typedef {{ t: number, p: Planet, kind: "ground" | "top" | "side" | "under", prop?: Prop, solid?: Solid, at?: Vec }} Hit */
/** the first solid of planet p along a ray @param {Planet} p @param {Vec} from @param {Vec} way @param {number} most */
function solidOn(p, from, way, most) {
  /** @type {Hit | null} */ let best = null;
  const look = (
    /** @type {Solid[]} */ list,
    /** @type {Vec} */ a,
    /** @type {Vec} */ d,
    /** @type {Prop | undefined} */ prop,
  ) => {
    for (const o of list) {
      const hit = o.on && meet(o, a, d, best?.t ?? most);
      if (!hit) continue;
      const flat = hit.axis === 1 && !o.slip;
      const kind = !flat ? "side" : hit.way < 0 ? "top" : "under";
      const at = /** @type {Vec} */ (a.map((v, k) => v + d[k] * hit.t));
      best = { t: hit.t, p, kind, prop, solid: o, at };
    }
  };
  look(castles[p.i], from, way, undefined);
  for (const o of props[p.i]) {
    const d = /** @type {Vec} */ (from.map((v, k) => v - o.at[k]));
    // far off to the side of the ray
    const along = -(d[0] * way[0] + d[1] * way[1] + d[2] * way[2]);
    const off = Math.hypot(...d.map((v, k) => v + way[k] * along));
    if (off < o.reach + 3 && along > -4)
      look(o.solids, turnBack(o.q, d), turnBack(o.q, way), o);
  }
  return best;
}
/** where a ray meets the ground of planet p @returns {number | null} */
function groundOn(
  /** @type {Planet} */ p,
  /** @type {Vec} */ from,
  /** @type {Vec} */ way,
  /** @type {number} */ most,
) {
  const d = from.map((v, k) => v - [p.x, p.y, p.z][k]),
    mid = -(d[0] * way[0] + d[1] * way[1] + d[2] * way[2]),
    off2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 - mid * mid,
    wide = p.r + p.hills;
  if (off2 > wide * wide) return null;
  const half = Math.sqrt(wide * wide - off2);
  let t = Math.max(0, mid - half);
  const end = Math.min(most, mid + half);
  for (let i = 0; i < 90 && t < end; i++) {
    const high = above(
      ...[p, from[0] + way[0] * t, from[1] + way[1] * t],
      from[2] + way[2] * t,
    );
    if (high < 0.03) return t;
    t += Math.max(0.06, high * 0.55);
  }
  return null;
}
/** a look in space, as planet p has it @returns {[Vec, Vec]} */
const asSeenFrom = (
  /** @type {Planet} */ p,
  /** @type {Vec} */ eye,
  /** @type {Vec} */ sight,
) => [fromSpace(p, ...eye), turnBack(p.q, sight)];
/** what a look in space, from `eye` along `sight`, meets first */
function lookAlong(
  /** @type {Vec} */ eye,
  /** @type {Vec} */ sight,
  reach = REACH,
) {
  /** @type {Hit | null} */ let best = null;
  for (const p of PLANETS) {
    if (p.i && !castles[p.i].length) continue; // no such module
    const [from, way] = asSeenFrom(p, eye, sight);
    /** @type {number} */ const most = best?.t ?? reach;
    const t = groundOn(p, from, way, most);
    if (t !== null) best = { t, p, kind: "ground" };
    best = solidOn(p, from, way, best?.t ?? most) ?? best;
  }
  return best;
}

/** the heights you could stand at over (x, z) in a castle, lowest first
 * @param {Planet} p @param {number} x @param {number} z */
function storeys(p, x, z) {
  const column = castles[p.i].filter(
    (o) => o.on && beside(o, x, z) < BODY_RADIUS,
  );
  const tops = column.filter((o) => beside(o, x, z) < GROUND_RADIUS && !o.slip);
  return [p.y + p.h, ...tops.map((o) => o.y1)]
    .sort((a, b) => a - b)
    .filter(
      (y, i, all) =>
        (i === 0 || y - all[i - 1] > 0.02) &&
        !column.some(
          (o) => o.y1 > y + STEP_HEIGHT && o.y0 < y + BODY_HEIGHT - 0.01,
        ),
    );
}
/** @typedef {{ at: Vec, out: Vec, high: number }} Seat a place to sit, the way you
 * look there, and how high it is */
/** @typedef {{ p: Planet, far: number, x: number, y: number, z: number, seat?: Seat, through?: boolean }} Spot */
const along = (/** @type {number} */ v, /** @type {number} */ most) =>
  Math.max(-most, Math.min(most, v));
/** the seat you look at, if it is one @returns {Seat | null} */
function seatIn(/** @type {Hit} */ { prop, solid: o, at }) {
  if (prop?.seat && at) {
    const { x, z } = prop.seat,
      d = turnBy(prop.q, [along(at[0], 0.65) + x, 0, z]);
    return {
      at: [prop.at[0] + d[0], prop.at[1] + d[1], prop.at[2] + d[2]],
      out: turnBy(prop.q, [0, 0, 1]),
      high: prop.seat.y,
    };
  }
  if (o?.seat === undefined || !at) return null;
  const out = /** @type {Vec} */ ([Math.sin(o.seat), 0, Math.cos(o.seat)]);
  const [cx, cz] = [(o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2],
    side = Math.abs(out[0]) > 0.5; // it runs along z
  const most = (side ? o.z1 - o.z0 : o.x1 - o.x0) / 2 - 0.4;
  return {
    at: side
      ? [cx, o.y0, cz + along(at[2] - cz, most)]
      : [cx + along(at[0] - cx, most), o.y0, cz],
    out,
    high: Math.max(0.35, Math.min(0.75, o.y1 - o.y0)),
  };
}
/** the place you would stand after looking there @returns {Spot | null} */
function standAt(/** @type {Vec} */ eye, /** @type {Vec} */ sight) {
  const hit = lookAlong(eye, sight, armed ? REACH : SIT);
  if (!hit) return null;
  const { p, kind, t: far } = hit,
    [from, way] = asSeenFrom(p, eye, sight),
    seat = hit.t < SIT ? seatIn(hit) : null;
  if (seat) return { p, far, x: 0, y: 0, z: 0, seat };
  if (!armed) return null;
  // beside a wall, not in it
  const t = kind === "side" ? Math.max(0, hit.t - BODY_RADIUS - 0.12) : hit.t;
  const [x, y, z] = from.map((v, k) => v + way[k] * t);
  // on top of something that is not part of the castle
  if (kind === "top" && hit.prop) return { p, far, x, y, z };
  if (indoors(p, x - p.x, y - p.y, z - p.z)) {
    const list = storeys(p, x, z);
    if (!list.length) return null;
    // under a ceiling: the floor above it; else the nearest one below
    let i = list.filter((h) => h <= y + 0.3).length - 1;
    if (kind === "under") i = Math.min(list.length - 1, i + 1);
    const to = Math.max(0, Math.min(list.length - 1, Math.max(0, i) + lifted));
    lifted = to - Math.max(0, i);
    return {
      ...{ p, far, x, y: list[to], z },
      through: lifted !== 0 || kind === "under",
    };
  }
  lifted = 0;
  const at = onGround(p, [x, y, z]);
  return at && { ...at, p, far };
}
/** @returns {{ x: number, y: number, z: number } | null} */
function onGround(/** @type {Planet} */ p, /** @type {Vec} */ at) {
  const { q } = frameAt(...at, p),
    up = turnBy(q, [0, 1, 0]);
  if (turnBack(q, groundNormal(p, at))[1] < 0.72) return null; // too steep
  let [x, y, z] = at;
  for (let i = 0; i < 4; i++) {
    const high = above(p, x, y, z);
    x -= up[0] * high;
    y -= up[1] * high;
    z -= up[2] * high;
  }
  return { x, y, z };
}

// ---- the mark ------------------------------------------------------------------------
const mark = new THREE.Group();
const glow = (/** @type {THREE.BufferGeometry} */ geo, opacity = 0.9) => {
  const m = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      ...{ color: 0xffdf96, transparent: true, opacity },
      ...{ depthWrite: false, side: THREE.DoubleSide },
    }),
  );
  m.renderOrder = 20;
  m.userData.moves = true;
  mark.add(m);
  return m;
};
const flat = (/** @type {number} */ a, /** @type {number} */ b) =>
  new THREE.RingGeometry(a, b, 40).rotateX(-Math.PI / 2);
const parts = [
  glow(flat(0.34, 0.42)),
  glow(flat(0, 0.34), 0.16),
  glow(
    new THREE.CylinderGeometry(0.012, 0.012, 1, 6).translate(0, 0.5, 0),
    0.45,
  ),
];
mark.visible = false;
let lifted = 0; // floors above (or below) the one you look at
/** @type {Spot | null} */ let spot = null;
let armed = false; // the move button is on
const button = select("#open-move");
/** turn the move button on or off */
export function armMove(on = !armed) {
  armed = on;
  lifted = 0;
  button.classList.toggle("held", on);
  button.setAttribute("aria-pressed", String(on));
}
const sight = new THREE.Vector3();

/** follow the crosshair @param {boolean} on whether a click would go somewhere */
export function aimMark(on) {
  spot = null;
  if (on && !state.flight && !state.sitting && !state.tween) {
    camera.getWorldDirection(sight);
    const up = turnBy(stance.q, [0, EYE_HEIGHT, 0]);
    spot = standAt(
      toSpace(stance.p, player.x + up[0], player.y + up[1], player.z + up[2]),
      /** @type {Vec} */ (sight.toArray()),
    );
  }
  mark.visible = spot !== null && !spot.seat;
  document.body.classList.toggle("sit", Boolean(spot?.seat));
  if (!spot || spot.seat) return;
  worlds[spot.p.i].add(mark); // it stands as its planet does
  mark.position.set(spot.x, spot.y, spot.z);
  mark.quaternion.fromArray(frameAt(spot.x, spot.y, spot.z, spot.p).q);
  mark.translateY(0.04);
  mark.scale.setScalar(Math.max(1, spot.far / 14));
  for (const m of parts) m.material.depthTest = !spot.through;
}
/** a click: go to the mark, which turns the button off, or sit down @returns {boolean} whether there was one */
export function goToMark() {
  if (!spot) return false;
  const { x, y, z, seat } = spot;
  if (seat) return sit(seat);
  armMove(false);
  jump({ x, y, z });
  return true;
}
/** a free place beside someone, looking at them @param {{ x: number, y: number, z: number }} them */
export function nextTo({ x, y, z }) {
  const { q } = frameAt(x, y, z),
    was = { ...player };
  let best = { x, y, z, yaw: player.yaw, pitch: 0 };
  for (let i = 0; i < 8; i++) {
    const yaw = (i * Math.PI) / 4,
      d = turnBy(q, [Math.sin(yaw) * 1.4, 0.05, Math.cos(yaw) * 1.4]);
    const at = { x: x + d[0], y: y + d[1], z: z + d[2], yaw, pitch: 0 };
    put({ ...player, ...at });
    const { gap } = support();
    if (!free() || gap < -STEP_HEIGHT || gap > 1.2) continue;
    best = at;
    break;
  }
  put(was);
  return best;
}
/** be somewhere else, with a blink @param {{ x: number, y: number, z: number, yaw?: number, pitch?: number }} to */
export function jump(to) {
  fade.classList.add("on");
  setTimeout(() => {
    const { yaw, pitch } = player;
    Object.assign(state, { tween: null, flight: null, sitting: null });
    put({ yaw, pitch, ...to });
    state.stepOff = 0;
    lifted = 0;
    fade.classList.remove("on");
  }, 150);
}
function sit(/** @type {Seat} */ { at: [x, y, z], out, high }) {
  const before = { x: player.x, y: player.y, z: player.z };
  put({ ...player, x, y, z });
  const ahead = turnBack(stance.q, out);
  player.yaw = Math.atan2(-ahead[0], -ahead[2]);
  player.pitch = 0;
  state.sitting = { before, high };
  armMove(false);
  return true;
}
addEventListener(
  "wheel",
  (e) => {
    if (!armed || !document.pointerLockElement || card.classList.contains("on"))
      return;
    lifted += e.deltaY < 0 ? 1 : -1;
  },
  { passive: true },
);

/** a tap on a touch screen: go where the finger points, or sit there */
export function tapGo(/** @type {Vec} */ from, /** @type {Vec} */ way) {
  spot = standAt(from, way);
  return goToMark();
}
