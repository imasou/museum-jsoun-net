// @ts-check
// The rules every saved palace follows, whichever editor it came from.
import {
  MAX_ITEMS,
  MAX_MODULES,
  MAX_WEEKS,
  asModules,
  floorsOf,
  hueFor,
} from "../static/modules.js";

/** @typedef {import("../static/modules.js").Module} Module */
/** @typedef {import("../static/modules.js").Locus} Locus */

const SHAPES = ["book", "open", "page", "stack"];

export const text = (
  /** @type {any} */ value,
  /** @type {number | undefined} */ max,
) => String(value ?? "").slice(0, max);

/**
 * @param {any} l
 * @returns {Locus}
 */
function cleanLocus(l) {
  /** @type {Locus} */
  const locus = {
    title: text(l?.title, 60) || "untitled",
    shape: SHAPES.includes(l?.shape) ? l.shape : "book",
    image: text(l?.image, 600),
    recall: text(l?.recall, 600),
  };
  const colour = l?.color;
  if (Number.isInteger(colour) || /^#[0-9a-f]{6}$/i.test(colour))
    locus.color = colour;
  return locus;
}

const hasItems = (/** @type {Module[]} */ modules) =>
  floorsOf(modules).some((floor) => floor.loci.length > 0);

// one item on one floor: index -1 adds, locus null removes
/**
 * @param {Module[]} modules
 * @param {{ room: number, index: number, locus: any }} edit
 */
function editItem(modules, { room, index, locus }) {
  const list = floorsOf(modules)[room]?.loci; // the week's own array
  if (!list) return false;
  if (index === -1 && locus && list.length < MAX_ITEMS)
    list.push(cleanLocus(locus));
  else if (!list[index]) return false;
  else if (locus) list[index] = cleanLocus(locus);
  else list.splice(index, 1);
  return true;
}

// Adds, renames or removes a module or a week. `room` is the floor the change
// is made from: its module, or its week.
/**
 * @param {Module[]} modules
 * @param {{ op: string, room: number, name?: string }} edit
 */
function editRoom(modules, { op, room, name }) {
  const title = text(name, 40).trim();
  const floor = floorsOf(modules)[room];
  const module = floor && modules[floor.module];
  if (op === "module" && title && modules.length < MAX_MODULES) {
    const weeks = [{ name: "week 1", loci: [] }];
    modules.push({ name: title, hue: hueFor(modules.length), weeks });
  } else if (!module) return false;
  else if (op === "week" && module.weeks.length < MAX_WEEKS)
    module.weeks.push({
      name: title || `week ${module.weeks.length + 1}`,
      loci: [],
    });
  else if (op === "renamemodule" && title) module.name = title;
  else if (op === "renameweek" && title) module.weeks[floor.week].name = title;
  else if (op === "removeweek" && module.weeks.length > 1)
    module.weeks.splice(floor.week, 1);
  else if (op === "removeweek" && modules.length > 1)
    modules.splice(floor.module, 1); // its last week: the building goes
  else return false;
  return true;
}

// apply a change to a copy; null if it breaks a rule
/**
 * @param {Module[]} current
 * @param {Record<string, any>} message a validated "edit" or "room" message
 */
export function change(current, message) {
  const modules = structuredClone(current);
  const done =
    message.type === "room"
      ? editRoom(modules, /** @type {any} */ (message))
      : editItem(modules, /** @type {any} */ (message));
  return done && hasItems(modules) ? modules : null;
}

/**
 * one week from the text editor; it keeps the blocks of the week it replaces
 * @param {any} week
 * @param {number} w
 * @param {Module | undefined} old
 */
function cleanWeek(week, w, old) {
  const name = text(week?.name, 40) || `week ${w + 1}`;
  const before = old?.weeks.find((x) => x.name === name);
  const loci = Array.isArray(week?.loci) ? week.loci : [];
  /** @type {import("../static/modules.js").Week} */
  const clean = { name, loci: loci.slice(0, MAX_ITEMS).map(cleanLocus) };
  if (before?.blocks) clean.blocks = before.blocks;
  return clean;
}

// a whole palace from the text editor; modules keep their colour by name
/**
 * @param {Module[]} current
 * @param {unknown} wanted modules, or the old list of rooms
 */
export function replace(current, wanted) {
  const asked = asModules(wanted);
  if (!asked || asked.length > MAX_MODULES) return null;
  if (asked.some((m) => !m.weeks.length || m.weeks.length > MAX_WEEKS))
    return null;
  const modules = asked.map((m, i) => {
    const name = text(m?.name, 40) || "module";
    const old = current.find((x) => x.name === name);
    const weeks = m.weeks.map((week, w) => cleanWeek(week, w, old));
    return { name, hue: old?.hue ?? hueFor(i), weeks };
  });
  return hasItems(modules) ? modules : null;
}
