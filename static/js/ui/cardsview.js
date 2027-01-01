// @ts-check
// The flashcards laid over the palace. The palace stops drawing but stays in
// memory, so that going back to it costs no loading.
import { select } from "../core/config.js";
import { state } from "../core/state.js";
import { unlock } from "../player/mouse.js";
import { syncStudy } from "./card.js";
import { reloadProgress } from "./study.js";

/** @type {HTMLIFrameElement | null} */
let view = null;
export const cardsOpen = () => view !== null;

function open() {
  if (view) return;
  unlock();
  view = Object.assign(document.createElement("iframe"), {
    ...{ id: "cards-view", title: "flashcards", src: "cards.html" },
  });
  view.onload = () => view?.contentWindow?.focus();
  document.body.append(view);
  dispatchEvent(new Event("palace:pause"));
}

function close() {
  if (!view) return;
  view.remove();
  view = null;
  // what was graded over there
  reloadProgress();
  syncStudy();
  dispatchEvent(new Event("palace:resume"));
  if (!state.current) window.focus();
}

for (const link of document.querySelectorAll('a[href="cards.html"]'))
  link.addEventListener("click", (e) => {
    const click = /** @type {MouseEvent} */ (e);
    // the start screen's link, and a click meant for a new tab, stay links
    if (link.closest("#start") || click.ctrlKey || click.metaKey) return;
    e.preventDefault();
    select("#study").hidden = true;
    open();
  });
addEventListener("palace:cards-close", close);
