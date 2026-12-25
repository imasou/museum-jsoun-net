// @ts-check
// The rules every saved palace follows, whichever editor it came from.
import {
  MAX_ITEMS,
  MAX_MODULES,
  MAX_WEEKS,
  SHAPES,
  asModules,
  fixColours,
  floorsOf,
  hueFor,
} from "../static/modules.js";

/** @typedef {import("../static/modules.js").Module} Module */
/** @typedef {import("../static/modules.js").Locus} Locus */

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

/**
 * A short name for one state of the palace (FNV-1a over its text, twice). An
 * edit says which state it was made from, so one made from an older state is
 * refused instead of undoing or missing what came after.
 * @param {Module[]} modules
 */
export function versionOf(modules) {
  const source = JSON.stringify(modules);
  let a = 0x811c9dc5,
    b = 0x1000193;
  for (let i = 0; i < source.length; i++) {
    a = Math.imul(a ^ source.charCodeAt(i), 0x01000193);
    b = Math.imul(b ^ source.charCodeAt(i), 0x5bd1e995);
  }
  return `${(a >>> 0).toString(16)}-${(b >>> 0).toString(16)}`;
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

// Puts an item down somewhere else. On another item the two swap, so the rest
// of the route stays where it was; with none (toIndex -1) it goes last.
/**
 * @param {Module[]} modules
 * @param {{ room: number, index: number, toRoom: number, toIndex: number }} move
 */
function placeItem(modules, { room, index, toRoom, toIndex }) {
  const floors = floorsOf(modules),
    from = floors[room]?.loci,
    to = floors[toRoom]?.loci;
  if (!from?.[index] || !to) return false;
  if (toIndex === -1) {
    if (from !== to && to.length >= MAX_ITEMS) return false;
    to.push(...from.splice(index, 1));
  } else if (!to[toIndex]) return false;
  else [from[index], to[toIndex]] = [to[toIndex], from[index]];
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
 * @param {Record<string, any>} message an "edit", "place" or "room" message
 */
export function change(current, message) {
  const modules = fixColours(structuredClone(current));
  const apply = { room: editRoom, place: placeItem, edit: editItem }[
    /** @type {"room" | "place" | "edit"} */ (message.type)
  ];
  const done = apply(modules, /** @type {any} */ (message));
  return done && hasItems(modules) ? modules : null;
}

/**
 * one week from the edit page; it keeps the blocks of the week it replaces
 * (`was`: its name before, if it was renamed)
 * @param {any} week
 * @param {number} w
 * @param {Module | undefined} old
 */
function cleanWeek(week, w, old) {
  const name = text(week?.name, 40) || `week ${w + 1}`;
  const before = old?.weeks.find((x) => x.name === (week?.was ?? name));
  const loci = Array.isArray(week?.loci) ? week.loci : [];
  /** @type {import("../static/modules.js").Week} */
  const clean = { name, loci: loci.slice(0, MAX_ITEMS).map(cleanLocus) };
  if (before?.blocks) clean.blocks = before.blocks;
  return clean;
}

// a whole palace from the edit page; a module sent without a hue keeps its own by name
/**
 * @param {Module[]} current
 * @param {unknown} wanted modules, or the old list of rooms
 */
export function replace(current, wanted) {
  /** @type {any[] | null} */
  const asked = asModules(wanted);
  if (!asked || asked.length > MAX_MODULES) return null;
  if (asked.some((m) => !m.weeks.length || m.weeks.length > MAX_WEEKS))
    return null;
  const modules = asked.map((m, i) => {
    const name = text(m?.name, 40) || "module";
    const old = current.find((x) => x.name === (m?.was ?? name));
    const weeks = m.weeks.map(
      (/** @type {any} */ week, /** @type {number} */ w) =>
        cleanWeek(week, w, old),
    );
    const hue = Number.isFinite(m?.hue) ? m.hue : (old?.hue ?? hueFor(i));
    return { name, hue, weeks };
  });
  return hasItems(modules) ? modules : null;
}
