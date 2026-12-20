// @ts-check
// Text with $inline$ and $$display$$ maths, typeset by the vendored KaTeX.

/**
 * Fill an element with text whose maths is typeset. Card text comes from
 * anyone with the edit key, so the plain parts go in as text nodes and KaTeX
 * gets trust: false (no links, no raw HTML).
 * @param {Element} element
 * @param {string} text
 */
export function typeset(element, text) {
  const tex = globalThis.katex;
  if (!tex) return void (element.textContent = text);
  const parts = text.split(/(\$\$[^$]+\$\$|\$[^$]+\$)/);
  element.replaceChildren(
    ...parts.map((part, i) => {
      if (i % 2 === 0) return document.createTextNode(part);
      const display = part.startsWith("$$");
      const span = document.createElement(display ? "div" : "span");
      const source = part.slice(display ? 2 : 1, display ? -2 : -1);
      tex.render(source, span, {
        displayMode: display,
        throwOnError: false,
        trust: false,
      });
      return span;
    }),
  );
}
