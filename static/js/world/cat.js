// @ts-check
// The cat as you see it, and the food that lies about for it. It walks in its own
// world, on the flat plan of its planet; here all of it is stood on the round ground.
// It is as solid as it looks to you, since to itself nobody is.
import * as THREE from "three";
import { CAT_PLANET } from "../core/cat-garden.js";
import { PLANET } from "../core/cat-plan.js";
import { player, stance } from "../player/physics.js";
import { cat, playCat } from "../net/cat.js";
import { PER_SEGMENT } from "../net/playback.js";
import { props, roundSolid } from "./bumps.js";
import { catBody, morsel } from "./cat-body.js";
import { footing, worlds } from "./place.js";

const FUR = 0.02, // metres, over the parts of its body
  TALL = 0.6, // metres: over this nobody steps, and the cat is lower
  SEEN = 60; // from so far its shadow is not worth the trouble

/** where its feet are, with all of it above */
const stand = new THREE.Group();
stand.visible = false;
worlds[CAT_PLANET].add(stand);
/** @type {import("../net/cat.js").CatSegment[] | null} */
let made = null;
/** @type {ReturnType<typeof catBody> | null} */
let body = null;
/** @type {import("./bumps.js").Prop} */
const solid = { at: [0, 0, 0], q: [0, 0, 0, 1], reach: 1, solids: [] };
/** @type {[number, number] | null} */
let spot = null;
let stirredAt = -Infinity;
/** the middle of the cat on the plan, or null while it is not there */
export const catSpot = () => spot;
/** whether it moved lately where you can see its shadow */
export const catStirs = () => performance.now() - stirredAt < 200;

function build() {
  made = cat.segments;
  body?.group.removeFromParent();
  body = catBody(cat.segments);
  stand.add(body.group);
  was = null;
  solid.solids = cat.segments.map(({ name, shapes }) => {
    const wide = Math.max(...shapes.map(({ shape }) => shape.radius));
    const o = roundSolid(0, 0, wide + FUR, -1, TALL);
    o.slip = true;
    o.on = !name.startsWith("tail");
    return o;
  });
}

/** the pose before this one @type {Float32Array | null} */
let was = null;
/** put it where the pose has it, seen from the spot under its middle; how far its
 * parts went since the last one */
function pose(/** @type {Float32Array} */ now) {
  const n = cat.segments.length;
  let [x, z, stir] = [0, 0, 0];
  for (let i = 0; i < n * PER_SEGMENT; i += PER_SEGMENT) {
    x += now[i] / n;
    z += now[i + 2] / n;
    for (let k = i; was && k < i + 3; k++)
      stir = Math.max(stir, Math.abs(now[k] - was[k]));
  }
  was = now.slice();
  const { at, q } = footing(PLANET, x, z);
  stand.position.fromArray(at);
  stand.quaternion.fromArray(q);
  body?.move(now, x, z);
  body?.shut(cat.doing === "asleep");
  solid.solids.forEach((o, i) => {
    const [cx, cz] = [now[i * PER_SEGMENT] - x, now[i * PER_SEGMENT + 2] - z],
      r = o.r ?? 0;
    Object.assign(o, {
      cx,
      cz,
      x0: cx - r,
      x1: cx + r,
      z0: cz - r,
      z1: cz + r,
    });
  });
  solid.at = at;
  solid.q = q;
  spot = [x, z];
  return stir;
}

/** pieces of food, as many as there ever were at once @type {THREE.Mesh[]} */
const pieces = [];
let laid = cat.food;
function layFood() {
  laid = cat.food;
  while (pieces.length < laid.length) {
    pieces.push(morsel());
    worlds[CAT_PLANET].add(pieces[pieces.length - 1]);
  }
  pieces.forEach((piece, i) => {
    const o = laid[i];
    piece.visible = Boolean(o);
    if (!o) return;
    // turned by where it lies, so that it stays so when another is eaten
    const { at, q } = footing(PLANET, o.x, o.z, o.x * 37 + o.z * 91);
    piece.position.fromArray(at);
    piece.quaternion.fromArray(q);
  });
}

/** once a frame @param {number} now */
export function drawCat(now) {
  playCat(now);
  if (cat.segments !== made) build();
  if (cat.food !== laid) layFood();
  const there = cat.pose !== null;
  if (there !== stand.visible) {
    stand.visible = there;
    const list = props[CAT_PLANET];
    if (there) list.push(solid);
    else list.splice(list.indexOf(solid), 1);
  }
  if (!there || !cat.pose) {
    spot = null;
    return;
  }
  const near =
    stance.p === PLANET &&
    Math.hypot(
      ...[player.x, player.y, player.z].map((v, k) => v - solid.at[k]),
    ) < SEEN;
  if (pose(cat.pose) > 2e-4 && near) stirredAt = now;
}
