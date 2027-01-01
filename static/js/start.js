// @ts-check
// The first screen: nothing of the 3D world is fetched until you ask for it.
import { select } from "./core/dom.js";
import "./ui/overlay.js";

const choice = select("#start-choice"),
  loading = select("#loading"),
  walk = select("#walk");

// the blog and the portfolio say where they send you from: that one is listed
// first, and the palace's corner links back to it
const SITES = /** @type {Record<string, string[]>} */ ({
  portfolio: ["the portfolio", "https://ima.jsoun.net/"],
  blog: ["the blog", "https://blog.jsoun.net/"],
});
const asked =
  new URLSearchParams(location.search).get("from") ??
  sessionStorage.getItem("palace-from");
const from = asked && Object.hasOwn(SITES, asked) ? asked : null;
const names = Object.keys(SITES).sort(
  (a, b) => Number(b === from) - Number(a === from),
);
select("#sites").replaceChildren(
  ...names.map((name) => {
    const [title, href] = SITES[name];
    const text = name === from ? `← back to ${title}` : title;
    return Object.assign(document.createElement("a"), {
      ...{ href, textContent: text },
    });
  }),
);
if (from) {
  sessionStorage.setItem("palace-from", from);
  const link = /** @type {HTMLAnchorElement} */ (select("#way-back"));
  [link.href, link.textContent] = [
    SITES[from][1],
    `← back to ${SITES[from][0]}`,
  ];
  link.hidden = false;
}

for (const year of document.querySelectorAll(".year"))
  year.textContent = String(new Date().getFullYear());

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
