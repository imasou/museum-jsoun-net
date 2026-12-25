// @ts-check
// The planets: where they are, how their ground lies and which way is up. Plain
// numbers only, because the server (server/worker.js) needs the same answers.
//
// Every planet is a ball, whatever stands on it. A castle stands on it at some
// spot, turned some way. The planet's own axes are put so that the castle is at
// the top (+y) and looks along +z, so a castle is an ordinary building with upright
// walls and level floors, on foundations that reach down to where the ground is.
//
// Everything on a planet (its solids, its paths, and you while you are there) is
// kept in those axes, measured from the planet's middle in space. `toSpace` turns
// it to where it really is, and only what is drawn or flies between planets needs that.

/** @typedef {[number, number, number]} Vec */
/** @typedef {[number, number, number, number]} Quat */
/**
 * x, y, z: the middle. r: radius. h: how far the floors of its castle are above the
 * middle. cut: so far from the top the ground is cut level, just under those floors
 * and out of sight, and low is how far that is from the middle. wide: so far the
 * castle reaches. hills: how high they are, calm: how far from the top they begin.
 * q: how the planet's axes are turned in space.
 * @typedef {{ i: number, x: number, y: number, z: number, r: number, cut: number, h: number,
 *   low: number, wide: number, hills: number, calm: number, q: Quat }} Planet */

const MOST = 8; // modules (MAX_MODULES in modules.js)
/** a after b @returns {Quat} */
export const both = (
  /** @type {Quat} */ [x, y, z, w],
  /** @type {Quat} */ [a, b, c, d],
) => [
  w * a + x * d + y * c - z * b,
  w * b - x * c + y * d + z * a,
  w * c + x * b - y * a + z * d,
  w * d - x * a - y * b - z * c,
];
/** chance, but the same for everyone and on the server: planet i's nth number */
const chance = (/** @type {number} */ i, /** @type {number} */ n) => {
  let t = Math.imul(i * 97 + n * 1009 + 40503, 1597334677);
  t = Math.imul(t ^ (t >>> 15), 1 | t);
  t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** the turn that brings straight up to look along `way`, itself turned by `round`
 * @returns {Quat} */
function upTo(/** @type {Vec} */ [x, y, z], /** @type {number} */ round) {
  const long = Math.hypot(z, x, 1 + y);
  return both(
    [z / long, 0, -x / long, (1 + y) / long],
    [0, Math.sin(round / 2), 0, Math.cos(round / 2)],
  );
}
const unit = (/** @type {Vec} */ v) => {
  const long = Math.hypot(...v);
  return /** @type {Vec} */ (v.map((a) => a / long));
};
// which way each module's planet lies from the first one, in degrees from north:
// the next one is always about a third of the way round, so that they are on all sides
const TURNS = [-50, 70, 190, 130, -110, 10, -150, 0],
  STRAY = 7; // and how far off that it may be
/** where a castle's planet is, and where on it the castle: always on the half
 * you can see from the first planet; `out` is how much further off it is than it
 * might be @returns {Planet} */
function planet(/** @type {number} */ i, /** @type {number} */ out) {
  const r = 128 + 16 * chance(i, 1),
    turn = TURNS[i - 1] + STRAY * (2 * chance(i, 2) - 1),
    a = (turn * Math.PI) / 180,
    // the last one hangs overhead
    high = i === MOST ? 1.3 : 0.02 + 0.5 * chance(i, 3),
    far = 370 + 60 * chance(i, 4) + out,
    way = /** @type {Vec} */ ([
      Math.sin(a) * Math.cos(high),
      Math.sin(high),
      -Math.cos(a) * Math.cos(high),
    ]);
  // from the point that faces the first planet, 25 to 65 degrees any way
  const side = 2 * Math.PI * chance(i, 5),
    off = 0.44 + 0.7 * chance(i, 6);
  const e1 = unit([way[2], 0, -way[0]]),
    e2 = unit([-way[1] * way[0], 1 - way[1] ** 2, -way[1] * way[2]]);
  const up = /** @type {Vec} */ (
    way.map(
      (v, k) =>
        -v * Math.cos(off) +
        (e1[k] * Math.cos(side) + e2[k] * Math.sin(side)) * Math.sin(off),
    )
  );
  const cut = 9,
    low = Math.sqrt(r * r - cut * cut);
  return {
    ...{ i, r, cut, low, h: low + 0.1, wide: 36 },
    ...{ x: far * way[0], y: far * way[1] - FIRST, z: far * way[2] },
    ...{ hills: 2, calm: 56, q: upTo(up, 2 * Math.PI * chance(i, 7)) },
  };
}
const FIRST = 84;
/** the planet you start on, then one for each module @type {Planet[]} */
export const PLANETS = [
  {
    ...{ i: 0, x: 0, y: -FIRST, z: 0, r: FIRST, cut: 0, low: FIRST, h: FIRST },
    ...{ wide: 0, hills: 1.7, calm: 52, q: [0, 0, 0, 1] },
  },
];
for (let i = 1; i <= MOST; i++) {
  let [p, out] = [planet(i, 0), 0];
  const close = (/** @type {Planet} */ o) =>
    Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z) < o.r + p.r + 100;
  while (PLANETS.some(close)) p = planet(i, (out += 20));
  PLANETS.push(p);
}
export const HOME = PLANETS[0];
/** the planet of module b */
export const planetOf = (/** @type {number} */ b) => PLANETS[b + 1];

