// @ts-check
// The controls fade while you walk about, and come back at a touch. On a
// computer that is while the cursor is locked, when nothing can be clicked.
import { IS_TOUCH } from "../core/config.js";
import { locked } from "../player/mouse.js";

const QUIET = 3000; // ms
/** @type {ReturnType<typeof setTimeout> | undefined} */
let timer;

function wake() {
  document.body.classList.remove("quiet");
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (IS_TOUCH || locked()) document.body.classList.add("quiet");
  }, QUIET);
}

if (IS_TOUCH) addEventListener("pointerdown", wake, true);
else document.addEventListener("pointerlockchange", wake);
wake();
