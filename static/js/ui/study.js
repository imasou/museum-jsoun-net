// @ts-check
// Which notes prev/next walk through (all, this module, this week, or picked
// weeks), and spaced-repetition flashcards: each note is scheduled again
// after you grade how well you recalled it. Both are kept in this browser.
import { MODULES, ROOMS } from "../../data.js";
import { loci } from "../core/loci.js";

const SCOPE_KEY = "palace-scope",
  CARDS_KEY = "palace-cards",
  DAY = 86400000;

/** @param {string} key */
const load = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch (e) {
    return null;
  }
};
/** @param {string} key @param {unknown} value */
const save = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {}
};

/** @typedef {"all" | "module" | "week" | "picked"} Mode */
/** `picked`: the names of the ticked floors; `shuffle`: study in any order, not along
 * the route; `cover`: with sheets over the objects (world/sheets.js)
 * @type {{ mode: Mode, picked: string[], study: boolean, shuffle: boolean, cover: boolean }} */
export const scope = {
  mode: "all",
  picked: ROOMS.map((r) => r.name),
  study: false,
  shuffle: false,
  cover: false,
  ...load(SCOPE_KEY),
};
// whole modules used to be picked: take one as all of its weeks
scope.picked = scope.picked.flatMap((name) => {
  const m = MODULES.findIndex((x) => x.name === name);
  return m < 0
    ? [name]
    : ROOMS.filter((r) => r.module === m).map((r) => r.name);
});
export const saveScope = () => save(SCOPE_KEY, scope);

/** @param {any} l */
const floorOf = (l) => ROOMS[l.roomIndex];

/**
 * whether l is in the current scope, measured from the open note `from`
 * @param {any} l
 * @param {any} from
 */
export function inScope(l, from) {
  const f = floorOf(l);
  if (scope.mode === "picked") return scope.picked.includes(f.name);
  if (!from) return true;
  const g = floorOf(from);
  if (scope.mode === "module") return f.module === g.module;
  if (scope.mode === "week") return f.module === g.module && f.week === g.week;
  return true;
}

/** the scope's notes in route order, measured from `from` */
export const inRoute = (/** @type {any} */ from) =>
  loci.filter((l) => inScope(l, from));

// ---- spaced repetition (a small SM-2) --------------------------------------------------
/** @typedef {{ due: number, ivl: number, ease: number, reps: number }} Card */
/** @type {Record<string, Card>} */
const cards = load(CARDS_KEY) ?? {};

/** @param {any} l */
const keyOf = (l) => `${l.room} | ${l.title}`;
/** @param {any} l */
export const cardOf = (l) => cards[keyOf(l)];

/** take up what another page of this site has saved since this one was loaded */
export function reloadProgress() {
  for (const key of Object.keys(cards)) delete cards[key];
  Object.assign(cards, load(CARDS_KEY));
  const { picked, shuffle } = load(SCOPE_KEY) ?? scope;
  Object.assign(scope, { picked, shuffle });
}

/** a note moved to another floor, or whose module or week was renamed, keeps
 * its grades: they are found again by its title. Call once the list is full. */
export function keepGrades() {
  const titleOf = (/** @type {string} */ key) =>
    key.slice(key.indexOf(" | ") + 3);
  const known = new Set(loci.map(keyOf));
  const lost = Object.keys(cards).filter((key) => !known.has(key));
  for (const l of loci) {
    if (!lost.length) break;
    const at = lost.findIndex((key) => titleOf(key) === l.title);
    if (at < 0 || cards[keyOf(l)]) continue;
    const [key] = lost.splice(at, 1);
    cards[keyOf(l)] = cards[key];
    delete cards[key];
  }
  save(CARDS_KEY, cards);
}

/** a note never studied is due now */
export const dueAt = (/** @type {any} */ l) => cardOf(l)?.due ?? 0;

/** hard on a new note waits half a day, otherwise a fifth longer than last time */
const hard = (/** @type {{ reps: number, ivl: number }} */ c) =>
  c.reps === 0 ? 0.5 : Math.max(1, c.ivl * 1.2);
/** easy on a new note waits four days, otherwise a third longer than good */
const easy = (/** @type {{ reps: number }} */ c, /** @type {number} */ next) =>
  c.reps === 0 ? 4 : next * 1.3;

/**
 * grade a recall: 0 again, 1 hard, 2 good, 3 easy
 * @param {any} l
 * @param {number} grade
 */
