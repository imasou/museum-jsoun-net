// @ts-check
// The hint line and the open button for whatever you are facing.
import { IS_TOUCH, select } from "../core/config.js";
import { locked } from "../player/mouse.js";
import { state } from "../core/state.js";
import { padNear } from "../world/launch.js";
import { openBtn } from "../player/touch.js";
import { roomOf } from "../player/physics.js";
import { target } from "../ui/aim.js";
import { catHint } from "../ui/cat.js";
import { carryHint, carrying } from "../ui/carry.js";
import { typeset } from "../ui/tex.js";
import { isCovered } from "../world/sheets.js";

let shown = "";

/**
 * @param {{ title: any; }} item
 * @param {any} reading
 */
function hintFor(item, reading) {
  if (reading) return "";
  if (carrying()) {
    const what = carryHint(item);
    return IS_TOUCH || !what ? what : `click · ${what}`;
  }
  if (item && isCovered(item))
    return IS_TOUCH ? "tap to recall it" : "click to recall it";
  if (item) return IS_TOUCH ? item.title : `click to read · ${item.title}`;
  if (document.body.classList.contains("sit"))
    return IS_TOUCH ? "tap to sit down" : "click to sit down";
  if (state.sitting) return "walk to get up";
  const pad = padNear();
  if (pad) return `step on it · ${pad.name}`;
  return locked() || IS_TOUCH ? catHint() : "click to look around";
}

/**
 * @param {any} reading
 */
export function updateHint(reading) {
  const item = target();
  const message = hintFor(item, reading);
  const held = carrying();
  const openable = Boolean((item || (held && roomOf() >= 0)) && !reading);
  const label = held ? "put here" : "open";
  if (openBtn.textContent !== label) openBtn.textContent = label;
  if (openBtn.hidden === openable) openBtn.hidden = !openable;
  if (message !== shown) {
    shown = message;
    typeset(select("#hint"), message);
  }
}
