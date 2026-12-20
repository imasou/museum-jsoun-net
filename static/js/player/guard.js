// @ts-check
// Ctrl shortcuts and accidental closing.
// A page cannot stop Ctrl+W, Ctrl+T or Ctrl+N: browsers keep those for
// themselves. What it can do is ask "leave this page?" before the tab goes,
// and swallow the shortcuts it is allowed to (save, find, print, bookmark...).
import { isConnected } from "../net/live.js";
import { locked } from "./mouse.js";

// still allowed while the cursor is free: reload, address bar, zoom. While you
// are playing (cursor locked) every Ctrl shortcut is swallowed. Shift ones
// (devtools, reopen tab) always pass.
const KEPT = new Set(["r", "l", "+", "-", "=", "0"]);

addEventListener("keydown", (e) => {
  if (!e.ctrlKey && !e.metaKey) return;
  if (e.shiftKey) return;
  if (!locked() && KEPT.has(e.key.toLowerCase())) return;
  if (
    /** @type {Element | null} */ (e.target)?.closest?.(
      "input, textarea, select",
    )
  )
    return; // copy and paste
  e.preventDefault();
});

// following a link on the page (to the other sites) is a choice, not a slip
let followed = false;
document.addEventListener(
  "click",
  (e) => {
    if (/** @type {Element} */ (e.target).closest?.("a[href]")) followed = true;
  },
  true,
);

addEventListener("beforeunload", (e) => {
  // the page reloads itself after a saved edit and leaves a marker for that
  const own = sessionStorage.getItem("palace-spot") !== null;
  if (!isConnected() || followed || own) return;
  e.preventDefault(); // the browser shows its own "leave this page?" box
  e.returnValue = "";
});
