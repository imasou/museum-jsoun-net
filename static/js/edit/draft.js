// @ts-check
// The palace being edited, before it is saved, with undo.
import { MODULES } from "../../data.js";
import { fixColours } from "../../modules.js";

/**
 * `was`: the name it was loaded with, so the server can match it after a rename;
 * `open`: unfolded in the outline
 * @typedef {import("../../modules.js").Locus} Locus
 * @typedef {import("../../modules.js").Week & { was?: string, open?: boolean }} Week
 * @typedef {{ name: string, hue: number, weeks: Week[], was?: string, open?: boolean }} Module
 */

/** @type {{ modules: Module[], item: Locus | null, dirty: boolean }} */
export const draft = {
  modules: fixColours(structuredClone(MODULES)).map((m) => ({
    ...m,
    was: m.name,
    weeks: m.weeks.map((w) => ({ ...w, was: w.name })),
  })),
  item: null,
  dirty: false,
};

/** @type {{ modules: Module[], w: number, k: number }[]} */
const past = [];
let last = "";

const weeks = () => draft.modules.flatMap((m) => m.weeks);
/** which week the chosen item is in, and where */
export function whereIs(item = draft.item) {
  const list = weeks();
  const w = list.findIndex((x) => item && x.loci.includes(item));
  return { w, k: w < 0 || !item ? -1 : list[w].loci.indexOf(item) };
}
export const weekAt = (/** @type {number} */ w) => weeks()[w];

/**
 * Call before each change. Changes in a row with the same label (typing in
 * one field) undo together.
 * @param {string} [label]
 */
export function remember(label = "") {
  draft.dirty = true;
  if (label && label === last) return;
  last = label;
  past.push({ modules: structuredClone(draft.modules), ...whereIs() });
  if (past.length > 50) past.shift();
}
export const canUndo = () => past.length > 0;
export function undo() {
  const before = past.pop();
  if (!before) return;
  last = "";
  draft.modules = before.modules;
  draft.item = weekAt(before.w)?.loci[before.k] ?? null;
}

/** move something from one list to a place in another (or the same) one */
export function moveTo(
  /** @type {any[]} */ from,
  /** @type {number} */ at,
  /** @type {any[]} */ to,
  /** @type {number} */ before,
) {
  const [thing] = from.splice(at, 1);
  if (from === to && at < before) before--;
  to.splice(before, 0, thing);
}
