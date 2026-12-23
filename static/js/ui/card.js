// @ts-check
// The item card and travel between items.
import { inspect, player, roomOf, wrap } from "../player/physics.js";
import { EYE_HEIGHT, REDUCED_MOTION, select } from "../core/config.js";
import { card, fade, panel } from "./elements.js";
import { state } from "../core/state.js";
import { lockIn, unlock } from "../player/mouse.js";
import { typeset } from "./tex.js";
import { MODULES } from "../../data.js";
import { dueNow, grade, inRoute, preview, saveScope, scope } from "./study.js";

// ---- maths: $…$ inline and $$…$$ on its own line, drawn by KaTeX ----------------------
// ---- card, travel --------------------------------------------------------------------
/**
 * @param {any} l
 */
function go(l) {
  if (l.roomIndex !== roomOf() || REDUCED_MOTION) {
    fade.classList.add("on");
    setTimeout(() => {
      Object.assign(player, {
        x: l.sx,
        z: l.sz,
        y: l.lvl,
        yaw: l.yaw,
        pitch: 0,
        vx: 0,
        vz: 0,
        vy: 0,
      });
      state.tween = null;
      fade.classList.remove("on");
    }, 230);
    return;
  }
  state.tween = {
    t: 0,
    x: player.x,
    z: player.z,
    yaw: player.yaw,
    pitch: player.pitch,
    dy: wrap(l.yaw - player.yaw),
    tp: 0,
    b: l,
  };
}
/**
 * @param {{ room: any; k: any; of: any; title: any; image: any; recall: any; roomIndex: number; }} l
 * @param {boolean} travel
 */
export function open(l, travel) {
  const was = card.classList.contains("on");
  state.current = l;
  select("#c-meta").textContent = `${l.room} · ${l.k}/${l.of}`;
  typeset(select("#c-title"), l.title);
  select("#c-image").textContent = l.image ?? "";
  typeset(select("#c-recall"), l.recall);
  card.classList.toggle("answer", !scope.study);
  showDue();
  card.classList.add("on");
  state.grace = performance.now() + 500;
  unlock(); // free the cursor so the card's buttons can be clicked
  if (!was)
    Object.assign(inspect, {
      x: player.x,
      y: player.y + EYE_HEIGHT + state.stepOff,
      z: player.z,
      yaw: player.yaw,
      pitch: player.pitch,
    });
  if (travel && l.roomIndex !== roomOf()) go(l);
}
export function close() {
  card.classList.remove("on");
  if (state.wantLock) lockIn();
}
/**
 * @param {number} d
 */
export function nav(d) {
  const route = inRoute(state.current);
  if (!route.length) return;
  const at = route.indexOf(state.current);
  open(
    route[
      at < 0
        ? d > 0
          ? 0
          : route.length - 1
        : (at + d + route.length) % route.length
    ],
    true,
  );
}

// ---- studying: hide the answer, recall, reveal, grade ---------------------------------
function showDue() {
  const n = dueNow(state.current).length;
  select("#c-due").textContent = scope.study ? `${n} due` : "";
  card.classList.toggle("study", scope.study);
  if (!state.current) return;
  const times = preview(state.current);
  card.querySelectorAll("[data-grade] small").forEach((el, i) => {
    el.textContent = times[i];
  });
}
export function reveal() {
  if (scope.study && card.classList.contains("on"))
    card.classList.add("answer");
}
/** @param {number} g 0 again, 1 hard, 2 good, 3 easy */
export function rate(g) {
  const l = state.current;
  if (!scope.study || !l || !card.classList.contains("answer")) return;
  grade(l, g);
  const next = dueNow(l)[0];
  if (next) open(next, true);
  else {
    card.classList.add("answer");
    showDue();
    select("#c-due").textContent = "nothing due here: well done";
  }
}
select("#reveal").onclick = reveal;
card.querySelectorAll("[data-grade]").forEach((b) => {
  /** @type {HTMLElement} */ (b).onclick = () =>
    rate(Number(/** @type {HTMLElement} */ (b).dataset.grade));
});
const scopeSelect = /** @type {HTMLSelectElement} */ (select("#c-scope")),
  studyBox = /** @type {HTMLInputElement} */ (select("#c-study"));
/** match the card's controls to the scope, after the study panel changes it */
export function syncStudy() {
  scopeSelect.value = scope.mode;
  studyBox.checked = scope.study;
  showDue();
}
syncStudy();
scopeSelect.onchange = () => {
  scope.mode = /** @type {any} */ (scopeSelect.value);
  saveScope();
  showDue();
};
studyBox.onchange = () => {
  scope.study = studyBox.checked;
  saveScope();
  const next = scope.study && dueNow(state.current)[0];
  if (next && card.classList.contains("on")) open(next, true);
  else if (state.current) open(state.current, false);
};
// picked modules: a switch for each in the settings panel
const pick = document.createElement("fieldset");
pick.innerHTML = "<legend>modules for “picked modules”</legend>";
MODULES.forEach((m) => {
  const row = document.createElement("label"),
    box = document.createElement("input");
  box.type = "checkbox";
  box.checked = scope.picked.includes(m.name);
  box.onchange = () => {
    scope.picked = box.checked
      ? [...scope.picked, m.name]
      : scope.picked.filter((n) => n !== m.name);
    saveScope();
    showDue();
  };
  row.title = `include ${m.name} in “picked modules”`;
  row.append(m.name, box);
  pick.append(row);
});
select("#opts").after(pick);
select("#next").onclick = () => nav(1);
select("#prev").onclick = () => nav(-1);
select("#close").onclick = close;
select("#open-settings").onclick = () => {
  unlock();
  panel.hidden = false;
};
select("#close-settings").onclick = () => {
  panel.hidden = true;
  if (state.wantLock) lockIn();
};
