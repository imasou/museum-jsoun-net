// @ts-check
// Behind the loading screen: everything that would otherwise be made while you
// walk, and stutter.
import { catchUp, left } from "./core/later.js";
import { select } from "./core/dom.js";
import { settled, simplifyAhead } from "./world/cull.js";

const SLICE = 100, // ms of work between two updates of the bar
  LOOK = 400, // ms between two looks for meshes to simplify
  PATIENCE = 20000; // ms to wait for the simpler meshes before going in without

// a message, unlike a timer, is not slowed down in a tab that is out of sight
const channel = new MessageChannel();
/** let the page be drawn and the worker be heard */
const breathe = () =>
  new Promise((resolve) => {
    channel.port1.onmessage = resolve;
    channel.port2.postMessage(0);
  });
const wait = () => new Promise((resolve) => setTimeout(resolve, 50));

export async function buildAll() {
  const bar = /** @type {HTMLProgressElement} */ (select("#loading-bar"));
  let ran = 0,
    looked = 0,
    idle = 0;
  while (performance.now() - (idle || performance.now()) < PATIENCE) {
    const building = left() > 0;
    if (building) {
      ran += catchUp(SLICE);
      if (performance.now() - looked > LOOK) {
        simplifyAhead();
        looked = performance.now();
      }
    } else if (settled()) break;
    else idle ||= performance.now();
    // jobs add jobs, so the share done can drop: the bar never goes back
    bar.value = Math.max(bar.value, ran / (ran + left() || 1));
    await (building ? breathe() : wait());
  }
  bar.value = 1;
}

export function loaded() {
  select("#start").hidden = true;
}