export function grade(l, grade) {
  const c = cardOf(l) ?? { due: 0, ivl: 0, ease: 2.5, reps: 0 };
  if (grade === 0) {
    c.reps = 0;
    c.ivl = 10 / 1440; // ten minutes
    c.ease = Math.max(1.3, c.ease - 0.2);
  } else {
    const next = c.reps === 0 ? 1 : c.reps === 1 ? 3 : c.ivl * c.ease;
    c.ivl = grade === 1 ? hard(c) : grade === 3 ? easy(c, next) : next;
    c.ease = Math.max(1.3, c.ease + [0, -0.15, 0, 0.15][grade]);
    c.reps++;
  }
  c.due = Date.now() + c.ivl * DAY;
  cards[keyOf(l)] = c;
  save(CARDS_KEY, cards);
}

/** when the next review of l would be after each grade, for the buttons */
export function preview(/** @type {any} */ l) {
  const c = cardOf(l) ?? { ivl: 0, ease: 2.5, reps: 0 };
  const next = c.reps === 0 ? 1 : c.reps === 1 ? 3 : c.ivl * c.ease;
  return [10 / 1440, hard(c), next, easy(c, next)].map(span);
}
/** @param {number} days */
const span = (days) =>
  days < 1 / 24
    ? `${Math.round(days * 1440)}m`
    : days < 0.99
      ? `${Math.round(days * 24)}h`
      : days < 30
        ? `${Math.round(days)}d`
        : `${Math.round(days / 30)}mo`;

const AHEAD = 20 / 1440; // days: a note you just failed may come back this much early
/** a note's place in the shuffled order, new on every visit @type {Map<any, number>} */
const lot = new Map();
const lotOf = (/** @type {any} */ l) => {
  const drawn = lot.get(l) ?? Math.random();
  lot.set(l, drawn);
  return drawn;
};
/**
 * The scope's notes to study: those due now, along the route from `from` on and
 * round to it again, so that you walk little and go over the route as well. The
 * ones you failed a moment ago come last.
 */
export function toStudy(/** @type {any} */ from) {
  const now = Date.now(),
    here = from?.i ?? 0,
    notes = inRoute(from),
    due = notes.filter((l) => dueAt(l) <= now);
  const failed = notes.filter((l) => {
    const c = cardOf(l);
    return c?.reps === 0 && c.due > now && c.due <= now + AHEAD * DAY;
  });
  if (scope.shuffle) due.sort((a, b) => lotOf(a) - lotOf(b));
  else due.sort((a, b) => Number(a.i < here) - Number(b.i < here) || a.i - b.i);
  return [...due, ...failed.sort((a, b) => dueAt(a) - dueAt(b))];
}
/**
 * The note to begin with: the first one due in the week that has waited longest,
 * or else in the first week. So no week is left out if you always stop early.
 * @param {any[]} notes in route order
 */
export function firstOf(notes) {
  const now = Date.now(),
    late = notes
      .filter((l) => cardOf(l) && dueAt(l) <= now)
      .sort((a, b) => dueAt(a) - dueAt(b))[0];
  const from = late
    ? notes.find((l) => l.roomIndex === late.roomIndex)
    : notes[0];
  return toStudy(from)[0] ?? notes[0];
}

// ---- the study panel's numbers and housekeeping ---------------------------------------
/**
 * counts for a set of notes: new (never graded), learning (under a day),
 * review (a day to three weeks), mature (three weeks or more), due now
 * @param {any[]} notes
 */
export function stats(notes) {
  const now = Date.now(),
    s = { total: notes.length, new: 0, learning: 0, review: 0, mature: 0 };
  let due = 0,
    next = Infinity;
  for (const l of notes) {
    const c = cardOf(l);
    if (!c) s.new++;
    else if (c.ivl < 1) s.learning++;
    else if (c.ivl < 21) s.review++;
    else s.mature++;
    if (!c || c.due <= now) due++;
    else next = Math.min(next, c.due);
  }
  return { ...s, due, next };
}
/** how long until a time, for "next due in …" */
export const until = (/** @type {number} */ t) => span((t - Date.now()) / DAY);

/** forget the grades of these notes */
export function reset(/** @type {any[]} */ notes) {
  for (const l of notes) delete cards[keyOf(l)];
  save(CARDS_KEY, cards);
}
/** every grade, to save as a file */
export const exportCards = () => JSON.stringify(cards, null, 1);
/**
 * take grades from a saved file, keeping the later review of each note
 * @param {string} text
 * @returns {number} how many notes it held
 */
export function importCards(text) {
  const got = JSON.parse(text);
  if (!got || typeof got !== "object") throw new Error("not a progress file");
  let n = 0;
  for (const k of loci.map(keyOf)) {
    const c = Object.hasOwn(got, k) ? got[k] : null; // only notes that exist
    if (![c?.due, c?.ivl, c?.ease, c?.reps].every(Number.isFinite)) continue;
    if (!cards[k] || cards[k].due < c.due)
      cards[k] = { due: c.due, ivl: c.ivl, ease: c.ease, reps: c.reps };
    n++;
  }
  if (!n) throw new Error("no notes in it");
  save(CARDS_KEY, cards);
  return n;
}
