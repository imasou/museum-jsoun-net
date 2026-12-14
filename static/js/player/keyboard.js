// Keyboard controls and unstuck.
import { state } from "../core/state.js";
import { lockIn, locked, unlock } from "./mouse.js";
import { card, settingsOpen } from "../ui/elements.js";
import { MAX_PITCH, START, select, settings } from "../core/config.js";
import { target } from "../ui/aim.js";
import { close, nav, open } from "../ui/card.js";
import { player, trail } from "./physics.js";
import { dropStick } from "./touch.js";

export const keys = {};
const keyOf = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
addEventListener("keydown", (e) => {
  const k = keyOf(e);
  keys[k] = true;
  if (
    state.wantLock &&
    !locked() &&
    k !== "c" &&
    !card.classList.contains("on") &&
    !settingsOpen()
  )
    lockIn();
  if (k === "Tab") {
    e.preventDefault();
    select("#keys").hidden = false;
  } else if (k === "e") {
    const t = target();
    if (t) open(t, false);
  } else if (k === "x") close();
  else if (k === "c") unlock();
  else if (k === "u") unstuck();
  else if (k === "n") nav(1);
  else if (k === "p") nav(-1);
  if (
    k.startsWith("Arrow") ||
    k === " " ||
    k === "Alt" ||
    k === "PageUp" ||
    k === "PageDown" ||
    k === "End"
  )
    e.preventDefault();
});
addEventListener("keyup", (e) => {
  const k = keyOf(e);
  delete keys[k];
  if (k === "Tab") select("#keys").hidden = true;
  if (k === "c" && state.wantLock) lockIn();
});
function unstuck() {
  // step back along where you walked; nothing left to go back to means the landing
  let i = trail.length - 1;
  while (
    i >= 0 &&
    Math.hypot(trail[i].x - player.x, trail[i].z - player.z) < 3 &&
    Math.abs(trail[i].y - player.y) < 2
  )
    i--;
  const to = i >= 0 ? trail[i] : START;
  trail.length = Math.max(0, i);
  Object.assign(player, { x: to.x, y: to.y, z: to.z, vx: 0, vy: 0, vz: 0 });
  state.tween = null;
  state.stepOff = 0;
}
select("#unstuck").onclick = unstuck;
addEventListener("blur", () => {
  for (const k in keys) delete keys[k];
  select("#keys").hidden = true;
  dropStick();
  state.drag = null;
});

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
