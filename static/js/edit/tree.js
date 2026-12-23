// @ts-check
// The outline: modules, their weeks, and the items on them, which can be
// dragged into any order and onto any week.
import { select } from "../core/config.js";
import { MAX_ITEMS, MAX_MODULES, MAX_WEEKS, hueFor } from "../../modules.js";
import { typeset } from "../ui/tex.js";
import { draft, moveTo, remember, whereIs } from "./draft.js";

/** @typedef {import("./draft.js").Module} Module */
/** @typedef {import("./draft.js").Week} Week */
/** @typedef {import("./draft.js").Locus} Locus */

const tree = select("#tree");
/** @type {Locus | null} */
let dragged = null;
let changed = () => {};
/** @param {() => void} act called after every change made here */
export const onChange = (act) => (changed = act);

/** @param {string} text @param {string} what shown on hover @param {() => void} act */
function button(text, what, act, disabled = false) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = text;
  b.title = what;
  b.disabled = disabled;
  b.onclick = (e) => {
    e.preventDefault(); // not the summary it sits in
    act();
    changed();
  };
  return b;
}

/** move up, move down and remove, for a module or a week */
function tools(
  /** @type {any[]} */ list,
  /** @type {any} */ thing,
  /** @type {string} */ what,
) {
  const at = list.indexOf(thing),
    span = document.createElement("span");
  span.className = "tools";
  const move = (/** @type {number} */ before) => () => {
    remember();
    moveTo(list, at, list, before);
  };
  span.append(
    button("↑", `move this ${what} up`, move(at - 1), at === 0),
    button("↓", `move this ${what} down`, move(at + 2), at === list.length - 1),
    button(
      `remove ${what}`,
      `remove this ${what} and everything in it`,
      () => {
        remember();
        list.splice(at, 1);
        if (whereIs().w < 0) draft.item = null;
      },
      list.length === 1,
    ),
  );
  return span;
}

/** a name you can type over @param {Module | Week} thing @param {string} what */
function nameField(thing, what) {
  const input = document.createElement("input");
  input.name = "name";
  input.maxLength = 40;
  input.value = thing.name;
  input.title = `the ${what}’s name`;
  input.onclick = (e) => e.preventDefault(); // typing must not fold it
  input.onkeyup = (e) => e.key === " " && e.preventDefault();
  input.oninput = () => {
    remember(`name ${thing.was ?? ""}`);
    thing.name = input.value;
  };
  return input;
}

/** @param {Module | Week} thing @param {string} kind @param {(Node | string)[]} heading */
function fold(thing, kind, ...heading) {
  const details = document.createElement("details"),
    summary = document.createElement("summary");
  details.className = kind;
  details.open = thing.open === true;
  details.ontoggle = () => (thing.open = details.open);
  summary.title = `show or hide this ${kind}`;
  summary.append(...heading);
  details.append(summary);
  return details;
}

/** let an item be dropped on `el`, before item number `before()` of the week */
function dropZone(
  /** @type {HTMLElement} */ el,
  /** @type {Week} */ week,
  /** @type {() => number} */ before,
) {
  const over = (/** @type {boolean} */ on) => el.classList.toggle("over", on);
  el.ondragover = (e) => {
    if (!dragged) return;
    const full = week.loci.length >= MAX_ITEMS && !week.loci.includes(dragged);
    if (full) return;
    e.preventDefault();
    e.stopPropagation();
    over(true);
  };
  el.ondragleave = () => over(false);
  el.ondrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    over(false);
    if (!dragged) return;
    remember();
    // remember() copies the past, so `dragged` is still in the draft
    const from = draft.modules
      .flatMap((m) => m.weeks)
      .find((w) => dragged && w.loci.includes(dragged));
    if (from)
      moveTo(from.loci, from.loci.indexOf(dragged), week.loci, before());
    draft.item = dragged;
    dragged = null;
    changed();
  };
}

/** @param {Locus} l @param {Week} week */
function chip(l, week) {
  const b = button(
    "",
    `edit this note (${l.shape}), or drag it elsewhere`,
    () => (draft.item = l),
  );
  typeset(b, l.title || "untitled");
  b.draggable = true;
  b.classList.toggle("on", l === draft.item);
  b.style.setProperty("--dot", String(l.color));
  b.ondragstart = () => (dragged = l);
  b.ondragend = () => (dragged = null);
  dropZone(b, week, () => week.loci.indexOf(l));
  return b;
}

/** @param {Week} week @param {Module} module */
function drawWeek(week, module) {
  const items = document.createElement("div");
  items.className = "items";
  items.append(...week.loci.map((l) => chip(l, week)));
  dropZone(items, week, () => week.loci.length);
  const add = button(
    "+ item",
    "add a note to this week",
    () => {
      remember();
      const color = "#ff2e88";
      draft.item = { title: "", shape: "book", image: "", recall: "", color };
      week.loci.push(draft.item);
    },
    week.loci.length >= MAX_ITEMS,
  );
  const count = document.createElement("small");
  count.textContent = ` ${week.loci.length}/${MAX_ITEMS} `;
  const details = fold(
    week,
    "week",
    nameField(week, "week"),
    count,
    tools(module.weeks, week, "week"),
  );
  details.append(items, add);
  return details;
}

/** @param {Module} module */
function drawModule(module) {
  const hue = document.createElement("input");
  Object.assign(hue, { type: "range", min: 0, max: 0.99, step: 0.01 });
  hue.value = String(module.hue);
  hue.title = "module colour, for the signs on its building";
  const tint = () =>
    (hue.style.accentColor = `hsl(${module.hue * 360} 70% 55%)`);
  tint();
  hue.onclick = (e) => e.preventDefault();
  hue.oninput = () => {
    remember(`hue ${module.was ?? ""}`);
    module.hue = Number(hue.value);
    tint();
  };
  const details = fold(
    module,
    "module",
    nameField(module, "module"),
    hue,
    tools(draft.modules, module, "module"),
  );
  const add = button(
    "+ week",
    "add a week to this module",
    () => {
      remember();
      const name = `week ${module.weeks.length + 1}`,
        week = { name, loci: [], open: true };
      module.weeks.push(week);
    },
    module.weeks.length >= MAX_WEEKS,
  );
  details.append(...module.weeks.map((w) => drawWeek(w, module)), add);
  return details;
}

/** open the module and week the chosen item is in, so it can be seen */
export function reveal() {
  for (const m of draft.modules)
    for (const w of m.weeks)
      if (draft.item && w.loci.includes(draft.item)) {
        m.open = w.open = true;
      }
}

export function drawTree() {
  const add = button(
    "+ module",
    "add a module",
    () => {
      remember();
      const n = draft.modules.length;
      const module = {
        name: `module ${n + 1}`,
        hue: hueFor(n),
        open: true,
        weeks: [{ name: "week 1", loci: [], open: true }],
      };
      draft.modules.push(module);
    },
    draft.modules.length >= MAX_MODULES,
  );
  tree.replaceChildren(...draft.modules.map(drawModule), add);
}
