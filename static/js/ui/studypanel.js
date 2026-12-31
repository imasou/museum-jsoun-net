// @ts-check
// The study panel (o): progress for each module and week, a button to study
// any of them, and resetting, saving and loading progress.
import { select } from "../core/config.js";
import { MODULES, ROOMS } from "../../data.js";
import { loci } from "../world/halls.js";
import { lockIn, unlock } from "../player/mouse.js";
import { state } from "../core/state.js";
import { card } from "./elements.js";
import { open, syncStudy } from "./card.js";
import {
  exportCards,
  firstOf,
  importCards,
  reset,
  saveScope,
  scope,
  stats,
  until,
} from "./study.js";

const panel = select("#study"),
  table = select("#study-table"),
  sum = select("#study-sum");

/** @param {number} m @param {number} [w] the notes of module m, or of its week w */
const notesOf = (m, w) =>
  loci.filter((l) => {
    const f = ROOMS[l.roomIndex];
    return f.module === m && (w === undefined || f.week === w);
  });

/** open the first note due of `notes`, in study mode @param {any[]} notes */
function start(notes) {
  scope.study = true;
  saveScope();
  syncStudy();
  panel.hidden = true;
  open(firstOf(notes), true);
}

/**
 * study a module (w undefined) or one week of it
 * @param {number} m
 * @param {number} [w]
 */
function studyThis(m, w) {
  const notes = notesOf(m, w);
  if (!notes.length) return;
  scope.mode = w === undefined ? "module" : "week";
  start(notes);
}

// ---- how to study ----------------------------------------------------------------------
for (const [id, name] of /** @type {const} */ ([
  ["#study-cover", "cover"],
  ["#study-shuffle", "shuffle"],
])) {
  const box = /** @type {HTMLInputElement} */ (select(id));
  box.checked = scope[name];
  box.onchange = () => {
    scope[name] = box.checked;
    saveScope();
    syncStudy();
  };
}

// ---- ticking the weeks to study -------------------------------------------------------
const pickedButton = /** @type {HTMLButtonElement} */ (select("#study-picked"));
const pickedNotes = () =>
  loci.filter((l) => scope.picked.includes(ROOMS[l.roomIndex].name));
/** the tick boxes on show, each with the floors it stands for @type {{ box: HTMLInputElement, floors: string[] }[]} */
let ticks = [];
function showTicks() {
  for (const { box, floors } of ticks) {
    const on = floors.filter((name) => scope.picked.includes(name)).length;
    box.checked = on > 0 && on === floors.length;
    box.indeterminate = on > 0 && on < floors.length;
  }
  const notes = pickedNotes();
  pickedButton.disabled = !notes.length;
  pickedButton.textContent = `study ticked weeks (${stats(notes).due} due)`;
}
/** @param {string} tag @param {string} what @param {string[]} floors */
function tickCell(tag, what, floors) {
  const el = document.createElement(tag),
    box = document.createElement("input");
  box.type = "checkbox";
  box.title = `tick ${what} to study it`;
  box.onchange = () => {
    const others = scope.picked.filter((name) => !floors.includes(name));
    scope.picked = box.checked ? [...others, ...floors] : others;
    saveScope();
    syncStudy();
    showTicks();
  };
  ticks.push({ box, floors });
  el.append(box);
  return el;
}
pickedButton.onclick = () => {
  const notes = pickedNotes();
  if (!notes.length) return;
  scope.mode = "picked";
  start(notes);
};

/** @param {string} tag @param {string} text */
const cell = (tag, text) => {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
};
/** @param {string} text @param {string} what shown on hover @param {() => void} act */
const button = (text, what, act) => {
  const b = cell("button", text);
  /** @type {HTMLButtonElement} */ (b).type = "button";
  b.title = what;
  b.onclick = act;
  return b;
};

function draw() {
  const all = stats(loci);
  sum.textContent =
    `${all.due} due now · ${all.new} new · ${all.learning} learning · ` +
    `${all.review} review · ${all.mature} mature` +
    (all.next < Infinity ? ` · next due in ${until(all.next)}` : "");
  ticks = [];
  const head = document.createElement("tr");
  const everything = ROOMS.map((r) => r.name);
  head.append(tickCell("th", "every week", everything));
  for (const h of ["", "new", "learn", "review", "mature", "due", ""])
    head.append(cell("th", h));
  const rows = [head];
  MODULES.forEach((mod, m) => {
    const row = (/** @type {string} */ name, /** @type {number} */ w = -1) => {
      const notes = notesOf(m, w < 0 ? undefined : w),
        s = stats(notes),
        tr = document.createElement("tr"),
        act = document.createElement("td");
      if (w < 0) tr.className = "module";
      const floors = ROOMS.filter(
        (r) => r.module === m && (w < 0 || r.week === w),
      ).map((r) => r.name);
      tr.append(tickCell("td", name, floors), cell("td", name));
      for (const n of [s.new, s.learning, s.review, s.mature, s.due])
        tr.append(cell("td", String(n)));
      act.append(
        button("study", `study what is due in ${name}`, () =>
          studyThis(m, w < 0 ? undefined : w),
        ),
        button("reset", `forget your progress on ${name}`, () => {
          if (confirm(`forget your progress on ${name}?`)) {
            reset(notes);
            draw();
          }
        }),
      );
      tr.append(act);
      rows.push(tr);
    };
    row(mod.name);
    mod.weeks.forEach((wk, w) => row(wk.name, w));
  });
  table.replaceChildren(...rows);
  showTicks();
}

export function showStudy() {
  unlock();
  draw();
  panel.hidden = false;
}
function hide() {
  panel.hidden = true;
  if (state.wantLock && !card.classList.contains("on")) lockIn();
}

select("#study-close").onclick = hide;
select("#open-study").onclick = showStudy;
select("#study-reset").onclick = () => {
  if (confirm("forget your progress on every note?")) {
    reset(loci);
    draw();
  }
};
select("#study-export").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([exportCards()], { type: "application/json" }),
  );
  a.download = "palace-progress.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000); // Safari cancels it otherwise
};
const file = /** @type {HTMLInputElement} */ (select("#study-file"));
select("#study-import").onclick = () => file.click();
file.onchange = async () => {
  const f = file.files?.[0];
  if (!f) return;
  try {
    sum.textContent = `loaded ${importCards(await f.text())} notes`;
    setTimeout(draw, 1500);
  } catch (e) {
    sum.textContent = "that file isn't palace progress";
  }
  file.value = "";
};
panel.addEventListener("keydown", (e) => {
  e.stopPropagation();
  if (e.key === "Escape") hide();
});
addEventListener("keyup", (e) => {
  const typing = /** @type {Element | null} */ (e.target)?.closest?.(
    "input, textarea, select",
  );
  if (!typing && e.key === "o" && panel.hidden) showStudy();
});
