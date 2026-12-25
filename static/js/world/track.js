// @ts-check
// The track round each planet and what stands beside it, in the order you come by
// (distances from the gate are shares of the way round): a hamlet, a wood, a
// landmark on the far side, a pond with a waterfall and a meadow.
import * as THREE from "three";
import { MODULES } from "../../data.js";
import {
  groundR,
  noise,
  onTrack,
  pondOf,
  roundTrip,
  streamOf,
  trackDir,
} from "../core/planets.js";
import { roundSolid } from "./bumps.js";
import { dice } from "./decor.js";
import * as hamlet from "./hamlet.js";
import * as landmarks from "./landmarks.js";
import { paint } from "./materials.js";
import { ROUND } from "./paths.js";
import {
  footing,
  outside,
  place,
  polar,
  trackFooting,
  worlds,
} from "./place.js";
import { roofTile } from "./roof.js";
import { signsFor } from "./signs.js";
import { mesh } from "./solids.js";
import { hang } from "./turning.js";
import { pond, stream } from "./wilds.js";

/** @typedef {import("../core/planets.js").Planet} Planet */
/** @typedef {{ parts: THREE.Object3D[], solids: import("./bumps.js").Solid[] }} Thing */
const TAU = Math.PI * 2;
/** where the track begins and ends, in metres from the top */
export const startOf = (/** @type {Planet} */ p) => (p.i ? ROUND : 49);
const endOf = (/** @type {Planet} */ p) => roundTrip(p) - (p.i ? ROUND : 23);
/** both @returns {[number, number]} */
export const extentOf = (/** @type {Planet} */ p) => [startOf(p), endOf(p)];
/** where things are beside it, as shares of the way round */
export const PLACES = { hamlet: 0.2, wood: 0.33, far: 0.5, meadow: 0.8 };
const LANDMARKS = ["the observatory", "the watermill", "the forge"];

/** the flat ground a big thing takes up: the woods keep off it
 * @type {{ s: number, u: number, r: number }[][]} */
const taken = [];
/** is there room for a thing r wide here? */
export function clearOfTrack(
  /** @type {Planet} */ p,
  /** @type {import("../core/planets.js").Vec} */ way,
  /** @type {number} */ r,
) {
  const [s, u] = onTrack(p, ...way);
  if (s > startOf(p) - 2 && s < endOf(p) + 2 && Math.abs(u) < r + 1.9)
    return false;
  const stream_ = streamOf(p),
    water = pondOf(p);
  if (stream_ !== null && Math.abs(s - stream_) < r + 5 && Math.abs(u) < 36)
    return false;
  if (Math.hypot(s - water.s, u - water.u - 4) < water.r + 8 + r) return false;
  return !(taken[p.i] ?? []).some(
    (o) => Math.hypot(s - o.s, u - o.u) < o.r + r,
  );
}

// ---- the way itself ---------------------------------------------------------------------
const EARTH = [0x8f7756, 0x9b8362, 0x846c4d].map((c) => new THREE.Color(c));
/** worn earth between two edges of grass, over a row of places on the ground
 * @param {Planet} p @param {number} n @param {(i: number, u: number) => import("../core/planets.js").Vec} dir
 * @param {(i: number) => boolean} [gap] */