const ease = (
  /** @type {number} */ v,
  /** @type {number} */ a,
  /** @type {number} */ b,
) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hash = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
) => {
  const s =
    (Math.imul(x, 374761393) +
      Math.imul(y, 668265263) +
      Math.imul(z, 1274126177)) |
    0;
  const t = Math.imul(s ^ (s >>> 13), 1103515245);
  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
};
/** smooth noise in space, 0 to 1 */
export function noise(
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [u, v, w] = [x - i, y - j, z - k].map((f) => f * f * (3 - 2 * f));
  let sum = 0;
  for (let c = 0; c < 8; c++) {
    const [a, b, d] = [c & 1, (c >> 1) & 1, c >> 2];
    sum +=
      hash(i + a, j + b, k + d) *
      (a ? u : 1 - u) *
      (b ? v : 1 - v) *
      (d ? w : 1 - w);
  }
  return sum;
}

// ---- the way round ---------------------------------------------------------------------
// A track leads out of the gate and all the way round to the back of the castle. It
// is measured in metres from the top: s along it, u to its side (+x of the planet).
/** how far it is once round planet p */
export const roundTrip = (/** @type {Planet} */ p) => 2 * Math.PI * p.r;
export const STRAIGHT = 60, // it leaves and comes back straight
  BENDS = 8; // and wanders this far to the side in between
/** how far the track is from the straight way, s along it */
export function bend(/** @type {Planet} */ p, /** @type {number} */ s) {
  const all = roundTrip(p),
    free = ease(Math.min(s, all - s), STRAIGHT, STRAIGHT + 50);
  return BENDS * free * Math.sin((6 * Math.PI * s) / all + p.i * 1.7);
}
/** the direction of a place on the track @returns {Vec} */
export function trackDir(
  /** @type {Planet} */ p,
  /** @type {number} */ s,
  /** @type {number} */ u,
) {
  const a = s / p.r,
    b = (u + bend(p, s)) / p.r;
  return [Math.sin(b), Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a)];
}
/** the other way round @returns {[s: number, u: number]} */
export function onTrack(
  /** @type {Planet} */ p,
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
) {
  const a = Math.atan2(z, y),
    s = (a < 0 ? a + 2 * Math.PI : a) * p.r;
  return [s, Math.asin(Math.max(-1, Math.min(1, x))) * p.r - bend(p, s)];
}
/** the pond beside it: where, how wide and how deep */
export const pondOf = (/** @type {Planet} */ p) => ({
  ...{ s: roundTrip(p) * (p.i ? 0.68 : 0.62), u: 19 },
  ...{ r: 9.5, deep: 1.3 },
});
export const STREAM = { long: 33, wide: 3.6, deep: 1.2 };
/** where a stream crosses the track: at the watermill and at the stone bridge */
export const streamOf = (/** @type {Planet} */ p) =>
  p.i === 2 || p.i === 3 ? roundTrip(p) / 2 : null;
