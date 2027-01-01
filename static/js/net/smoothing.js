// @ts-check
// Where to draw another player: a short buffer of their updates, drawn a
// little in the past and blended between the two around that moment.
//
// Updates arrive about 20 a second, but not evenly: the network bunches them
// and sometimes drops one. Easing toward the newest update (what this used to
// do) shows every bunch and gap as a stutter, and is always behind anyway.
// Drawing DELAY ms in the past means there is almost always an update on each
// side of the moment drawn, so the figure moves at an even pace along the
// exact path the player took.
//
// Each update carries the sender's own clock (`t`), so the spacing between
// updates is the real spacing, not the network's. Their clock is mapped onto
// ours with the smallest gap seen (the fastest a message has ever come), which
// is allowed to grow slowly in case their route gets slower.

const DELAY = 100; // ms behind: two updates at 20 a second
const KEEP = 1000; // ms of updates kept
const COAST = 120; // ms an update may be extrapolated when the next is late
const DRIFT = 0.5; // ms the mapping may grow per update

/**
 * @typedef {import("../core/planets.js").Quat} Quat
 * @typedef {{ t: number, x: number, y: number, z: number, q: Quat, pitch: number }} Pose
 *   q: how the body is turned, in the same axes as x, y and z
 * @typedef {{ poses: Pose[], gap: number | null }} Track
 */

/** @returns {Track} */
export const newTrack = () => ({ poses: [], gap: null });

/**
 * Adds an update. `sent` is the sender's clock in ms, if they sent one.
 * @param {Track} track
 * @param {Omit<Pose, "t">} pose
 * @param {number | undefined} sent
 */
export function record(track, pose, sent) {
  const now = performance.now();
  let t = now;
  if (Number.isFinite(sent)) {
    const seen = now - /** @type {number} */ (sent);
    track.gap = track.gap === null ? seen : Math.min(seen, track.gap + DRIFT);
    t = /** @type {number} */ (sent) + track.gap;
  }
  const poses = track.poses;
  if (poses.length && t <= poses[poses.length - 1].t) return; // out of order
  poses.push({ t, ...pose });
  while (poses.length > 2 && poses[1].t < now - KEEP) poses.shift();
}

/** the short way round from a to b, as a fraction k of the turn
 * @param {Quat} a @param {Quat} b @param {number} k @returns {Quat} */
function turn(a, b, k) {
  const way =
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1;
  const q = a.map((v, i) => v + (way * b[i] - v) * k),
    long = Math.hypot(...q);
  return /** @type {Quat} */ (q.map((v) => v / long));
}

/**
 * @param {Pose} a
 * @param {Pose} b
 * @param {number} k 0 at a, 1 at b; above 1 runs on past b
 * @returns {Omit<Pose, "t">}
 */
function blend(a, b, k) {
  const mix = (/** @type {number} */ p, /** @type {number} */ q) =>
    p + (q - p) * k;
  return {
    x: mix(a.x, b.x),
    y: mix(a.y, b.y),
    z: mix(a.z, b.z),
    q: turn(a.q, b.q, k),
    pitch: mix(a.pitch, b.pitch),
  };
}

/**
 * Where the player was at time `at` (ms, our clock), or null before any update.
 * @param {Track} track
 * @param {number} at
 */
export function poseAt(track, at) {
  const poses = track.poses;
  if (!poses.length) return null;
  const last = poses[poses.length - 1];
  if (poses.length === 1 || at <= poses[0].t) return poses[0];
  let i = poses.length - 1;
  while (i > 0 && poses[i - 1].t > at) i--;
  if (at <= last.t) {
    const a = poses[i - 1];
    const b = poses[i];
    return blend(a, b, (at - a.t) / Math.max(1, b.t - a.t));
  }
  // past the newest update: keep going the same way for a moment, then wait
  const a = poses[poses.length - 2];
  const ahead = Math.min(at - last.t, COAST);
  return blend(a, last, 1 + ahead / Math.max(1, last.t - a.t));
}

/** Where to draw the player now. @param {Track} track */
export const shownPose = (track) => poseAt(track, performance.now() - DELAY);
