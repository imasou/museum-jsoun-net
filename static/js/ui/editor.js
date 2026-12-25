// @ts-check
// In-world editing: press i facing an item to change it, or in a hall to add
// one. The object floats beside the form and changes as you type.
import { select } from "../core/config.js";
import { send } from "../net/live.js";
import { unlock } from "../player/mouse.js";
import { roomOf } from "../player/physics.js";
import { loci } from "../world/halls.js";
import { target } from "./aim.js";
import { letGo, pickUp } from "./carry.js";
import { card } from "./elements.js";
import { dropGhost, showGhost } from "./ghost.js";
import { showRooms } from "./rooms.js";
import { fillShapes, stepShape } from "./shapes.js";
import { typeset } from "./tex.js";
import { ROOMS, VERSION } from "../../data.js";
import { PALETTE, SHAPES } from "../../modules.js";

const form = /** @type {HTMLFormElement} */ (select("#editor"));
const field = /** @type {any} */ (form.elements);
/** the item being changed, or null for a new one @type {any} */
let item = null;

function preview() {
  const known = SHAPES.includes(field.shape.value);
  field.shape.setCustomValidity(known ? "" : "pick a shape from the list");
  if (known) showGhost(field.shape.value, field.color.value, 0.7);
  typeset(select("#edit-preview"), field.recall.value);
}

function show() {
  letGo();
  card.classList.remove("on");
  item = target();
  const room = item ? item.roomIndex : Math.max(0, roomOf());
  const choices = ROOMS.map((r, i) => new Option(r.name, String(i)));
  field.room.replaceChildren(...choices);
  field.room.value = String(room);
  field.room.disabled = Boolean(item); // it moves by being carried
  const free = fillShapes(
    select("#shapes"),
    loci.map((l) => l.shape),
  );
  field.heading.value = item?.title ?? "";
  field.image.value = item?.image ?? "";
  field.recall.value = item?.recall ?? "";
  field.shape.value = item?.shape ?? free[0] ?? "book";
  field.color.value = item?.color ?? PALETTE[loci.length % PALETTE.length];
  field.key.value = localStorage.getItem("palace-key") ?? "";
  select("#edit-note").textContent = item ? "editing" : "new item";
  field.remove.hidden = field.move.hidden = !item;
  unlock();
  form.hidden = false;
  preview();
  field.heading.focus();
}

function hide() {
  form.hidden = true;
  dropGhost();
}
// Esc and other files hide the form directly
new MutationObserver(() => form.hidden && dropGhost()).observe(form, {
  attributeFilter: ["hidden"],
});

/**
 * @param {any} locus
 */
function save(locus) {
  const key = field.key.value;
  localStorage.setItem("palace-key", key);
  const room = Number(field.room.value),
    index = item ? item.k - 1 : -1;
  if (!send({ type: "edit", key, version: VERSION, room, index, locus }))
    select("#edit-note").textContent = "not connected";
}

form.addEventListener("keydown", (e) => {
  e.stopPropagation();
  if (e.key === "Escape") hide();
});
form.addEventListener("input", preview);
form.addEventListener("submit", (e) => {
  e.preventDefault();
  const { heading, shape, color, image, recall } = field;
  save({
    title: heading.value,
    shape: shape.value,
    color: color.value,
    image: image.value,
    recall: recall.value,
  });
});
for (const [name, step] of /** @type {const} */ ([
  ["before", -1],
  ["after", 1],
]))
  field[name].addEventListener("click", () => {
    field.shape.value = stepShape(field.shape.value, step);
    preview();
  });
field.remove.addEventListener("click", () => {
  if (confirm(`remove “${item.title}”?`)) save(null);
});
field.move.addEventListener("click", () => {
  localStorage.setItem("palace-key", field.key.value);
  form.hidden = true;
  // after the form's own observer has cleared the preview
  setTimeout(() => pickUp(item));
});
field.cancel.addEventListener("click", hide);
addEventListener("palace:place", (e) => {
  const key = localStorage.getItem("palace-key") ?? "";
  const { detail } = /** @type {CustomEvent} */ (e);
  send({ type: "place", key, version: VERSION, ...detail });
});
select("#open-editor").addEventListener("click", show);

addEventListener("keyup", (e) => {
  const typing = /** @type {Element | null} */ (e.target)?.closest?.(
    "input, textarea, select",
  );
  if (typing) return;
  if (e.key === "i" && form.hidden) show();
  if (e.key === "r" && select("#rooms").hidden) showRooms();
});
