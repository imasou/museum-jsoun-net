// @ts-check
// Picking an item up (g) and putting it down somewhere else in the palace. The
// input files import this, so it leaves the sending to editor.js (an event):
// importing the connection here would make a cycle that breaks loading.
import { roomOf } from "../player/physics.js";
import { ROOMS } from "../../data.js";
import { open } from "./card.js";
import { dropGhost, showGhost } from "./ghost.js";

/** the item in your hands @type {any} */
let held = null;
export const carrying = () => held !== null;

export function letGo() {
  if (!held) return;
  held = null;
  dropGhost();
}

/** @param {any} item */
export function pickUp(item) {
  held = item;
  showGhost(item.shape, item.color);
}

/**
 * On another item they swap; on none, it goes last on this floor.
 * @param {any} item
 */
function putDown(item) {
  const toRoom = item ? item.roomIndex : roomOf();
  if (toRoom < 0) return;
  const from = held;
  letGo();
  if (item === from) return;
  const detail = {
    room: from.roomIndex,
    index: from.k - 1,
    toRoom,
    toIndex: item ? item.k - 1 : -1,
  };
  dispatchEvent(new CustomEvent("palace:place", { detail }));
}

/**
 * What a click or tap on an item (or on nothing) does.
 * @param {any} item
 * @param {boolean} travel
 */
export function use(item, travel) {
  if (held) putDown(item);
  else if (item) open(item, travel);
}

/** what use() would do, for the hint line @param {any} item */
export function carryHint(item) {
  if (item === held) return "put it back";
  if (item) return `swap with ${item.title}`;
  const room = ROOMS[roomOf()];
  return room ? `put it last on ${room.name}` : "";
}
