// @ts-check
// What the palace does while the flashcards or the first screen are over it: it
// stops drawing but stays in memory, so that going back to it costs no loading.
import { select } from "../core/config.js";
import { unlock } from "../player/mouse.js";
import { syncStudy } from "./card.js";
import { cardsShown } from "./overlay.js";
import { reloadProgress } from "./study.js";

const start = select("#start");
/** whether something is laid over the palace */
export const covered = () => cardsShown() || !start.hidden;

addEventListener("palace:cards-opened", () => {
  unlock();
  select("#study").hidden = true;
  dispatchEvent(new Event("palace:pause"));
});
addEventListener("palace:cards-closed", () => {
  // what was graded over there
  reloadProgress();
  syncStudy();
  if (!start.hidden) return;
  dispatchEvent(new Event("palace:resume"));
  window.focus();
});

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
