// @ts-check
// The modules and weeks panel (r): add, rename or remove the one you are in.
import { select } from "../core/config.js";
import { send } from "../net/live.js";
import { unlock } from "../player/mouse.js";
import { roomOf } from "../player/physics.js";
import { MODULES, ROOMS, VERSION } from "../../data.js";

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

export function showRooms() {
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
  const room = chosen();
  if (!send({ type: "room", op, key, version: VERSION, room, name }))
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
