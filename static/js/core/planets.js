// @ts-check
// The planets: where they are, how their ground lies and which way is up. Plain
// numbers only, because the server (server/worker.js) needs the same answers.
//
// Every planet is a ball, and a castle stands on it at some spot, turned some way.
// The planet's own axes are put so that the castle is at the top (+y) and looks
// along +z, so a castle is an ordinary building with upright walls on level
// ground, and "up" only starts to lean where the ground curves away round it.
//
// Everything on a planet (its solids, its paths, and you while you are there) is
// kept in those axes, measured from the planet's middle in space. `toSpace` turns
// it to where it really is, and only what is drawn or flies between planets needs that.

/** @typedef {[number, number, number]} Vec */
/** @typedef {[number, number, number, number]} Quat */
/**
 * x, y, z: the middle. r: radius. cut: how far the level ground at the top
 * reaches, h: how far it is above the middle: just enough that its edge is on
 * the ball. flat: up to here "up" is exactly +y. hills: how high they are, calm:
 * how far from the top they begin. q: how the planet's axes are turned in space.
 * @typedef {{ i: number, x: number, y: number, z: number, r: number, cut: number, h: number,
 *   flat: number, hills: number, calm: number, q: Quat }} Planet */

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
// roughly which way each module's planet lies from the first one: degrees from
// north, on the side its launcher is on
const TURNS = [-32, 32, 85, -85, 132, -132, 180, 0],
  STRAY = 16; // and how far off that it may be
/** where a castle's planet is, and where on it the castle: always on the half
 * you can see from the first planet; `out` is how much further off it is than it
 * might be @returns {Planet} */
function planet(/** @type {number} */ i, /** @type {number} */ out) {
  const r = 100 + 16 * chance(i, 1),
    turn = TURNS[i - 1] + STRAY * (2 * chance(i, 2) - 1),
    a = (turn * Math.PI) / 180,
    // the last one hangs overhead
    high = i === MOST ? 1.2 : -0.06 + 0.62 * chance(i, 3),
    far = 270 + 70 * chance(i, 4) + out,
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
  const cut = 39;
  return {
    ...{ i, r, cut, h: Math.sqrt(r * r - cut * cut), flat: 38.5 },
    ...{ x: far * way[0], y: far * way[1] - 60, z: far * way[2] },
    ...{ hills: 2, calm: 56, q: upTo(up, 2 * Math.PI * chance(i, 7)) },
  };
}
const FIRST = Math.sqrt(84 * 84 - 16 * 16);
/** the planet you start on, then one for each module @type {Planet[]} */
export const PLANETS = [
  {
    ...{ i: 0, x: 0, y: -FIRST, z: 0, r: 84, cut: 16, h: FIRST, flat: 10 },
    ...{ hills: 1.7, calm: 52, q: [0, 0, 0, 1] },
  },
];
for (let i = 1; i <= MOST; i++) {
  let [p, out] = [planet(i, 0), 0];
  const close = (/** @type {Planet} */ o) =>
    Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z) < o.r + p.r + 70;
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

/** how far the ground is from the middle of planet p, in the direction (x, y, z) of length 1 */
export function groundR(
  /** @type {Planet} */ p,
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
) {
  const top = y > 0.2 ? p.h / y : 1e6;
  if (top < p.r) return top;
  // how far down from the edge of the top, along the ground
  const down = (Math.acos(y) - Math.atan(p.cut / p.h)) * p.r,
    k = p.r / 15;
  const wild = ease(down, p.calm - p.cut, p.calm - p.cut + 16);
  const rough = wild
    ? noise(x * k + 40, y * k + 40, z * k + 40) -
      0.5 +
      0.3 * (noise(x * k * 3 + 9, y * k * 3 + 9, z * k * 3 + 9) - 0.5)
    : 0;
  return p.r + 2 * p.hills * rough * wild;
}

/**
 * The plan of a planet is a flat map with its top in the middle: on the level
 * ground x and z are metres as you see them, and further out they still
 * measure how far you walk from the top.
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
      ? Math.atan(far / p.h)
      : Math.atan(p.cut / p.h) + (far - p.cut) / p.r;
  const s = Math.sin(a) / far;
  return [x * s, Math.cos(a), z * s];
}
/** the other way round @returns {[number, number]} */
export function planAt(/** @type {Planet} */ p, /** @type {Vec} */ [x, y, z]) {
  const a = Math.acos(Math.max(-1, Math.min(1, y))),
    a0 = Math.atan(p.cut / p.h);
  const far = a < a0 ? p.h * Math.tan(a) : p.cut + (a - a0) * p.r,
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

/** over how many metres "up" goes from straight up to away from the middle */
export const LEANS = 7;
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
 * Which way is up at a point: `q` turns the upright world to it. It leans over
 * by the shortest way, so straight up needs no turn at all.
 * @returns {{ p: Planet, q: Quat, level: boolean }} */
export function frameAt(
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ z,
  p = nearest(x, y, z),
) {
  const [dx, dy, dz] = [x - p.x, y - p.y, z - p.z],
    side = Math.hypot(dx, dz);
  const t = dy > 0 ? ease(side, p.flat, p.flat + LEANS) : 1;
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
  if (dy > 0 && Math.hypot(dx, dz) < p.flat) return dy - p.h;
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
