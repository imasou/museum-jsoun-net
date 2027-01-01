// @ts-check
// The decks of the study panel and of the flashcards page: progress for each
// module and week, and resetting, saving and loading it.
import { select } from "../core/dom.js";
import { loci } from "../core/loci.js";
import { MODULES, ROOMS } from "../../data.js";
import {
  exportCards,
  importCards,
  reset,
  saveScope,
  scope,
  stats,
  until,
} from "./study.js";

/** @typedef {{ study: (notes: any[]) => void, changed: () => void }} Uses
 * `study` starts on the notes, `changed` says what or how to study has changed
 * @type {Uses} */
let on = { study: () => {}, changed: () => {} };
const table = select("#study-table"),
  sum = select("#study-sum");

/** @param {number} m @param {number} [w] the notes of module m, or of its week w */
const notesOf = (m, w) =>
  loci.filter((l) => {
    const f = ROOMS[l.roomIndex];
    return f.module === m && (w === undefined || f.week === w);
  });

/**
 * study a module (w undefined) or one week of it
 * @param {number} m
 * @param {number} [w]
 */
function studyThis(m, w) {
  const notes = notesOf(m, w);
  if (!notes.length) return;
  scope.mode = w === undefined ? "module" : "week";
  on.study(notes);
}

const shuffle = /** @type {HTMLInputElement} */ (select("#study-shuffle"));
shuffle.checked = scope.shuffle;
shuffle.onchange = () => {
  scope.shuffle = shuffle.checked;
  saveScope();
  on.changed();
};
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
    on.changed();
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
  on.study(notes);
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
/** wire the buttons of `#study` to a page
 * @param {Uses} uses
 * @returns {() => void} draws the table with the numbers as they are now */
export function decks(uses) {
  on = uses;
  return draw;
}
