// @ts-check
// Work that can wait until the first frame is up: what fills the rooms and the
// far woods. A little is done in each frame, so the page never stalls.

/** @type {(() => void)[]} */
const waiting = [];
export const later = (/** @type {() => void} */ job) => waiting.push(job);
/** do waiting jobs for about `ms` milliseconds; says whether it did any */
export function catchUp(/** @type {number} */ ms) {
  if (!waiting.length) return false;
  const end = performance.now() + ms;
  do waiting.shift()?.();
  while (waiting.length && performance.now() < end);
  return true;
}
