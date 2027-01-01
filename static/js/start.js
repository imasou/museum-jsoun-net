// @ts-check
// The first screen: nothing of the 3D world is fetched until you ask for it.
import { select } from "./core/dom.js";
import "./ui/overlay.js";

const choice = select("#start-choice"),
  loading = select("#loading"),
  walk = select("#walk");

// the blog and the portfolio say where they send you from, to offer the way back
const SITES = /** @type {Record<string, string[]>} */ ({
  blog: ["← back to the blog", "https://blog.jsoun.net/"],
  portfolio: ["← back to the portfolio", "https://ima.jsoun.net/"],
});
const from =
  new URLSearchParams(location.search).get("from") ??
  sessionStorage.getItem("palace-from");
if (from && Object.hasOwn(SITES, from)) {
  sessionStorage.setItem("palace-from", from);
  for (const id of ["#came-from", "#way-back"]) {
    const link = /** @type {HTMLAnchorElement} */ (select(id));
    [link.textContent, link.href] = SITES[from];
    link.hidden = false;
  }
}

// "what's new" scrolls without naming itself in the address, and a reload starts
// at the top again, also for an address that still names it
select("#to-changes").onclick = (e) => {
  e.preventDefault();
  select("#changes").scrollIntoView();
};
if (location.hash === "#changes")
  history.replaceState(history.state, "", location.pathname + location.search);
const toTop = () => select("#start").scrollTo({ top: 0, behavior: "instant" });
toTop();
addEventListener("load", toTop);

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
