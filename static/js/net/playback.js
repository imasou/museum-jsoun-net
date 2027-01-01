// @ts-check
// The cat's poses, drawn a little late. They arrive 20 times a second, but their
// Worker pauses now and then for up to 0.6 s. Each carries the cat's age, so a
// clock that runs behind the newest one shows them at an even pace. That clock runs
// a little slower or faster than ours to stay as far behind as it should be.
const BEHIND = 0.5, // seconds
  HASTE = 0.12, // how much faster or slower the clock may run
  LOST = 3, // seconds out: start afresh
  KEEP = 2, // seconds of poses kept
  LEAP = 0.25, // metres between two poses: it was stood up, no cat is as fast
  RISE = 0.6; // seconds over which that is shown
export const PER_SEGMENT = 7; // x, y, z and a turn: x, y, z, w
const AGE = 8; // bytes in front, for the age

/** @typedef {{ age: number, pose: Float32Array }} Frame */
/** @typedef {{ frames: Frame[], clock: number | null, leap?: Frame }} Playback
 *   leap: the last pose before it was stood up */
/** @returns {Playback} */
export const newPlayback = () => ({ frames: [], clock: null });

/** @param {Playback} play @param {ArrayBuffer} data as it arrived */
export function addFrame(play, data) {
  const { frames } = play,
    age = new DataView(data).getFloat64(0, true),
    last = frames[frames.length - 1];
  if (last && (age < last.age - LOST || age > last.age + LOST))
    Object.assign(play, newPlayback()); // another life, or it was put back
  else if (last && age <= last.age) return;
  const pose = new Float32Array(data, AGE);
  const since = () => (play.leap ? (age - play.leap.age) / RISE : 1);
  if (last && since() >= 1 && leaps(last.pose, pose)) play.leap = last;
  const risen = since();
  if (play.leap && risen < 1)
    mix(play.leap.pose, pose, risen * risen * (3 - 2 * risen), pose);
  play.frames.push({ age, pose });
  while (play.frames[1]?.age < age - KEEP) play.frames.shift();
}

function leaps(/** @type {Float32Array} */ a, /** @type {Float32Array} */ b) {
  for (let i = 0; i < a.length; i += PER_SEGMENT)
    if (
      Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]) > LEAP
    )
      return true;
  return false;
}

/** run the clock on by dt seconds, and say where the cat is then, or null if
 * nobody knows @param {Playback} play @param {number} dt @param {Float32Array} out */
export function playOn(play, dt, out) {
  const { frames } = play,
    last = frames[frames.length - 1];
  if (!last) return null;
  const late = last.age - (play.clock ?? -Infinity);
  if (late > LOST) play.clock = last.age - BEHIND;
  else {
    const rate = 1 + Math.max(-HASTE, Math.min(HASTE, (late - BEHIND) * 0.5));
    play.clock = Math.min(last.age, last.age - late + dt * rate);
  }
  const at = play.clock ?? 0;
  let i = frames.length - 1;
  while (i > 0 && frames[i - 1].age > at) i--;
  const b = frames[i],
    a = frames[i - 1] ?? b;
  const k = a === b ? 1 : Math.max(0, (at - a.age) / (b.age - a.age));
  mix(a.pose, b.pose, Math.min(1, k), out);
  return out;
}

function mix(
  /** @type {Float32Array} */ a,
  /** @type {Float32Array} */ b,
  /** @type {number} */ k,
  /** @type {Float32Array} */ out,
) {
  for (let i = 0; i + PER_SEGMENT <= out.length; i += PER_SEGMENT) {
    for (let j = i; j < i + 3; j++) out[j] = a[j] + (b[j] - a[j]) * k;
    let same = 0;
    for (let j = i + 3; j < i + 7; j++) same += a[j] * b[j];
    const way = same < 0 ? -1 : 1;
    let long = 0;
    for (let j = i + 3; j < i + 7; j++) {
      out[j] = a[j] + (way * b[j] - a[j]) * k;
      long += out[j] ** 2;
    }
    for (let j = i + 3; j < i + 7; j++) out[j] /= Math.sqrt(long) || 1;
  }
}
