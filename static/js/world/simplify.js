// @ts-check
// A worker that makes simpler versions of a mesh for far away. Corners that share
// a small cube of space, and face about the same way, become one of them, and
// triangles that shrink to nothing go. Only the list of triangles changes: the
// corners themselves are the ones of the full mesh.

/** @typedef {{ id: number, position: Float32Array, normal: Float32Array, index: Uint32Array, cells: number[] }} Job */

/** which way a corner faces, as one of six sides */
function sideOf(/** @type {Float32Array} */ n, /** @type {number} */ k) {
  const [x, y, z] = [n[k], n[k + 1], n[k + 2]],
    [a, b, c] = [Math.abs(x), Math.abs(y), Math.abs(z)];
  if (a >= b && a >= c) return x > 0 ? 0 : 1;
  if (b >= c) return y > 0 ? 2 : 3;
  return z > 0 ? 4 : 5;
}
/** the triangles that are left with cubes this wide @returns {Uint32Array} */
function simpler(
  /** @type {Job} */ { position: p, normal, index },
  /** @type {number} */ cell,
) {
  const n = p.length / 3,
    first = new Map(), // the first corner in each cube that faces this way
    cube = new Float64Array(n),
    stand = new Uint32Array(n);
  let [x0, y0, z0] = [Infinity, Infinity, Infinity];
  for (let k = 0; k < p.length; k += 3) {
    x0 = Math.min(x0, p[k]);
    y0 = Math.min(y0, p[k + 1]);
    z0 = Math.min(z0, p[k + 2]);
  }
  for (let i = 0, k = 0; i < n; i++, k += 3) {
    const at =
      Math.floor((p[k] - x0) / cell) +
      4096 *
        (Math.floor((p[k + 1] - y0) / cell) +
          4096 * Math.floor((p[k + 2] - z0) / cell));
    const key = at * 6 + sideOf(normal, k);
    cube[i] = at;
    const known = first.get(key);
    if (known === undefined) first.set(key, i);
    stand[i] = known ?? i;
  }
  const out = [],
    seen = new Set();
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i], index[i + 1], index[i + 2]];
    if (cube[a] === cube[b] || cube[b] === cube[c] || cube[a] === cube[c])
      continue;
    const [u, v, w] = [stand[a], stand[b], stand[c]];
    const [lo, hi] = [Math.min(u, v, w), Math.max(u, v, w)];
    // the same one twice; past so many corners the number would not be exact
    const key = (lo * n + hi) * n + (u + v + w - lo - hi);
    if (n < 200000 && seen.has(key)) continue;
    seen.add(key);
    out.push(u, v, w);
  }
  return Uint32Array.from(out);
}
globalThis.onmessage = (/** @type {MessageEvent} */ { data }) => {
  const job = /** @type {Job} */ (data);
  const lists = job.cells.map((cell) => simpler(job, cell));
  globalThis.postMessage(
    { id: job.id, lists },
    { transfer: lists.map((list) => list.buffer) },
  );
};
