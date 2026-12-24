// @ts-check
// The travel panel (m): straight to any week of any module, or back to the willow.
import { MODULES } from "../../data.js";
import { IS_TOUCH, START, select } from "../core/config.js";
import { state } from "../core/state.js";
import { lockIn, unlock } from "../player/mouse.js";
import { floorIndex, readyRoom, rooms } from "../world/halls.js";
import { armMove, jump } from "./teleport.js";

const panel = select("#travel"),
  list = select("#travel-list");

const button = (
  /** @type {string} */ text,
  /** @type {string} */ title,
  /** @type {() => void} */ go,
) => {
  const b = Object.assign(document.createElement("button"), {
    ...{ type: "button", textContent: text, title },
  });
  b.onclick = () => {
    go();
    hide();
  };
  return b;
};
/** stand inside the door of a room @param {number} i */
export function visit(i) {
  readyRoom(i);
  jump(rooms[i].door);
}
function fill() {
  list.replaceChildren(
    button("the great willow", "back to the first planet", () => jump(START)),
    ...MODULES.map((module, b) => {
      const box = document.createElement("div"),
        name = document.createElement("b");
      name.textContent = module.name;
      name.style.color = `hsl(${module.hue * 360} 55% 38%)`;
      const weeks = document.createElement("p");
      weeks.append(
        ...module.weeks.map((week, w) =>
          button(String(w + 1), `week ${w + 1}: ${week.name}`, () =>
            visit(floorIndex(b, w)),
          ),
        ),
      );
      box.append(name, weeks);
      return box;
    }),
  );
}
function show() {
  fill();
  unlock();
  panel.hidden = false;
}
function hide() {
  panel.hidden = true;
  if (state.wantLock) lockIn();
}
select("#open-travel").onclick = show;
select("#open-move").onclick = () => {
  armMove();
  if (!IS_TOUCH) lockIn();
};
select("#travel-close").onclick = hide;
addEventListener("keydown", (e) => {
  const at = /** @type {Element | null} */ (e.target);
  if (e.key !== "m" || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (at?.closest?.("input, textarea, select")) return;
  if (panel.hidden) show();
  else hide();
});
