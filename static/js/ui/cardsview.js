// @ts-check
// The flashcards and the first screen laid over the palace. The palace stops
// drawing but stays in memory, so that going back to it costs no loading.
import { select } from "../core/config.js";
import { unlock } from "../player/mouse.js";
import { syncStudy } from "./card.js";
import { reloadProgress } from "./study.js";

const start = select("#start");
/** @type {HTMLIFrameElement | null} */
let view = null;
/** whether something is laid over the palace */
export const covered = () => view !== null || !start.hidden;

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
  const old = view;
  view = null;
  old.removeAttribute("id"); // the next one may open while this one fades
  old.classList.add("leaving");
  setTimeout(() => old.remove(), 250);
  // what was graded over there
  reloadProgress();
  syncStudy();
  if (!start.hidden) return select("#walk").focus();
  dispatchEvent(new Event("palace:resume"));
  window.focus();
}

/** the first screen, over the palace as it is */
function showStart() {
  unlock();
  start.hidden = false;
  start.scrollTo({ top: 0, behavior: "instant" });
  select("#start-choice").hidden = false;
  select("#loading").hidden = true;
  const back = select("#walk");
  back.textContent = "back to the palace";
  back.title = "carry on where you were";
  back.onclick = () => {
    start.hidden = true;
    dispatchEvent(new Event("palace:resume"));
  };
  dispatchEvent(new Event("palace:pause"));
  back.focus();
}
for (const button of document.querySelectorAll(".to-start"))
  button.addEventListener("click", showStart);
// keys pressed on the first screen must not move or open anything behind it
for (const type of ["keydown", "keyup"])
  addEventListener(
    type,
    (e) => {
      if (!start.hidden) e.stopPropagation();
    },
    true,
  );

for (const link of document.querySelectorAll('a[href="cards.html"]'))
  link.addEventListener("click", (e) => {
    const click = /** @type {MouseEvent} */ (e);
    // a click meant for a new tab stays a link, and so does the first screen's
    // until the palace is there to wait behind it
    const loading = !select("#loading").hidden;
    if ((link.closest("#start") && loading) || click.ctrlKey || click.metaKey)
      return;
    e.preventDefault();
    select("#study").hidden = true;
    open();
  });
addEventListener("palace:cards-close", close);
