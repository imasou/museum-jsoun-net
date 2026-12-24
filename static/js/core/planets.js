// @ts-check
// The planets: where they are, how their ground lies and which way is up. Plain
// numbers only, because the server (server/worker.js) needs the same answers.
//
// Every planet is a ball. A castle stands on a level terrace that rises a little
// out of it, with a bank all round, and every terrace looks the same way (+y). So a
// castle is an ordinary building with upright walls, and "up" only starts to lean
// where the ground curves away round it.

/** @typedef {[number, number, number]} Vec */
/** @typedef {[number, number, number, number]} Quat */
/**
 * x, y, z: the middle. r: radius. cut: how far the level top reaches, h: how far
 * the top is above the middle. flat: up to here "up" is exactly +y. bank: how wide
 * the bank is from the edge of the top down to the ball. hills: how high they are,
 * calm: how far from the top they begin.
 * @typedef {{ i: number, x: number, y: number, z: number, r: number, cut: number, h: number,
 *   flat: number, bank: number, hills: number, calm: number }} Planet */

const MOST = 8; // modules (MAX_MODULES in modules.js)
/** @returns {Planet} */
function planet(
  /** @type {number} */ i,
  /** @type {Vec} */ [x, top, z],
  /** @type {{ r: number, cut: number, flat: number, bank: number, hills: number, calm: number, h?: number }} */ o,
) {
  const h = o.h ?? Math.sqrt(o.r * o.r - o.cut * o.cut);
  return { ...o, i, x, y: top - h, z, h };
}
// which way each module's planet lies from the first one: degrees from north
const TURNS = [-30, 30, 78, -78, 126, -126, 174, -174],
  TOPS = [6, 24, 44, 18, 30, 52, 12, 80],
  AWAY = 232;
/** the planet you start on, then one for each module */
export const PLANETS = [
  planet(0, [0, 0, 0], {
    ...{ r: 84, cut: 16, flat: 10, bank: 2, hills: 1.7, calm: 52 },
  }),
  ...Array.from({ length: MOST }, (_, b) => {
    const a = (TURNS[b] * Math.PI) / 180,
      far = AWAY * (b === 7 ? 1.7 : 1);
    return planet(b + 1, [far * Math.sin(a), TOPS[b], -far * Math.cos(a)], {
      ...{ r: 80, h: 71, cut: 51, flat: 50, bank: 20, hills: 1.5, calm: 70 },
    });
  }),
];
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
  const edge = Math.hypot(p.h, p.cut);
  const top = y > 0.2 ? p.h / y : 1e6;
  if (top < edge) return top;
  // how far down from the edge of the top, along the ground
  const down = (Math.acos(y) - Math.atan(p.cut / p.h)) * p.r,
    k = p.r / 15;
  const wild = ease(down, p.calm - p.cut, p.calm - p.cut + 16);
  const rough = wild
    ? noise(x * k + 40, y * k + 40, z * k + 40) -
      0.5 +
      0.3 * (noise(x * k * 3 + 9, y * k * 3 + 9, z * k * 3 + 9) - 0.5)
    : 0;
  return (
    p.r +
    (edge - p.r) * (1 - ease(down, 0, p.bank)) +
    2 * p.hills * rough * wild
  );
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

/** the planet whose ground is nearest */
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
  const t = dy > 0 ? ease(side, p.flat, p.flat + 10) : 1;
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
