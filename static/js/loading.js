// @ts-check
// Behind the loading screen: everything that would otherwise be made while you
// walk, and stutter.
import { catchUp, left } from "./core/later.js";
import { select } from "./core/dom.js";
import { settled } from "./world/cull.js";

const SLICE = 40, // ms of work between two updates of the bar
  PATIENCE = 20000; // ms to wait for the simpler meshes before going in without

/** let the page be drawn; the timer is for a tab that is out of sight */
const breathe = () =>
  new Promise((resolve) => {
    requestAnimationFrame(() => setTimeout(resolve));
    setTimeout(resolve, 100);
  });

export async function buildAll() {
  const bar = /** @type {HTMLProgressElement} */ (select("#loading-bar"));
  let ran = 0,
    idle = 0;
  while (performance.now() - (idle || performance.now()) < PATIENCE) {
    if (left()) ran += catchUp(SLICE);
    else if (settled()) break;
    else idle ||= performance.now();
    // jobs add jobs, so the share done can drop: the bar never goes back
    bar.value = Math.max(bar.value, ran / (ran + left() || 1));
    await breathe();
  }
  bar.value = 1;
}

export function loaded() {
  select("#start").hidden = true;
}
