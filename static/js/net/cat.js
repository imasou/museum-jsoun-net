// @ts-check
// What this page knows of the cat: the parts of its body, where they are now, what
// it does and the food that lies about. It is drawn by world/cat.js.
import { PER_SEGMENT, addFrame, newPlayback, playOn } from "./playback.js";

/** @typedef {import("../../../types/protocol").CatNews} CatNews */
/** @typedef {import("../../../types/protocol").CatSegment} CatSegment */

const GONE = 5000; // ms without a pose: it is not there

export const cat = {
  /** @type {CatSegment[]} a new list for every cat that arrives */
  segments: [],
  /** @type {CatNews["doing"]} */
  doing: "awake",
  /** @type {{ x: number, z: number }[]} */
  food: [],
  /** the pose now, as playback.js has it, while there is a cat to see
   * @type {Float32Array | null} */
  pose: null,
};
let play = newPlayback(),
  out = new Float32Array(0),
  heardAt = -Infinity,
  shownAt = 0;
/** news waits until the pose it belongs to is shown
 * @type {{ age: number, change: Partial<typeof cat> }[]} */
let waiting = [];

/** @param {CatNews} news */
export function hearNews({ segments, doing, food }) {
  if (segments) {
    Object.assign(cat, { segments, doing, food, pose: null });
    play = newPlayback();
    out = new Float32Array(segments.length * PER_SEGMENT);
    waiting = [];
    return;
  }
  const age = play.frames.at(-1)?.age ?? 0;
  if (doing) waiting.push({ age, change: { doing } });
  if (!food) return;
  // what was put down shows at once, and what it ate goes when you see it eat
  const has = (/** @type {{ x: number, z: number }} */ o) =>
    cat.food.some(({ x, z }) => x === o.x && z === o.z);
  cat.food = [...cat.food, ...food.filter((o) => !has(o))];
  waiting.push({ age, change: { food } });
}

/** @param {ArrayBuffer} data */
export function hearPose(data) {
  if (!cat.segments.length) return;
  heardAt = performance.now();
  addFrame(play, data);
}

/** bring all of it up to this moment @param {number} now */
export function playCat(now) {
  const dt = Math.min(1, (now - shownAt) / 1000);
  shownAt = now;
  cat.pose = now - heardAt < GONE ? playOn(play, dt, out) : null;
  while (waiting.length && waiting[0].age <= (play.clock ?? Infinity))
    Object.assign(cat, waiting.shift()?.change);
}
