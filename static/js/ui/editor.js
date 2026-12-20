// @ts-check
// In-world editing: press i facing an item to change it, or in a hall to add one.
import { select } from "../core/config.js";
import { send } from "../net/live.js";
import { unlock } from "../player/mouse.js";
import { roomOf } from "../player/physics.js";
import { target } from "./aim.js";
import { MODULES, ROOMS } from "../../data.js";
import { SHAPES } from "../../modules.js";

const form = select("#editor");
const field = /** @type {any} */ (
  /** @type {HTMLFormElement} */ (form).elements
);
/** @type {{ index: number } | null} */
let at = null;
field.shape.replaceChildren(...SHAPES.map((s) => new Option(s)));

function show() {
  const item = target();
  const room = item ? item.roomIndex : Math.max(0, roomOf());
  const choices = ROOMS.map((r, i) => new Option(r.name, String(i)));
  field.room.replaceChildren(...choices);
  field.room.value = String(room);
  const locus = item?.source ?? {};
  at = { index: item ? ROOMS[room].loci.indexOf(item.source) : -1 };
  for (const name of ["heading", "image", "recall"])
    field[name].value = locus[name === "heading" ? "title" : name] ?? "";
  field.shape.value = locus.shape ?? "book";
  field.color.value = typeof locus.color === "string" ? locus.color : "#ff2e88";
  field.key.value = localStorage.getItem("palace-key") ?? "";
  select("#edit-note").textContent = item ? "editing" : "new item";
  field.remove.hidden = !item;
  unlock();
  form.hidden = false;
  field.heading.focus();
}

/**
 * @param {any} locus
 */
function save(locus) {
  const key = field.key.value;
  localStorage.setItem("palace-key", key);
  const room = Number(field.room.value);
  if (!send({ type: "edit", key, room, index: at ? at.index : -1, locus }))
    select("#edit-note").textContent = "not connected";
}

form.addEventListener("keydown", (e) => {
  e.stopPropagation();
  if (e.key === "Escape") form.hidden = true;
});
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
field.remove.addEventListener("click", () => save(null));
field.cancel.addEventListener("click", () => (form.hidden = true));
select("#open-editor").addEventListener("click", show);
const rooms = select("#rooms");
const roomField = /** @type {any} */ (
  /** @type {HTMLFormElement} */ (rooms).elements
);
const chosen = () => Number(roomField.room.value);

// the week's own name, to start renaming from
const weekName = () => {
  const floor = ROOMS[chosen()];
  return MODULES[floor.module].weeks[floor.week].name;
};

function showRooms() {
  const list = ROOMS.map((room, i) => new Option(room.name, String(i)));
  roomField.room.replaceChildren(...list);
  roomField.room.value = String(Math.max(0, roomOf()));
  roomField.title.value = weekName();
  roomField.key.value = localStorage.getItem("palace-key") ?? "";
  select("#rooms-note").textContent = "";
  unlock();
  rooms.hidden = false;
}

/**
 * @param {import("../../../types/protocol").RoomOp} op
 */
function saveRoom(op) {
  const key = roomField.key.value;
  const name = roomField.title.value;
  localStorage.setItem("palace-key", key);
  if (!send({ type: "room", op, key, room: chosen(), name }))
    select("#rooms-note").textContent = "not connected";
}

rooms.addEventListener("keydown", (e) => {
  e.stopPropagation();
  if (e.key === "Escape") rooms.hidden = true;
});
rooms.addEventListener("submit", (e) => e.preventDefault());
roomField.room.addEventListener("change", () => {
  roomField.title.value = weekName();
});
for (const op of /** @type {const} */ ([
  "module",
  "week",
  "renamemodule",
  "renameweek",
]))
  roomField[op].addEventListener("click", () => saveRoom(op));
roomField.removeweek.addEventListener("click", () => {
  if (confirm("remove this week and everything on it?")) saveRoom("removeweek");
});
roomField.cancel.addEventListener("click", () => (rooms.hidden = true));
select("#open-rooms").addEventListener("click", showRooms);

addEventListener("keyup", (e) => {
  const typing = /** @type {Element | null} */ (e.target)?.closest?.(
    "input, textarea, select",
  );
  if (typing || !form.hidden || !rooms.hidden) return;
  if (e.key === "i") show();
  if (e.key === "r") showRooms();
});