/** how deep water has cut into the ground, s along the track and u to its side */
export function cutBy(
  /** @type {Planet} */ p,
  /** @type {number} */ s,
  /** @type {number} */ u,
) {
  const pond = pondOf(p),
    far = Math.hypot(s - pond.s, u - pond.u);
  if (far < pond.r) return pond.deep * (1 - ease(far, 3, pond.r));
  const stream = streamOf(p);
  if (stream === null) return 0;
  const across = Math.abs(s - stream),
    { long, wide, deep } = STREAM;
  return (
    deep *
    (1 - ease(across, wide * 0.35, wide)) *
    (1 - ease(Math.abs(u), long - 4, long))
  );
}

/** how far the ground is from the middle of planet p, in the direction (x, y, z) of length 1 */
export function groundR(
  /** @type {Planet} */ p,
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
) {
  if (y > 0.9 && p.low / y < p.r) return p.low / y;
  // how far down from the edge of the top, along the ground
  const down = (Math.acos(y) - Math.atan(p.cut / p.low)) * p.r,
    k = p.r / 15;
  let wild = ease(down, p.calm - p.cut, p.calm - p.cut + 16);
  if (!wild) return p.r;
  // the hills keep off the track and what stands beside it
  const [s, u] = onTrack(p, x, y, z),
    side = Math.abs(u);
  if (side < 40) wild *= ease(side, 24, 40);
  const rough = wild
    ? noise(x * k + 40, y * k + 40, z * k + 40) -
      0.5 +
      0.3 * (noise(x * k * 3 + 9, y * k * 3 + 9, z * k * 3 + 9) - 0.5)
    : 0;
  return p.r + 2 * p.hills * rough * wild - (side < 40 ? cutBy(p, s, u) : 0);
}

/**
 * The plan of a planet is a flat map with its top in the middle: x and z
 * measure how far you walk from there.
 * @returns {Vec} the direction of a place on the plan */
export function dirAt(
  /** @type {Planet} */ p,
  /** @type {number} */ x,
  /** @type {number} */ z,
) {
  const far = Math.hypot(x, z);
  if (far < 1e-6) return [0, 1, 0];
  const a =
    far < p.cut
      ? Math.atan(far / p.low)
      : Math.atan(p.cut / p.low) + (far - p.cut) / p.r;
  const s = Math.sin(a) / far;
  return [x * s, Math.cos(a), z * s];
}
/** the other way round @returns {[number, number]} */
export function planAt(/** @type {Planet} */ p, /** @type {Vec} */ [x, y, z]) {
  const a = Math.acos(Math.max(-1, Math.min(1, y))),
    a0 = Math.atan(p.cut / p.low);
  const far = a < a0 ? p.low * Math.tan(a) : p.cut + (a - a0) * p.r,
    s = Math.hypot(x, z) || 1;
  return [(x / s) * far, (z / s) * far];
}
/** the point on the ground at a place on the plan @returns {Vec} */
export function surface(
  /** @type {Planet} */ p,
  /** @type {number} */ x,
  /** @type {number} */ z,
) {
  const d = dirAt(p, x, z),
    r = groundR(p, ...d);
  return [p.x + d[0] * r, p.y + d[1] * r, p.z + d[2] * r];
}

/** a point of planet p, where it is in space @returns {Vec} */
export function toSpace(
  /** @type {Planet} */ p,
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
) {
  const [a, b, c] = turnBy(p.q, [x - p.x, y - p.y, z - p.z]);
  return [p.x + a, p.y + b, p.z + c];
}
/** a point in space, as planet p has it @returns {Vec} */
export function fromSpace(
  /** @type {Planet} */ p,
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
) {
  const [a, b, c] = turnBack(p.q, [x - p.x, y - p.y, z - p.z]);
  return [p.x + a, p.y + b, p.z + c];
}

/** what the parts of a castle stand on, inside their walls: the hall of stairs,
 * two wings beside it and one behind it (world/halls.js) */
const FLOORS = [
  [-7.3, -10.3, 7.3, 10.3],
  [-27.9, -6.3, -7.3, 14.3],
  [7.3, -6.3, 27.9, 14.3],
  [-10.3, -30.9, 10.3, -10.3],
];
/** is this place, measured from the middle of p, in or on top of its castle? */
export const indoors = (
  /** @type {Planet} */ p,
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
) =>
  p.wide > 0 &&
  y > p.h - 0.6 &&
  FLOORS.some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d);
