// @ts-check
// The welcome menu (h): what this place is and how everything in it works. It
// opens by itself on your first visit, and asks for your name if it has none.
import { MODULES } from "../../data.js";
import { CAT_PLANET } from "../core/cat-garden.js";
import { IS_TOUCH, select } from "../core/config.js";
import { state } from "../core/state.js";
import { lockIn, unlock } from "../player/mouse.js";
import { withKeys } from "./keycaps.js";
import { dueAt } from "./study.js";
import { loci } from "../world/halls.js";
import { againTips } from "./tips.js";

const SEEN = "palace-welcomed";
const panel = select("#welcome"),
  tabs = select("#welcome-tabs"),
  body = select("#welcome-body"),
  join = select("#join"),
  enter = select("#welcome-enter");

/** a page of the guide: its lines on a computer, and on a phone where they differ
 * @type {{ name: string, lines: string[], touch?: string[] }[]} */
const PAGES = [
  {
    name: "start",
    lines: [
      "This is a memory palace. Every note is an object with a place of its own, so you remember it by where it stands.",
      `Each planet is a module: ${MODULES.map((m) => m.name).join(", ")}. Its castle has a floor for each week.`,
      "You start under the great willow. Follow a path to a launcher, step on it, and it throws you to a module.",
      "Walk through the rooms, read the objects, then let study mode quiz you on them.",
    ],
  },
  {
    name: "moving",
    lines: [
      "Click the view and move the mouse to look around. [esc] gives you the cursor back.",
      "[w] [a] [s] [d] walk, [space] jumps, hold [c] to zoom in.",
      "[m] takes you straight to any week. [v] then a click takes you to the spot you look at.",
      "Launchers in the corner towers of a castle send you up and down its floors.",
      "Click a bench or a chair to sit down, and walk to get up.",
      "Stuck? [u] takes you back to where you last stood freely.",
    ],
    touch: [
      "Drag on the left to walk, and on the right to look around.",
      "The round buttons jump, zoom and hit.",
      "Menu, then travel, takes you straight to any week.",
      "Launchers in the corner towers of a castle send you up and down its floors.",
      "Tap a bench or a chair to sit down, and walk to get up.",
      "Stuck? Menu, then unstuck, takes you back to where you last stood freely.",
    ],
  },
  {
    name: "notes",
    lines: [
      "Point at an object to see its title, and click to read it.",
      "Or keep looking at one for 3 seconds, and you walk over to it.",
      "[n] and [p] go to the next and previous note. [x] or looking away closes the card.",
      "The list on the card says which notes those are: all, a module, a week, or the weeks you picked.",
    ],
    touch: [
      "Tap an object to read it.",
      "Or keep looking at one for 3 seconds, and you walk over to it.",
      "Prev and next on the card go through the notes.",
      "The list on the card says which notes those are: all, a module, a week, or the weeks you picked.",
    ],
  },
  {
    name: "studying",
    lines: [
      "[o] shows your progress. Pick a module or some weeks there and start.",
      "You see the title and try to remember the rest. [enter] shows the answer.",
      "Say how it went with [1] to [4]. What you forgot comes back soon, what you knew comes back in days or weeks.",
      'To test the palace itself, tick "cover the objects" there: sheets hide them, and you say what is under each one.',
      "Your progress is kept in this browser. Save it as a file to take it elsewhere.",
    ],
    touch: [
      "Menu, then study, shows your progress. Pick a module or some weeks there and start.",
      "You see the title and try to remember the rest, then show the answer.",
      "Say how it went. What you forgot comes back soon, what you knew comes back in days or weeks.",
      'To test the palace itself, tick "cover the objects" there: sheets hide them, and you say what is under each one.',
      "Your progress is kept in this browser. Save it as a file to take it elsewhere.",
    ],
  },
  {
    name: "together",
    lines: [
      "Everyone here shares the palace. Hold [tab] to see who is around.",
      "[t] opens the chat. [/] does too, and /help lists the commands.",
      "Right click knocks someone back. The pull of the planets does the rest.",
      `A cat lives in the garden behind the castle of ${MODULES[CAT_PLANET - 1].name}, the same one for everybody. [f] puts food down for it, and a right click pushes it.`,
    ],
    touch: [
      "Everyone here shares the palace. Menu, then players, shows who is around.",
      "Menu, then chat, opens the chat, and help lists the commands.",
      "The sword button knocks someone back. The pull of the planets does the rest.",
      `A cat lives in the garden behind the castle of ${MODULES[CAT_PLANET - 1].name}, the same one for everybody. Feed puts food down for it, and the sword button pushes it.`,
    ],
  },
  {
    name: "editing",
    lines: [
      "[i] edits the note in front of you, or adds one. [g] picks an object up to move it.",
      "[r] adds, renames or removes modules and weeks.",
      "Saving needs the edit key. Everyone sees the change at once.",
    ],
    touch: [
      "Menu, then edit, changes the note in front of you or adds one.",
      "Menu, then rooms, adds, renames or removes modules and weeks.",
      "Saving needs the edit key. Everyone sees the change at once.",
    ],
  },
];

