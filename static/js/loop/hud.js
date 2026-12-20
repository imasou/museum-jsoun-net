// @ts-check
// The hint line and the open button for whatever you are facing.
import { IS_TOUCH, select } from "../core/config.js";
import { locked } from "../player/mouse.js";
import { openBtn } from "../player/touch.js";
import { target } from "../ui/aim.js";
import { typeset } from "../ui/tex.js";

let shown = "";

/**
 * @param {{ title: any; }} item
 * @param {any} reading
 */
function hintFor(item, reading) {
  if (reading) return "";
  if (item) return IS_TOUCH ? item.title : `click · ${item.title}`;
  return locked() || IS_TOUCH ? "" : "click to focus";
}

/**
 * @param {any} reading
 */
export function updateHint(reading) {
  const item = target();
  const message = hintFor(item, reading);
  const openable = Boolean(item && !reading);
  if (openBtn.hidden === openable) openBtn.hidden = !openable;
  if (message !== shown) {
    shown = message;
    typeset(select("#hint"), message);
  }
}