/** the planet whose ground is nearest: near a planet its own axes and space agree
 * on that, since they share its middle */
export function nearest(
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
) {
  let best = HOME,
    least = Infinity;
  for (const p of PLANETS) {
    const far = Math.hypot(x - p.x, y - p.y, z - p.z) - p.r;
    if (far < least) [best, least] = [p, far];
  }
  return best;
}
/**
 * Which way is up at a point: `q` turns the upright world to it. That is away from
 * the middle, all over the ball. Only in a castle it is straight up, like its walls;
 * the way out through the gate leads gently from one to the other.
 * @returns {{ p: Planet, q: Quat, level: boolean }} */
export function frameAt(
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
  p = nearest(x, y, z),
) {
  const [dx, dy, dz] = [x - p.x, y - p.y, z - p.z],
    side = Math.hypot(dx, dz);
  let t = 1;
  if (indoors(p, dx, dy, dz))
    t = dy < p.h + 3 && Math.abs(dx) < 7.3 ? ease(dz, 0, 10.3) : 0;
  if (t === 0 || side < 1e-6)
    return { p, q: [dy < 0 ? 1 : 0, 0, 0, dy < 0 ? 0 : 1], level: dy > 0 };
  const half = (Math.atan2(side, dy) * t) / 2,
    s = Math.sin(half) / side;
  return { p, q: [dz * s, 0, -dx * s, Math.cos(half)], level: false };
}
/** v turned by q @returns {Vec} */
export function turnBy(/** @type {Quat} */ [x, y, z, w], /** @type {Vec} */ v) {
  const a = 2 * (y * v[2] - z * v[1]),
    b = 2 * (z * v[0] - x * v[2]),
    c = 2 * (x * v[1] - y * v[0]);
  return [
    v[0] + w * a + y * c - z * b,
    v[1] + w * b + z * a - x * c,
    v[2] + w * c + x * b - y * a,
  ];
}
/** and back again @returns {Vec} */
export const turnBack = (
  /** @type {Quat} */ [x, y, z, w],
  /** @type {Vec} */ v,
) => turnBy([-x, -y, -z, w], v);

/** how far a point is above the ground, less than 0 under it */
export function above(
  /** @type {Planet} */ p,
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
) {
  const [dx, dy, dz] = [x - p.x, y - p.y, z - p.z];
  if (indoors(p, dx, dy, dz)) return dy - p.h;
  const far = Math.hypot(dx, dy, dz) || 1;
  return far - groundR(p, dx / far, dy / far, dz / far);
}
/** which way the ground faces at a point near it @returns {Vec} */
export function groundNormal(
  /** @type {Planet} */ p,
  /** @type {Vec} */ [x, y, z],
) {
  const e = 0.35,
    n = /** @type {Vec} */ ([
      above(p, x + e, y, z) - above(p, x - e, y, z),
      above(p, x, y + e, z) - above(p, x, y - e, z),
      above(p, x, y, z + e) - above(p, x, y, z - e),
    ]);
  const long = Math.hypot(...n) || 1;
  return [n[0] / long, n[1] / long, n[2] / long];
}

/** the six sides of a cube blown up to a ball: a and b from -1 to 1 @returns {Vec} */
export function cubeDir(
  /** @type {number} */ face,
  /** @type {number} */ a,
  /** @type {number} */ b,
) {
  const [u, v] = [Math.tan((a * Math.PI) / 4), Math.tan((b * Math.PI) / 4)],
    s = 1 / Math.hypot(1, u, v);
  const d = [
    [1, v, -u],
    [-1, v, u],
    [u, 1, -v],
    [u, -1, v],
    [u, v, 1],
    [-u, v, -1],
  ][face];
  return [d[0] * s, d[1] * s, d[2] * s];
}
export const CUBE_GLSL = `vec3 cubeDir(float face, vec2 at) {
    vec2 t = tan(at * 0.78539816);
    vec3 d = face < 0.5 ? vec3(1.0, t.y, -t.x) : face < 1.5 ? vec3(-1.0, t.y, t.x) : face < 2.5 ? vec3(t.x, 1.0, -t.y)
      : face < 3.5 ? vec3(t.x, -1.0, t.y) : face < 4.5 ? vec3(t.x, t.y, 1.0) : vec3(-t.x, t.y, -1.0);
    return normalize(d);
  }`;
