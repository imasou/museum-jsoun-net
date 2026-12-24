// @ts-check
// Mouse look and pointer lock.
import { select } from "../core/config.js";
import { state } from "../core/state.js";
import { settingsOpen } from "../ui/elements.js";
import { target } from "../ui/aim.js";
import { carrying, use } from "../ui/carry.js";
import { goToMark } from "../ui/teleport.js";
import { look } from "./keyboard.js";

// mouse: click to focus (pointer lock), then move to look
export const canvas = select("#c");
export const locked = () => document.pointerLockElement === canvas;
export const unlock = () => {
  if (locked()) {
    state.scripted = true;
    document.exitPointerLock();
  }
}; // we let go on purpose: take it back later
export const lockIn = () => {
  if (!locked()) {
    const r = canvas.requestPointerLock();
    if (r && r.catch) r.catch(() => {});
  }
};
canvas.addEventListener("click", (e) => {
  const click = /** @type {PointerEvent} */ (e);
  if (click.pointerType === "touch") return;
  if (click.button !== 0) return; // only the left button picks things up or locks
  if (!locked()) {
    if (settingsOpen()) return;
    canvas.requestPointerLock();
    return;
  }
  const item = target();
  // a click on nothing in particular goes where you look
  if (item || carrying()) use(item, false);
  else goToMark();
});
document.addEventListener("mousemove", (e) => {
  if (locked()) look(e.movementX, e.movementY);
});
document.addEventListener("pointerlockchange", () => {
  document.body.classList.toggle("locked", locked());
  if (locked()) state.wantLock = true;
  else if (!state.scripted) state.wantLock = false; // esc means leave it alone
  state.scripted = false;
});
