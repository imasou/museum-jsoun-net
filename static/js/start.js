// @ts-check
// The first screen: nothing of the 3D world is fetched until you ask for it.
import { select } from "./core/dom.js";

const choice = select("#start-choice"),
  loading = select("#loading"),
  walk = select("#walk");

async function enter() {
  choice.hidden = true;
  loading.hidden = false;
  try {
    await import("./main.js");
  } catch (e) {
    console.error(e);
    select("#loading-what").textContent =
      "the palace could not load. reload the page, or use the flashcards.";
    choice.hidden = false;
    walk.hidden = true;
  }
}
walk.onclick = enter;
// back from a reload after a save or a lost connection: straight in again
if (sessionStorage.getItem("palace-spot") !== null) enter();
else walk.focus();
