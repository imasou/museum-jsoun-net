// @ts-check
// Hints that come up when they are of use: one at a time, each only until you
// have done what it says, or have had time to read it.
import { IS_TOUCH, select, settings } from "../core/config.js";
import { state } from "../core/state.js";
import { hasPeers } from "../net/peers.js";
import { keys } from "../player/keyboard.js";
import { locked } from "../player/mouse.js";
import { player, roomOf, stance } from "../player/physics.js";
import { catNear } from "./cat.js";
import { card } from "./elements.js";
import { withKeys } from "./keycaps.js";

/** what you have done so far, in this visit */
const did = { metres: 0, flights: 0, read: 0, still: 0, studied: false };

/** `when` it is of use, and when you have `done` it; `reading`: with a card open.
 * An `always` one comes back whenever it is of use again.
 * @typedef {{ id: string, text: string, touch: string, when: () => boolean,
 *   done?: () => boolean, reading?: boolean, always?: boolean }} Tip */
/** the first that is of use is shown @type {Tip[]} */
const TIPS = [
  {
    id: "stuck",
    text: "stuck? [u] takes you back a few steps",
    touch: "stuck? menu, then unstuck, takes you back a few steps",
    when: () => did.still > 2.5,
    done: () => did.still === 0,
    always: true,
  },
  {
    id: "walk",
    text: "[w] [a] [s] [d] to walk, [space] to jump",
    touch: "drag on the left to walk, on the right to look around",
    when: () => did.metres < 4,
    done: () => did.metres >= 4,
  },
  {
    id: "launcher",
    text: "follow a path to a ring of light and step on it: it throws you to a module",
    touch:
      "follow a path to a ring of light and step on it: it throws you to a module",
    when: () => stance.p.i === 0 && !did.flights,
    done: () => did.flights > 0,
  },
  {
    id: "flight",
    text: "you're falling freely now: look around, your feet find the ground",
    touch: "you're falling freely now: look around, your feet find the ground",
    when: () => state.flight !== null && state.flight.t > 1,
    done: () => state.flight === null,
  },
  {
    id: "castle",
    text: "the way in is through the gate: week 1 is on the ground floor",
    touch: "the way in is through the gate: week 1 is on the ground floor",
    when: () => stance.p.i > 0 && !state.flight && roomOf() < 0 && !did.read,
    done: () => roomOf() >= 0,
  },
  {
    id: "read",
    text: "every object is a note: point at one and click, or keep looking at it for 3 seconds",
    touch: "every object is a note: tap one, or keep looking at it",
    when: () => roomOf() >= 0 && !did.read,
    done: () => did.read > 0,
  },
  {
    id: "next",
    text: "[n] and [p] for the next and previous note, [x] to close",
    touch: "next and prev go through the notes, close puts it down",
    when: () => did.read === 1,
    done: () => did.read > 1,
    reading: true,
  },
  {
    id: "grade",
    text: "try to remember it, then press [enter] and say how it went with [1] to [4]",
    touch: "try to remember it, then show the answer and say how it went",
    when: () => card.classList.contains("study"),
    reading: true,
  },
  {
    id: "study",
    text: "read a few? [o] quizzes you on them and keeps track",
    touch: "read a few? menu, then study, quizzes you on them and keeps track",
    when: () => did.read >= 5 && !did.studied,
    done: () => did.studied,
  },
  {
    id: "tower",
    text: "launchers in the corner towers take you up and down the floors, and [m] goes to any week",
    touch:
      "launchers in the corner towers take you up and down the floors, and menu, then travel, goes to any week",
    when: () => roomOf() >= 0 && did.read >= 2,
  },
  {
    id: "cat",
    text: "a cat lives here, the same one for everybody: [f] puts food down for it, and a right click pushes it",
    touch:
      "a cat lives here, the same one for everybody: feed puts food down for it, and the sword button pushes it",
    when: catNear,
  },
  {
    id: "people",
    text: "you're not alone here: [t] to chat, hold [tab] to see who is around",
    touch: "you're not alone here: chat and players are in the menu",
    when: () => hasPeers(),
  },
];

const SEEN = "palace-tips",
  LONG = 14, // seconds one stays, unless you have done it
  SHORT = 2, // and at least
  PAUSE = 5; // seconds between two
/** @type {Set<string>} */
let seen = new Set();
try {
  seen = new Set(JSON.parse(localStorage.getItem(SEEN) ?? "[]"));
} catch (e) {}
const keep = () => {
  try {
    localStorage.setItem(SEEN, JSON.stringify([...seen]));
  } catch (e) {}
};
const box = select("#tip"),
  windows = [...document.querySelectorAll(".window")];
/** @type {Tip | null} */
let now = null;
let shownFor = 0,
  rest = 1.5;

/** show all of them again, from the start */
export function againTips() {
  seen.clear();
  keep();
  Object.assign(did, { metres: 0, flights: 0, read: 0, studied: false });
  settings.tips = true;
  dispatchEvent(new Event("palace:settings"));
}

const last = { x: 0, y: 0, z: 0, item: /** @type {any} */ (null), fly: false };
/** keep track of what you do @param {number} dt */
function watch(dt) {
  const { x, y, z } = player,
    step = Math.hypot(x - last.x, y - last.y, z - last.z),
    flying = state.flight !== null,
    item = card.classList.contains("on") ? state.current : null;
  if (step < 2 && !flying) did.metres += step;
  if (flying && !last.fly) did.flights++;
  if (item && item !== last.item) did.read++;
  if (card.classList.contains("study")) did.studied = true;
  const pushing = keys.w || keys.ArrowUp;
  did.still = pushing && step < 0.3 * dt && !item ? did.still + dt : 0;
  Object.assign(last, { x, y, z, fly: flying });
  last.item = item ?? last.item;
}

const reading = () => card.classList.contains("on");
/** can this one be shown now? @param {Tip} tip */
const fits = (tip) => reading() === Boolean(tip.reading) && tip.when();
function drop() {
  if (now && !now.always) {
    seen.add(now.id);
    keep();
  }
  now = null;
  rest = PAUSE;
}
/** @param {Tip | null} tip */
function pick(tip) {
  now = tip;
  shownFor = 0;
  if (tip) withKeys(box, IS_TOUCH ? tip.touch : tip.text);
}
/** once a frame @param {number} dt */
export function updateTips(dt) {
  watch(dt);
  const busy =
    windows.some((el) => !(/** @type {HTMLElement} */ (el).hidden)) ||
    !(locked() || IS_TOUCH || reading()); // a card frees the cursor
  if (now && reading() !== Boolean(now.reading)) {
    now = null; // out of place for the moment: it comes back later
    rest = 1;
  }
  if (now && !busy) {
    shownFor += dt;
    const over = now.done ? now.done() : !fits(now);
    if (shownFor > LONG || (over && shownFor > SHORT)) drop();
  } else if (!busy && settings.tips) {
    rest -= dt;
    if (rest <= 0 || did.still > 2.5)
      pick(TIPS.find((t) => !seen.has(t.id) && fits(t)) ?? null);
  }
  box.classList.toggle("on", Boolean(now && !busy && settings.tips));
}
