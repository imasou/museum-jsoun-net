// @ts-check
// The flashcards laid over whatever is on show, the first screen or the palace,
// so that going there and back fades and loads nothing again.
import { select } from "../core/dom.js";

/** @type {HTMLIFrameElement | null} */
let view = null;
export const cardsShown = () => view !== null;

function open() {
  if (view) return;
  const frame = Object.assign(document.createElement("iframe"), {
    ...{ id: "cards-view", title: "flashcards", src: "cards.html" },
  });
  // unseen until it has loaded: an empty frame would flash white
  frame.onload = () => {
    frame.classList.add("shown");
    frame.contentWindow?.focus();
  };
  view = frame;
  document.body.append(frame);
  dispatchEvent(new Event("palace:cards-opened"));
}

function close() {
  if (!view) return;
  const old = view;
  view = null;
  old.removeAttribute("id"); // the next one may open while this one fades
  old.className = "leaving";
  setTimeout(() => old.remove(), 250);
  if (!select("#start").hidden) select("#walk").focus();
  dispatchEvent(new Event("palace:cards-closed"));
}

for (const link of document.querySelectorAll('a[href="cards.html"]'))
  link.addEventListener("click", (e) => {
    const click = /** @type {MouseEvent} */ (e);
    // a click meant for a new tab stays a link
    if (click.ctrlKey || click.metaKey || click.shiftKey) return;
    // until the palace has loaded there is nothing to come back to it with
    const loading = !select("#loading").hidden;
    if (loading && link.closest("#start")) return;
    e.preventDefault();
    open();
  });
addEventListener("palace:cards-close", close);
