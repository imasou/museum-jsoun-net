// @ts-check
// Short help texts in which [w] is drawn as a key.
/** @param {Element} element @param {string} text */
export function withKeys(element, text) {
  element.replaceChildren(
    ...text.split(/\[(.+?)\]/).map((part, i) => {
      if (i % 2 === 0) return document.createTextNode(part);
      const key = document.createElement("kbd");
      key.textContent = part;
      return key;
    }),
  );
}