function ribbon(p, n, dir, gap = () => false) {
  const roll = dice(p.i + 3),
    across = [-1.5, -1.05, -0.45, 0, 0.45, 1.05, 1.5],
    high = [-0.12, 0.035, 0.03, 0.05, 0.03, 0.035, -0.12]; // two ruts
  /** @type {number[]} */ const position = [],
    /** @type {number[]} */ normal = [],
    /** @type {number[]} */ color = [],
    /** @type {number[]} */ index = [];
  const w = across.length;
  /** how much wider it is here, on one side */
  const wander = (/** @type {number} */ i, /** @type {number} */ k) =>
    0.34 * noise(i * 0.31, k, p.i * 9) + 0.06 * roll();
  for (let i = 0; i <= n; i++) {
    const [l, r] = [wander(i, 0), wander(i, 5)];
    across.forEach((u, k) => {
      const d = dir(i, u * (k < 2 ? 0.9 + l : k > 4 ? 0.9 + r : 1)),
        far = groundR(p, ...d) + high[k];
      position.push(p.x + d[0] * far, p.y + d[1] * far, p.z + d[2] * far);
      normal.push(...d);
      const c = EARTH[Math.floor(roll() * 3)],
        shade = [0.7, 0.9, 1.05, 0.95, 1.05, 0.9, 0.7][k];
      color.push(c.r * shade, c.g * shade, c.b * shade);
      const a = i * w + k;
      if (i && k && !gap(i))
        index.push(a, a - w, a - 1, a - 1, a - w, a - w - 1);
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(color, 3));
  geo.setIndex(index);
  return mesh(geo, paint(0xffffff, "earth"));
}
/** the track of planet p, and the ring round the wall of its castle */
export function layTrack(/** @type {Planet} */ p) {
  const [from, to] = [startOf(p), endOf(p)],
    n = Math.round(to - from),
    water = streamOf(p);
  const s = (/** @type {number} */ i) => from + ((to - from) * i) / n;
  const parts = [
    ribbon(
      ...[p, n],
      (i, u) => trackDir(p, s(i), u),
      (i) => water !== null && Math.abs(s(i) - water) < 4.6,
    ),
  ];
  if (p.i) {
    const steps = 300;
    parts.push(
      ribbon(p, steps, (i, u) => {
        const [x, z] = polar((-i / steps) * TAU, ROUND + u),
          { up } = footing(p, x, z);
        return /** @type {import("../core/planets.js").Vec} */ (up);
      }),
    );
  }
  return parts;
}
const EVERY = 27; // metres from lamp to lamp
/** lamps on either side of it, and round the wall */
function light(/** @type {Planet} */ p) {
  const water = streamOf(p),
    [from, to] = [startOf(p) + 9, endOf(p) - 5],
    n = Math.round((to - from) / EVERY);
  const lamp = (/** @type {ReturnType<typeof footing>} */ foot) => {
    const parts = hamlet.postLamp();
    place(p, parts, {
      ...{ x: 0, z: 0, foot, reach: 1.5 },
      solids: [roundSolid(0, 0, 0.13, -1, 2.9)],
    });
    const { at, up } = foot,
      [x, y, z] = at.map((v, k) => v + up[k] * hamlet.LAMP);
    outside[p.i].lamps.push({ x, y, z, power: 2.8 });
  };
  for (let i = 0; i <= n; i++) {
    const s = from + ((to - from) * i) / n,
      k = i % 2 ? 1 : -1;
    if (water !== null && Math.abs(s - water) < 8) continue;
    lamp(trackFooting(p, s, k * 2.05, (-k * TAU) / 4));
  }
  if (!p.i) return;
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * TAU,
      [x, z] = polar(a, ROUND + 2.05);
    // its arm reaches in, over the way
    lamp(footing(p, x, z, Math.atan2(-x, -z)));
  }
}

/** boards on a post: each says where the way it points to leads
 * @param {Planet} p @param {number} s @param {number} u
 * @param {[name: string, on: boolean][]} ways on: further along the track, not back */
function signpost(p, s, u, ways) {
  const foot = trackFooting(p, s, u),
    hue = p.i ? (MODULES[p.i - 1].hue ?? 0) : 0.36;
  place(p, hamlet.signpost(ways.length), {
    ...{ x: 0, z: 0, foot, reach: 1 },
    solids: [roundSolid(0, 0, 0.14, -1, 2.4)],
  });
  const hold = new THREE.Group();
  ways.forEach(([name, on], i) => {
    const sign = signsFor({ name, hue, weeks: [] }),
      arm = new THREE.Group();
    // the same on both sides
    const back = sign(0, 2.5, 0, 0, 0);
    back.rotation.y = Math.PI;
    back.position.z = -0.06;
    arm.add(sign(0, 2.5, 0, 0, 0), back);
    // it points along +z or -z, away from its post
    for (const o of arm.children) o.position.x += 1.15;
    arm.rotation.y = ((on ? -1 : 1) * TAU) / 4 + (i % 2 ? 0.1 : -0.1);
    arm.position.y = 2.25 + (ways.length - 1 - i) * 0.44;
    hold.add(arm);
  });
  hold.position.fromArray(foot.at);
  hold.quaternion.fromArray(foot.q);
  worlds[p.i].add(hold);
}

// ---- what stands beside it ----------------------------------------------------------------
/** a place beside the track that things are set down at: z on along it, x to its side
 * @param {Planet} p @param {number} s @param {number} u */
function site(p, s, u) {
  return {
    /** @param {Thing} thing @param {number} x @param {number} z
     * @param {{ round?: number, bare?: number, sunk?: number, keep?: number, light?: number, reach?: number, dry?: boolean }} [o] */
    put(
      thing,
      x,
      z,
      { round = 0, bare, sunk = 0.04, keep, light, reach, dry } = {},
    ) {
      const foot = trackFooting(p, s + z, u + x, round, sunk, dry);
      const wide = Math.max(
        ...[2.5, reach ?? 0],
        ...thing.solids.map((o) =>
          Math.max(Math.hypot(o.x0, o.z0), Math.hypot(o.x1, o.z1)),
        ),
      );
      place(p, /** @type {any} */ (thing.parts), {
        ...{ x: 0, z: 0, foot, bare, light },
        ...{ solids: thing.solids, reach: wide + 1 },
      });
      if (keep) (taken[p.i] ??= []).push({ s: s + z, u: u + x, r: keep });
      return foot;
    },
  };
}
const things = (/** @type {THREE.Object3D[]} */ parts) => ({
  parts,
  solids: [],
});
/** a fence through some corners of a site
 * @param {ReturnType<typeof site>} at @param {[number, number][]} corners @param {() => number} roll */
function fenced(at, corners, roll) {
  for (let i = 1; i < corners.length; i++) {
    const [[x0, z0], [x1, z1]] = [corners[i - 1], corners[i]],
      long = Math.hypot(x1 - x0, z1 - z0),
      n = Math.max(1, Math.round(long / 1.9));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      at.put(
        hamlet.fence(long / n, roll),
        ...[x0 + (x1 - x0) * t, z0 + (z1 - z0) * t],
        { round: Math.atan2(-(z1 - z0), x1 - x0) },
      );
    }
  }
}
/** @param {Planet} p @param {ReturnType<typeof site>} at @param {() => number} roll */
function windmill(p, at, roll) {
  const foot = at.put(hamlet.windmill(roofTile(0.6), roll), -13.5, 15, {
    ...{ round: TAU / 4 + 0.5, bare: 3.3, keep: 9, light: 1.8 },
  });
  hang(p.i, hamlet.sails(), {
    ...{ foot, axle: hamlet.SAILS_AT, rate: 0.55 },
  });
  fenced(
    at,
    [
      [-7, 19.5],
      [-10, 22],
      [-17, 22],
    ],
    roll,
  );
}
/** a few houses facing the track, with a garden and a hay cart; `mill`: and a windmill */
function village(
  /** @type {Planet} */ p,
  /** @type {() => number} */ roll,
  /** @type {boolean} */ mill,
) {
  const s = roundTrip(p) * PLACES.hamlet,
    at = site(p, s, 0),
    lamp = { light: 1.8 };
  const [IN, OUT] = [-TAU / 4, TAU / 4]; // towards the track from the one side and the other
  const house = (
    /** @type {number} */ x,
    /** @type {number} */ z,
    /** @type {number} */ w,
  ) =>
    at.put(hamlet.cottage({ w, d: 4.6, roll }), x, z, {
      ...{ round: (x > 0 ? IN : OUT) + (roll() - 0.5) * 0.3 },
      ...{ bare: 4.6, keep: 6.5, sunk: 0.02, ...lamp },
    });
  house(9.5, -9, 6.2);
  house(-9.3, 1.5, 5.6);
  if (mill) house(9.8, 6.5, 5.4);
  at.put(things(hamlet.garden(roll)), 10.2, -0.9 + (mill ? -0.4 : 3), {
    ...{ round: TAU / 4, bare: 3.1, keep: 4 },
  });
  const z = mill ? -1.3 : 2.1;
  fenced(
    at,
    [
      [7.2, z - 2.6],
      [13.4, z - 2.6],
      [13.4, z + 3.2],
      [7.2, z + 3.2],
      [7.2, z + 1.4],
    ],
    roll,
  );
  at.put(hamlet.cart(roll), -5.2, -7.5, { round: 0.5, bare: 1.3, keep: 2.5 });
  at.put(hamlet.haystack(), -11.5, -8.5, { bare: 1.5, keep: 2.5 });
  at.put(hamlet.haystack(), -8.6, -11.8, { bare: 1.5, keep: 2.5 });
  at.put(hamlet.woodpile(), -9.6, 8.2, { round: OUT, bare: 1.4, keep: 2 });
  fenced(
    at,
    [
      [-6.2, -14.5],
      [-14.5, -14.5],
      [-14.5, -4.5],
    ],
    roll,
  );
  if (mill) windmill(p, at, roll);
}

