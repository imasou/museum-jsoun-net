// @ts-check
// What a hit looks like: the hit figure flashes deep red for everyone, and a
// small sword shows under your crosshair each time you swing.
import { getMyId } from "../net/live.js";
import { flashPeer } from "../net/peers.js";
import { select } from "../core/config.js";

// restarting a CSS animation: remove the class, force a layout, add it again
export function swing() {
  const mark = select("#hitmark");
  mark.classList.remove("on");
  void mark.offsetWidth;
  mark.classList.add("on");
}

// while the button is held the sword stays put instead of animating
/**
 * @param {boolean} on
 */
export function holdSword(on) {
  const mark = select("#hitmark");
  if (on) mark.classList.remove("on");
  mark.classList.toggle("held", on);
}

addEventListener("palace:hurt", (e) => {
  if (e.detail !== getMyId()) flashPeer(e.detail);
});
