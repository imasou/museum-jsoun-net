// @ts-check
// Touch controls for phones.
import * as THREE from "three";
import { IS_TOUCH, select } from "../core/config.js";
import { canvas } from "./mouse.js";
import { state } from "../core/state.js";
import { keys, look } from "./keyboard.js";
import { pick, target, toSource } from "../ui/aim.js";
import { camera } from "../core/renderer.js";
import { carrying, use } from "../ui/carry.js";
import { fromSpace, turnBack } from "../core/planets.js";
import { stance } from "./physics.js";
import { tapGo } from "../ui/teleport.js";
import { setZoom } from "../core/state.js";
import { pressHit, releaseHit } from "./combat.js";
import { openChat } from "../ui/commands.js";
import { toggleTablist } from "../ui/tablist.js";

// touch: drag to look, tap an object
const ray = new THREE.Raycaster();
// the left side of the screen is a walking stick that appears under your thumb, anywhere else looks around; both at once work
/** @type {{ id: number | null, x: number, y: number, dx: number, dy: number }} */
export const stick = { id: null, x: 0, y: 0, dx: 0, dy: 0 },
  stickEl = select("#stick"),
  knob = /** @type {HTMLElement} */ (stickEl.firstElementChild),
  REACH = 50;

export function dropStick() {
  stick.id = null;
  stick.dx = stick.dy = 0;
  stickEl.hidden = true;
}
canvas.addEventListener("pointerdown", (e) => {
  if (e.pointerType !== "touch") return;
  canvas.setPointerCapture(e.pointerId);
  if (stick.id === null && e.clientX < innerWidth * 0.4) {
    Object.assign(stick, { id: e.pointerId, x: e.clientX, y: e.clientY });
    Object.assign(stickEl.style, {
      left: `${e.clientX}px`,
      top: `${e.clientY}px`,
    });
    knob.style.transform = "";
    stickEl.hidden = false;
  } else if (!state.drag)
    state.drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      lx: e.clientX,
      ly: e.clientY,
    };
});
canvas.addEventListener("pointermove", (e) => {
  if (e.pointerId === stick.id) {
    let x = (e.clientX - stick.x) / REACH,
      y = (e.clientY - stick.y) / REACH;
    const l = Math.max(1, Math.hypot(x, y));
    x /= l;
    y /= l;
    knob.style.transform = `translate(${x * REACH}px, ${y * REACH}px)`;
    const dead = Math.hypot(x, y) < 0.15;
    stick.dx = dead ? 0 : x;
    stick.dy = dead ? 0 : y;
  } else if (state.drag && e.pointerId === state.drag.id) {
    look(e.clientX - state.drag.lx, e.clientY - state.drag.ly);
    state.drag.lx = e.clientX;
    state.drag.ly = e.clientY;
  }
});
canvas.addEventListener("pointercancel", (e) => {
  if (e.pointerId === stick.id) dropStick();
  else if (state.drag && e.pointerId === state.drag.id) state.drag = null;
});
canvas.addEventListener("pointerup", (e) => {
  if (e.pointerId === stick.id) {
    dropStick();
    return;
  }
  if (!state.drag || e.pointerId !== state.drag.id) return;
  const moved =
    Math.hypot(e.clientX - state.drag.x, e.clientY - state.drag.y) > 6;
  state.drag = null;
  if (moved) return;
  ray.setFromCamera(
    toSource(
      (e.clientX / innerWidth) * 2 - 1,
      -(e.clientY / innerHeight) * 2 + 1,
    ),
    camera,
  );
  // the items are where your planet has them
  const { origin, direction } = ray.ray;
  const [from, way] = [origin.toArray(), direction.toArray()];
  origin.fromArray(fromSpace(stance.p, ...from));
  direction.fromArray(turnBack(stance.p.q, way));
  const item = pick(ray);
  if (item || carrying()) use(item, true);
  else tapGo(from, way);
});

export const jumpBtn = select("#jump"),
  openBtn = select("#open");

// a button that does something while a finger is on it
/**
 * @param {string} id
 * @param {() => unknown} down
 * @param {() => unknown} up
 */
function holdButton(id, down, up) {
  const button = select(id);
  button.addEventListener("pointerdown", (e) => {
    if (e.isTrusted) button.setPointerCapture(e.pointerId);
    button.classList.add("held");
    down();
  });
  for (const n of ["pointerup", "pointercancel"])
    button.addEventListener(n, () => {
      button.classList.remove("held");
      up();
    });
}
holdButton(
  "#jump",
  () => (keys[" "] = true),
  () => delete keys[" "],
);
holdButton("#hit", pressHit, releaseHit); // hold to keep hitting, as with right click
holdButton(
  "#zoom",
  () => setZoom(true),
  () => setZoom(false),
);
select("#open-chat").onclick = () => openChat();
select("#open-players").onclick = toggleTablist;
openBtn.onclick = () => use(target(), false);
// landscape: where the browser allows it, the first tap goes full screen and locks the turn; elsewhere the page asks you to rotate
if (IS_TOUCH) {
  document.body.classList.add("touch");
  // everything but the thumb controls is in one menu, top left
  const menu = select("#menu"),
    menuButton = select("#open-menu");
  menu.append(
    select("#open-welcome"),
    select("#open-travel"),
    select("#open-move"),
    select("#open-study"),
    select("#open-editor"),
    select("#open-rooms"),
    select("#open-settings"),
    select("#unstuck"),
    select("header > a"),
  );
  const showMenu = (/** @type {boolean} */ on) => {
    menu.hidden = !on;
    menuButton.setAttribute("aria-expanded", String(on));
  };
  menuButton.onclick = () => showMenu(menu.hidden);
  menu.addEventListener("click", () => showMenu(false)); // each choice closes it
  canvas.addEventListener("pointerdown", () => showMenu(false));
  select("#open-welcome").textContent = "guide";
  select("#open-editor").textContent = "edit"; // no keys to name on a phone
  select("#open-rooms").textContent = "rooms";
  select("#open-study").textContent = "study";
  select("#open-travel").textContent = "travel";
  select("#open-move").textContent = "move";
  addEventListener("click", async () => {
    try {
      if (!document.fullscreenElement)
        await document.documentElement.requestFullscreen();
      await /** @type {any} */ (screen.orientation).lock("landscape");
    } catch (e) {} // iPhones allow neither
  });
}
