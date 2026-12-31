// @ts-check
// The edit page: the whole palace as an outline, or as text, saved in one go.
import { VERSION } from "../../data.js";
import { select } from "../core/config.js";
import { SHAPES, fixColours, hueFor } from "../../modules.js";
import { fromText, textProblem, toText } from "../net/format.js";
import { fillShapes, stepShape } from "../ui/shapes.js";
import { typeset } from "../ui/tex.js";
import "../ui/theme.js";
import {
  canUndo,
  draft,
  moveTo,
  remember,
  undo,
  weekAt,
  whereIs,
} from "./draft.js";
import { showShape, startPreview } from "./preview.js";
import { drawTree, onChange, reveal } from "./tree.js";

const form = /** @type {HTMLFormElement} */ (select("#write"));
const field = /** @type {any} */ (form.elements);
const note = select("#note"),
  panel = select("#item"),
  text = select("#as-text");

function drawPreview() {
  const l = draft.item;
  if (!l) return;
  showShape(l.shape, String(l.color));
  typeset(select("#item-card"), l.recall);
}

function drawItem() {
  const l = draft.item;
  panel.hidden = !l || !text.hidden;
  field.shape.setCustomValidity("");
  if (!l) return;
  field.heading.value = l.title;
  field.shape.value = l.shape;
  field.color.value = l.color;
  field.image.value = l.image;
  field.recall.value = l.recall;
  const { w, k } = whereIs();
  field.earlier.disabled = k === 0;
  field.later.disabled = k === weekAt(w).loci.length - 1;
  drawPreview();
}

function draw() {
  field.undo.disabled = !canUndo();
  fillShapes(
    select("#shapes"),
    draft.modules.flatMap((m) =>
      m.weeks.flatMap((w) => w.loci.map((l) => l.shape)),
    ),
  );
  reveal();
  drawTree();
  drawItem();
}
onChange(draw);

// ---- the chosen item ------------------------------------------------------------------
/** @type {[string, "title" | "color" | "image" | "recall"][]} */
const FIELDS = [
  ["heading", "title"],
  ["color", "color"],
  ["image", "image"],
  ["recall", "recall"],
];
/** @param {string} label @param {(l: import("./draft.js").Locus) => void} act */
function change(label, act) {
  if (!draft.item) return;
  remember(label);
  act(draft.item);
  field.undo.disabled = false;
  drawTree();
  drawPreview();
}
for (const [name, key] of FIELDS)
  field[name].addEventListener("input", () => {
    const { w, k } = whereIs();
    change(`${key} ${w} ${k}`, (l) => (l[key] = field[name].value));
  });
function setShape() {
  const shape = field.shape.value,
    known = SHAPES.includes(shape);
  field.shape.setCustomValidity(known ? "" : "pick a shape from the list");
  if (known) change("", (l) => (l.shape = shape));
}
field.shape.addEventListener("input", setShape);
for (const [name, by] of /** @type {const} */ ([
  ["before", -1],
  ["after", 1],
]))
  field[name].addEventListener("click", () => {
    field.shape.value = stepShape(draft.item?.shape ?? "book", by);
    setShape();
  });
/** @param {number} by */
const shift = (by) => () => {
  const { w, k } = whereIs();
  remember();
  moveTo(weekAt(w).loci, k, weekAt(w).loci, by < 0 ? k - 1 : k + 2);
  draw();
};
field.earlier.addEventListener("click", shift(-1));
field.later.addEventListener("click", shift(1));
field.remove.addEventListener("click", () => {
  const { w, k } = whereIs();
  remember();
  const { loci } = weekAt(w);
  loci.splice(k, 1);
  draft.item = loci[Math.min(k, loci.length - 1)] ?? null;
  draw();
});

// ---- undo, text and saving ------------------------------------------------------------
field.undo.addEventListener("click", () => {
  undo();
  draw();
});

/** take the text back into the outline; false if it has a mistake */
function readText() {
  if (text.hidden || field.palace.value === toText(draft.modules)) return true;
  try {
    const old = draft.modules;
    const modules = fromText(field.palace.value).map((m, i) => {
      const same = old.find((o) => o.name === m.name);
      return {
        ...m,
        was: same?.was,
        hue: same?.hue ?? hueFor(i),
        weeks: m.weeks.map((w) => ({
          name: w.name,
          was: same?.weeks.find((o) => o.name === w.name)?.was,
          loci: w.loci.map((l) => ({
            title: l.title,
            shape: SHAPES.includes(l.shape) ? l.shape : "book",
            color: /^#[0-9a-f]{6}$/i.test(l.color) ? l.color : undefined,
            image: l.image,
            recall: l.recall,
          })),
        })),
      };
    });
    remember();
    draft.modules = fixColours(modules);
    draft.item = null;
    return true;
  } catch (error) {
    note.textContent = /** @type {Error} */ (error).message;
    return false;
  }
}
field.mode.addEventListener("click", () => {
  if (!readText()) return;
  const why = text.hidden ? textProblem(draft.modules) : "";
  note.textContent = why;
  if (why) return;
  text.hidden = !text.hidden;
  select("#tree").hidden = !text.hidden;
  field.undo.hidden = !text.hidden;
  field.mode.textContent = text.hidden ? "edit as text" : "back to the outline";
  if (!text.hidden) field.palace.value = toText(draft.modules);
  draw();
});
field.palace.addEventListener("input", () => (draft.dirty = true));

/** the palace this draft started from; each save starts a new one */
let version = VERSION;
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!readText()) return;
  localStorage.setItem("palace-key", field.key.value);
  note.textContent = "saving…";
  try {
    const reply = await fetch("/api/palace", {
      method: "PUT",
      body: JSON.stringify({
        key: field.key.value,
        version,
        modules: draft.modules,
      }),
    });
    note.textContent = await reply.text();
    if (!reply.ok) return;
    version = reply.headers.get("Palace-Version") ?? "";
    draft.dirty = false;
    for (const m of draft.modules) {
      m.was = m.name; // what the server now knows them by
      for (const w of m.weeks) w.was = w.name;
    }
  } catch (error) {
    note.textContent = /** @type {Error} */ (error).message;
  }
});
addEventListener("beforeunload", (e) => {
  if (draft.dirty) e.preventDefault();
});

field.key.value = localStorage.getItem("palace-key") ?? "";
draft.item = draft.modules[0]?.weeks[0]?.loci[0] ?? null;
startPreview(/** @type {HTMLCanvasElement} */ (panel.querySelector("canvas")));
draw();