/** @param {number} n */
function turnTo(n) {
  const { lines, touch } = PAGES[n];
  body.replaceChildren(
    ...((IS_TOUCH && touch) || lines).map((line) => {
      const p = document.createElement("p");
      withKeys(p, line);
      return p;
    }),
  );
  body.scrollTop = 0;
  [...tabs.children].forEach((b, i) =>
    b.setAttribute("aria-pressed", String(i === n)),
  );
}
tabs.append(
  ...PAGES.map(({ name }, i) => {
    const b = Object.assign(document.createElement("button"), {
      ...{ type: "button", textContent: name, title: `the guide: ${name}` },
    });
    b.onclick = () => turnTo(i);
    return b;
  }),
);

/** say how many notes are due, once the list of them is there */
export function showDue() {
  const now = Date.now(),
    due = loci.filter((l) => dueAt(l) && dueAt(l) <= now).length;
  select("#welcome-due").textContent = due
    ? `${due} ${due === 1 ? "note is" : "notes are"} due`
    : "";
}

function show() {
  showDue();
  select("#welcome-tips").hidden = !join.hidden;
  enter.hidden = !join.hidden; // with no name yet, joining is the way in
  turnTo(0);
  unlock();
  panel.hidden = false;
}
function hide() {
  // until you have a name, you can't be let in
  if (!join.hidden) return;
  panel.hidden = true;
}
/** the menu closes, however it was closed */
function closed() {
  if (!panel.hidden) return;
  try {
    localStorage.setItem(SEEN, "1");
  } catch (e) {}
}
new MutationObserver(closed).observe(panel, { attributeFilter: ["hidden"] });

enter.onclick = () => {
  hide();
  if (!IS_TOUCH) lockIn();
};
join.addEventListener("submit", () => {
  // net/live.js has taken the name by now, and hidden the form
  enter.hidden = false;
  hide();
  if (!IS_TOUCH) lockIn();
});
for (const [id, opens] of [
  ["#welcome-travel", "#open-travel"],
  ["#welcome-study", "#open-study"],
])
  select(id).onclick = () => {
    if (!join.hidden) return join.querySelector("input")?.focus();
    hide();
    select(opens).click();
  };
select("#welcome-tips").onclick = (e) => {
  againTips();
  /** @type {HTMLElement} */ (e.currentTarget).textContent =
    "hints are back on";
};
select("#open-welcome").onclick = () => show();
addEventListener("keydown", (e) => {
  const at = /** @type {Element | null} */ (e.target);
  if (e.key !== "h" || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (at?.closest?.("input, textarea, select")) return;
  if (panel.hidden) return show();
  hide();
  if (state.wantLock) lockIn();
});
if (!join.hidden || !localStorage.getItem(SEEN)) show();