/** the landmark on the far side of the planet of module b */
function landmark(/** @type {Planet} */ p, /** @type {() => number} */ roll) {
  const at = site(p, roundTrip(p) / 2, 0),
    tile = roofTile(MODULES[p.i - 1].hue ?? 0),
    big = { bare: 5.5, keep: 9, light: 2 };
  if (p.i === 1) {
    at.put(landmarks.observatory(), 12, 0, {
      round: -TAU / 4,
      ...big,
      bare: 6.5,
    });
    at.put(landmarks.sundial(), -8.5, 1, { round: 0, bare: 4.3, keep: 5 });
    at.put(hamlet.cottage({ w: 5.6, d: 4.4, roll }), -9.5, -13, {
      ...{ round: TAU / 4, bare: 4.4, keep: 6.5, light: 1.8 },
    });
  } else if (p.i === 2) {
    at.put(landmarks.plankBridge(), 0, 0, { sunk: 0, dry: true });
    // the wheel hangs in the stream, beside the house
    at.put(landmarks.millhouse(roll), 10.5, 8.3, {
      ...{ round: -TAU / 4, ...big, sunk: 0.02 },
    });
    hang(p.i, landmarks.waterwheel(), {
      foot: trackFooting(p, roundTrip(p) / 2 + 2.1, 10.5, Math.PI, 0, true),
      ...{ axle: [0, 1.45, 0], round: 0, rate: 0.7 },
    });
    at.put(hamlet.cart(roll), 5.2, 14.5, { round: 0.3, bare: 1.3, keep: 2.5 });
    at.put(hamlet.cottage({ w: 5.4, d: 4.4, roll }), -10, -10.5, {
      ...{ round: TAU / 4, bare: 4.4, keep: 6.5, light: 1.8 },
    });
  } else if (p.i === 3) {
    at.put(landmarks.stoneBridge(), 0, 0, { sunk: 0, dry: true });
    at.put(landmarks.forge(tile, roll), 8.8, 12, { round: -TAU / 4, ...big });
    at.put(hamlet.cottage({ w: 5.8, d: 4.6, roll }), -9.8, 12.5, {
      ...{ round: TAU / 4, bare: 4.4, keep: 6.5, light: 1.8 },
    });
    at.put(hamlet.woodpile(), 6.8, 18.6, {
      round: -TAU / 4,
      bare: 1.4,
      keep: 2,
    });
  }
}
/** everything beside the track of planet p */
export function furnishTrack(/** @type {Planet} */ p) {
  const roll = dice(p.i * 7 + 5),
    all = roundTrip(p);
  light(p);
  village(p, roll, !p.i);
  pond(p, roll);
  stream(p, roll);
  if (p.i) landmark(p, roll);
  const far = p.i ? (LANDMARKS[p.i - 1] ?? "the far side") : "the pond",
    home = p.i ? "the castle" : "the great willow",
    hamlet_ = p.i ? "the farm" : "the village";
  signpost(p, startOf(p) + 3, 2.6, [
    [hamlet_, true],
    [far, true],
  ]);
  signpost(p, all * PLACES.hamlet + 23, -2.6, [
    [p.i ? "the wood" : far, true],
    [home, false],
  ]);
  if (!p.i)
    signpost(p, all * 0.7, -2.6, [
      [home, true],
      ["the pond", false],
    ]);
  else {
    signpost(p, all * 0.5 - 20, 2.6, [
      [far, true],
      [hamlet_, false],
    ]);
    signpost(p, all * 0.6, -2.6, [
      ["the pond", true],
      [far, false],
    ]);
    signpost(p, endOf(p) - 3, 2.6, [
      ["the meadow", false],
      ["the pond", false],
    ]);
  }
}
