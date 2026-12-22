// @ts-check
// The list of shapes to pick from, shared by the editor and the edit page.
import { SHAPES } from "../../modules.js";

/**
 * Fill a datalist with every shape, those no item uses yet first.
 * @param {HTMLElement} list
 * @param {string[]} used
 * @returns {string[]} the unused ones
 */
export function fillShapes(list, used) {
  const taken = new Set(used),
    free = SHAPES.filter((s) => !taken.has(s));
  list.replaceChildren(
    ...free.map((s) => new Option("", s)),
    ...SHAPES.filter((s) => taken.has(s)).map((s) => new Option("used", s)),
  );
  return free;
}

/** the shape before or after this one, going round @param {string} shape @param {number} by */
export const stepShape = (shape, by) =>
  SHAPES[(SHAPES.indexOf(shape) + by + SHAPES.length) % SHAPES.length];
