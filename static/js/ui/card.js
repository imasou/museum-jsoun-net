// @ts-check
// The item card and travel between items.
import { inspect, player, put } from "../player/physics.js";
import { EYE_HEIGHT, select } from "../core/config.js";
import { card, fade, panel } from "./elements.js";
import { ROOMS } from "../../data.js";
import { insideCastle } from "../player/route.js";
import { hallOf } from "../world/halls.js";
import { state } from "../core/state.js";
import { lockIn, unlock } from "../player/mouse.js";
import { typeset } from "./tex.js";
import { grade, inRoute, preview, saveScope, scope, toStudy } from "./study.js";
import { coverAll, covering, drop, lift } from "../world/sheets.js";

// ---- maths: $…$ inline and $$…$$ on its own line, drawn by KaTeX ----------------------
// ---- card, travel --------------------------------------------------------------------
/** come in at the gate of the castle an item is in: from there you walk to it
 * (loop/approach.js) @param {number} b */
function enter(b) {
  fade.classList.add("on");
  setTimeout(() => {
    put(hallOf(b).gate);
    Object.assign(state, { tween: null, flight: null, sitting: null });
    fade.classList.remove("on");
  }, 230);
}
/**
 * @param {{ room: any; k: any; of: any; title: any; image: any; recall: any; roomIndex: number; }} l
 * @param {boolean} travel
 */
export function open(l, travel) {
  const was = card.classList.contains("on");
  state.current = l;
  select("#c-meta").textContent = `${l.room} · ${l.k}/${l.of}`;
  if (covering()) drop(l);
  select("#c-image").textContent = l.image ?? "";
  typeset(select("#c-recall"), l.recall);
  showAnswer(!scope.study);
  showDue();
  card.classList.add("on");
  // the card itself slides in; from one note to the next only its text changes
  if (was) select("#c-body").animate({ opacity: [0, 1] }, 200);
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
  const { module } = ROOMS[l.roomIndex];
  if (travel && !insideCastle(module)) enter(module);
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
/** show the answer, or only what you have to go by: the title, or under a sheet
 * not even that @param {boolean} on */
function showAnswer(on) {
  card.classList.toggle("answer", on);
  state.recalling = !on;
  typeset(
    select("#c-title"),
    on || !covering() ? state.current.title : "what is under this sheet?",
  );
}
function showDue() {
  const n = toStudy(state.current).length;
  select("#c-due").textContent = scope.study ? `${n} due` : "";
  card.classList.toggle("study", scope.study);
  if (!state.current) return;
  const times = preview(state.current);
  card.querySelectorAll("[data-grade] small").forEach((el, i) => {
    el.textContent = times[i];
  });
}
export function reveal() {
  if (!state.recalling || !card.classList.contains("on")) return;
  if (covering()) lift(state.current);
  showAnswer(true);
}
/** @param {number} g 0 again, 1 hard, 2 good, 3 easy */
export function rate(g) {
  const l = state.current;
  if (!scope.study || !l || !card.classList.contains("answer")) return;
  grade(l, g);
  if (g === 0 && covering()) drop(l);
  const next = toStudy(l)[0];
  if (next) open(next, true);
  else {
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
  coverAll(scope.study && scope.cover);
  if (state.current) showAnswer(!state.recalling);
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
  coverAll(scope.study && scope.cover);
  const next = scope.study && toStudy(state.current)[0];
  if (next && card.classList.contains("on")) open(next, true);
  else if (state.current) open(state.current, false);
};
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
