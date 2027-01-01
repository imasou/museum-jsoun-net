// @ts-check
// Finding elements, on pages with or without the 3D world.

/**
 * An element the page is known to have: a missing one is a bug in its HTML, so it
 * throws at load. Elements of a more specific kind are cast where they are declared.
 * @param {string} selector
 * @returns {HTMLElement}
 */
export function select(selector) {
  const element = document.querySelector(selector);
  if (!(element instanceof HTMLElement)) throw new Error(`missing ${selector}`);
  return element;
}
