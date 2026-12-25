// @ts-check
// Keyboard controls and unstuck.
import { state, setZoom } from "../core/state.js";
import { lockIn, locked, unlock } from "./mouse.js";
import { card, settingsOpen } from "../ui/elements.js";
import { MAX_PITCH, START, select, settings } from "../core/config.js";
import { close, nav, rate, reveal } from "../ui/card.js";
import { player, put, trail } from "./physics.js";
import { target } from "../ui/aim.js";
import { carrying, letGo, pickUp } from "../ui/carry.js";
import { armMove } from "../ui/teleport.js";
import { dropStick } from "./touch.js";

/** @type {Record<string, boolean>} */
export const keys = {};
const keyOf = (/** @type {KeyboardEvent} */ e) =>
  e.key.length === 1 ? e.key.toLowerCase() : e.key;
addEventListener("keydown", (e) => {
  const k = keyOf(e);
  keys[k] = true;
  if (
    state.wantLock &&
    !locked() &&
    e.code !== "AltLeft" &&
    !card.classList.contains("on") &&
    !settingsOpen()
  )
    lockIn();
  if (k === "F3") {
    e.preventDefault(); // F3 shows and hides the controls
    const keysPanel = select("#keys");
    keysPanel.hidden = !keysPanel.hidden;
  } else if (k === "x") {
    close();
    letGo();
  } else if (k === "g") grab();
  else if (e.code === "AltLeft")
    unlock(); // left Alt frees the cursor
  else if (k === "v" && !e.repeat) armMove();
  else if (k === "u") unstuck();
  else if (k === "n") nav(1);
  else if (k === "p") nav(-1);
  else if (k === "Enter" && card.classList.contains("on")) reveal();
  else if (
    "1234".includes(k) &&
    k.length === 1 &&
    card.classList.contains("on")
  )
    rate(Number(k) - 1);
  else if (k === "c") setZoom(true);
  if (
    k.startsWith("Arrow") ||
    k === " " ||
    k === "Alt" ||
    k === "F3" ||
    k === "PageUp" ||
    k === "PageDown" ||
    k === "End"
  )
    e.preventDefault();
});
addEventListener("keyup", (e) => {
  const k = keyOf(e);
  delete keys[k];
  if (e.code === "AltLeft" && state.wantLock) lockIn();
  if (k === "c") setZoom(false);
});
/** pick up the item you face, or put it back */
function grab() {
  const item = target();
  if (carrying()) letGo();
  else if (item && !card.classList.contains("on")) pickUp(item);
}
function unstuck() {
  // step back along where you walked; nothing left to go back to means the landing
  let i = trail.length - 1;
  while (
    i >= 0 &&
    Math.hypot(
      trail[i].x - player.x,
      trail[i].y - player.y,
      trail[i].z - player.z,
    ) < 3
  )
    i--;
  const to = i >= 0 ? trail[i] : START;
  trail.length = Math.max(0, i);
  const { yaw, pitch } = player;
  put({ yaw, pitch, x: to.x, y: to.y, z: to.z });
  Object.assign(state, { tween: null, flight: null, sitting: null });
  state.stepOff = 0;
}
select("#unstuck").onclick = unstuck;
addEventListener("blur", () => {
  for (const k in keys) delete keys[k];
  select("#keys").hidden = true;
  dropStick();
  state.drag = null;
});

/**
 * @param {number} dx
 * @param {number} dy
 */
export function look(dx, dy) {
  if (card.classList.contains("on") && performance.now() > state.grace) close(); // looking away puts it down
  const s = (0.0022 * settings.sens * (settings.fov / 90)) / state.zoom;
  player.yaw -= dx * s;
  player.pitch = Math.max(
    -MAX_PITCH,
    Math.min(MAX_PITCH, player.pitch - dy * s),
  );
  state.tween = null;
}
