// @ts-check
// The flashcards alone: the same notes, order and progress as study mode in the
// palace, on a page that loads none of the 3D world.
import { ROOMS } from "../../data.js";
import { select } from "../core/dom.js";
import { loci } from "../core/loci.js";
import { decks } from "../ui/decks.js";
import { firstOf, grade, keepGrades, preview, toStudy } from "../ui/study.js";
import { typeset } from "../ui/tex.js";

const list = select("#study"),
  flash = select("#flash"),
  due = select("#c-due");
/** @type {any} */
let note = null;

// the theme chosen in the palace's settings, or else the device's
const dark = matchMedia("(prefers-color-scheme: dark)");
function theme() {
  let chosen;
  try {
    chosen = JSON.parse(localStorage.getItem("palace-settings") ?? "{}").dark;
  } catch (e) {}
  const on = chosen === 0 ? false : chosen === 1 || dark.matches;
  document.documentElement.classList.toggle("dark", on);
}
dark.addEventListener("change", theme);
theme();

// inside the palace (ui/cardsview.js), the way back closes this view
const over = window.parent !== window;
const back = () => window.parent.dispatchEvent(new Event("palace:cards-close"));
if (over)
  select("nav a").onclick = (e) => {
    e.preventDefault();
    back();
  };

// the notes, numbered as the castles number them
loci.push(
  ...ROOMS.flatMap((room, roomIndex) =>
    room.loci.map((l, k) => ({
      ...l,
      room: room.name,
      roomIndex,
      k: k + 1,
      of: room.loci.length,
    })),
  ),
);
loci.forEach((l, i) => {
  l.i = i;
});
keepGrades();

/** @param {boolean} on the answer */
function show(on) {
  flash.classList.toggle("shown", on);
}

/** @param {any} l */
function open(l) {
  note = l;
  list.hidden = true;
  flash.hidden = false;
  show(false);
  // each new card fades in, not only the first
  flash.animate({ opacity: [0, 1] }, 200);
  select("#c-meta").textContent = `${l.room} · ${l.k}/${l.of}`;
  typeset(select("#c-title"), l.title);
  typeset(select("#c-image"), l.image ?? "");
  typeset(select("#c-recall"), l.recall ?? "");
  due.textContent = `${toStudy(l).length} due`;
  const times = preview(l);
  flash.querySelectorAll("[data-grade] small").forEach((el, i) => {
    el.textContent = times[i];
  });
}

/** back to the list @param {string} [message] */
function stop(message) {
  note = null;
  flash.hidden = true;
  list.hidden = false;
  due.textContent = "";
  draw();
  if (message) select("#study-sum").textContent = message;
}

/** @param {number} g 0 again, 1 hard, 2 good, 3 easy */
function rate(g) {
  if (!note || !flash.classList.contains("shown")) return;
  grade(note, g);
  const next = toStudy(note)[0];
  if (next) open(next);
  else stop("nothing more due there: well done");
}

const draw = decks({
  study: (notes) => open(firstOf(notes)),
  changed: () => {},
});
draw();
select("#reveal").onclick = () => show(true);
select("#back").onclick = () => stop();
flash.querySelectorAll("[data-grade]").forEach((b) => {
  const button = /** @type {HTMLElement} */ (b);
  button.onclick = () => rate(Number(button.dataset.grade));
});
addEventListener("keydown", (e) => {
  if (!note && over && e.key === "Escape") return back();
  if (!note || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  const handled = [" ", "Enter", "Escape", "1", "2", "3", "4"];
  if (!handled.includes(e.key)) return;
  e.preventDefault();
  if (e.key === "Escape") return stop();
  if (e.key === " " || e.key === "Enter") return show(true);
  rate(Number(e.key) - 1);
});
