// @ts-check
// The study panel (o): the decks, and starting on a note in the castles.
import { select } from "../core/config.js";
import { lockIn, unlock } from "../player/mouse.js";
import { state } from "../core/state.js";
import { card } from "./elements.js";
import { open, syncStudy } from "./card.js";
import { decks } from "./decks.js";
import { firstOf, saveScope, scope } from "./study.js";

const panel = select("#study");

/** open the first note due of `notes`, in study mode @param {any[]} notes */
function start(notes) {
  scope.study = true;
  saveScope();
  syncStudy();
  panel.hidden = true;
  open(firstOf(notes), true);
}

const cover = /** @type {HTMLInputElement} */ (select("#study-cover"));
cover.checked = scope.cover;
cover.onchange = () => {
  scope.cover = cover.checked;
  saveScope();
  syncStudy();
};
const draw = decks({ study: start, changed: syncStudy });

export function showStudy() {
  unlock();
  draw();
  panel.hidden = false;
}
function hide() {
  panel.hidden = true;
  if (state.wantLock && !card.classList.contains("on")) lockIn();
}

select("#study-close").onclick = hide;
select("#open-study").onclick = showStudy;
panel.addEventListener("keydown", (e) => {
  e.stopPropagation();
  if (e.key === "Escape") hide();
});
addEventListener("keyup", (e) => {
  const typing = /** @type {Element | null} */ (e.target)?.closest?.(
    "input, textarea, select",
  );
  if (!typing && e.key === "o" && panel.hidden) showStudy();
});
