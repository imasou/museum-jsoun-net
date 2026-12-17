// In-world editing: press i facing an item to change it, or in a hall to add one.
import { select } from "../core/config.js";
import { send } from "../net/live.js";
import { unlock } from "../player/mouse.js";
import { roomOf } from "../player/physics.js";
import { target } from "./aim.js";
import { ROOMS } from "../../data.js";

const form = select("#editor");
const field = form.elements;
let at = null;

function show() {
  const item = target();
  const room = item ? item.roomIndex : Math.max(0, roomOf());
  const choices = ROOMS.map((r, i) => new Option(r.name, i));
  field.room.replaceChildren(...choices);
  field.room.value = room;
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

function save(locus) {
  const key = field.key.value;
  localStorage.setItem("palace-key", key);
  const room = Number(field.room.value);
  if (!send({ type: "edit", key, room, ...at, locus }))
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
const chosen = () => Number(rooms.elements.room.value);

function showRooms() {
  const list = ROOMS.map((room, i) => new Option(room.name, i));
  rooms.elements.room.replaceChildren(...list);
  rooms.elements.room.value = Math.max(0, roomOf());
  rooms.elements.title.value = ROOMS[chosen()].name;
  rooms.elements.key.value = localStorage.getItem("palace-key") ?? "";
  select("#rooms-note").textContent = "";
  unlock();
  rooms.hidden = false;
}

function saveRoom(op) {
  const key = rooms.elements.key.value;
  const name = rooms.elements.title.value;
  localStorage.setItem("palace-key", key);
  if (!send({ type: "room", op, key, room: chosen(), name }))
    select("#rooms-note").textContent = "not connected";
}

rooms.addEventListener("keydown", (e) => {
  e.stopPropagation();
  if (e.key === "Escape") rooms.hidden = true;
});
rooms.addEventListener("submit", (e) => e.preventDefault());
rooms.elements.room.addEventListener("change", () => {
  rooms.elements.title.value = ROOMS[chosen()].name;
});
rooms.elements.add.addEventListener("click", () => saveRoom("add"));
rooms.elements.rename.addEventListener("click", () => saveRoom("rename"));
rooms.elements.remove.addEventListener("click", () => {
  if (confirm("remove this room and everything in it?")) saveRoom("remove");
});
rooms.elements.cancel.addEventListener("click", () => (rooms.hidden = true));
select("#open-rooms").addEventListener("click", showRooms);

addEventListener("keyup", (e) => {
  const typing = e.target.closest?.("input, textarea, select");
  if (typing || !form.hidden || !rooms.hidden) return;
  if (e.key === "i") show();
  if (e.key === "r") showRooms();
});
