// @ts-check
// Work that can wait until the first frame is up: what fills the rooms and the
// far woods. A little is done in each frame, so the page never stalls.

/** @type {(() => void)[]} */
const waiting = [];
export const later = (/** @type {() => void} */ job) => waiting.push(job);
export const left = () => waiting.length;
/** do waiting jobs for about `ms` milliseconds; says how many it did */
export function catchUp(/** @type {number} */ ms) {
  if (!waiting.length) return 0;
  const end = performance.now() + ms;
  let n = 0;
  do {
    waiting.shift()?.();
    n++;
  } while (waiting.length && performance.now() < end);
  return n;
}
