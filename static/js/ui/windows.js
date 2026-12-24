// @ts-check
// The menus as windows: they tile beside each other (and beside the card) when
// more than one is open. Dragged by the heading or sideways they move; dragged
// up or down they scroll.
import { card } from "./elements.js";

/** @type {HTMLElement[]} */
const windows = [...document.querySelectorAll(".window")].map(
  (el) => /** @type {HTMLElement} */ (el),
);
/** the open ones, oldest first @type {HTMLElement[]} */
let open = [];
/** the ones you have put somewhere yourself @type {Set<HTMLElement>} */
const dragged = new Set();

const GAP = 12; // px
const USABLE = 220; // px of height a window needs to be worth having
const NARROW = 230; // px, the least width that is still easy to use
const FIELDS = "input, select, textarea"; // these use a drag themselves
const OVERLAY = 12; // px at the edge for a scroll bar drawn over the contents
const SLACK = 6; // px you can move and still be clicking

/** the part of the screen the windows share: what the card and header leave */
function freeArea() {
  const short = innerHeight < 480, // a phone on its side
    edge = short ? 8 : 16;
  const area = {
    x: edge,
    y: short ? edge : 56,
    w: innerWidth - 2 * edge,
    h: innerHeight - (short ? 2 * edge : 56 + 48),
  };
  if (!card.classList.contains("on")) return area;
  // offsets, not the drawn place: the card may still be sliding in
  if (card.offsetLeft > 200) area.w = card.offsetLeft - 2 * edge;
  else if (card.offsetTop > 200) area.h = card.offsetTop - area.y - edge;
  return area;
}

/**
 * Cut the biggest sizes down to a common limit until they add up to `total`.
 * @param {number[]} sizes
 * @param {number} total
 */
function fit(sizes, total) {
  let left = total,
    count = sizes.length,
    limit = Infinity;
  for (const s of [...sizes].sort((a, b) => a - b)) {
    if (s * count > left) {
      limit = left / count;
      break;
    }
    left -= s;
    count--;
  }
  return sizes.map((s) => Math.min(s, limit));
}

/** @typedef {{ el: HTMLElement, w: number, h: number }} Tile */
/**
 * Split the tiles into rows every possible way, and keep the one that has to
 * shrink them least.
 * @param {Tile[]} tiles
 * @param {{ w: number, h: number }} area
 */
function bestRows(tiles, area) {
  /** @type {{ tiles: Tile[], widths: number[], height: number }[]} */
  let best = [];
  let least = Infinity;
  for (let cuts = 0; cuts < 1 << (tiles.length - 1); cuts++) {
    /** @type {Tile[][]} */
    const rows = [[]];
    tiles.forEach((tile, i) => {
      rows[rows.length - 1].push(tile);
      if (cuts & (1 << i)) rows.push([]);
    });
    const heights = fit(
      rows.map((row) => Math.max(...row.map((t) => t.h))),
      area.h - GAP * (rows.length - 1),
    );
    let lost = 0;
    const laid = rows.map((row, r) => {
      const widths = fit(
        row.map((t) => t.w),
        area.w - GAP * (row.length - 1),
      );
      row.forEach((t, i) => {
        const w = widths[i],
          h = Math.min(t.h, heights[r]);
        // lost height counts for less, as a short window scrolls, until too
        // little of it is left to use
        const sliver = Math.max(0, Math.min(t.h, USABLE) - h);
        lost += 2 * (t.w - w) * t.h + (t.h - h + 10 * sliver) * w;
      });
      return { tiles: row, widths, height: heights[r] };
    });
    if (lost < least - 1) {
      least = lost;
      best = laid;
    }
  }
  return best;
}

/** its size with nothing holding it back @param {HTMLElement} el */
function measure(el) {
  el.style.width = el.style.maxHeight = "";
  return { el, w: el.offsetWidth, h: el.offsetHeight };
}

/** @param {HTMLElement} el @param {number} x @param {number} y */
function moveTo(el, x, y) {
  el.style.left = `${Math.round(x)}px`;
  el.style.top = `${Math.round(y)}px`;
}

function tile() {
  const loose = open.filter((el) => !dragged.has(el));
  if (!loose.length) return;
  // measuring lets a scrolled list grow, which would lose its place
  const scrolled = loose
    .flatMap((el) => [el, ...el.querySelectorAll("*")])
    .filter((el) => el.scrollTop > 0)
    .map((el) => ({ el, top: el.scrollTop }));
  const area = freeArea();
  const rows = bestRows(loose.map(measure), area);
  const used = rows.reduce((sum, r) => sum + r.height + GAP, -GAP);
  let y = area.y + (area.h - used) / 2;
  for (const row of rows) {
    const width = row.widths.reduce((sum, w) => sum + w + GAP, -GAP);
    let x = area.x + (area.w - width) / 2;
    // alone, the editor and the controls keep to the side, off the view
    if (loose.length === 1 && row.tiles[0].el.dataset.side)
      x = area.x + area.w - width;
    row.tiles.forEach(({ el }, i) => {
      el.style.width = `${row.widths[i]}px`;
      el.style.maxHeight = `${row.height}px`;
      moveTo(el, x, y + (row.height - el.offsetHeight) / 2);
      x += row.widths[i] + GAP;
    });
    y += row.height + GAP;
  }
  for (const { el, top } of scrolled) el.scrollTop = top;
}

/** @param {HTMLElement} a @param {HTMLElement} b */
function overlap(a, b) {
  const p = a.getBoundingClientRect(),
    q = b.getBoundingClientRect();
  return (
    p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom
  );
}

/** On a phone there is room for about three: close the oldest to make space. */
function makeRoom() {
  if (innerHeight >= 480) return;
  const room = Math.max(1, Math.floor((freeArea().w + GAP) / (NARROW + GAP)));
  // not the editor, which may hold something you typed, nor the newest
  const spare = open.slice(0, -1).filter((el) => el.id !== "editor");
  for (const el of spare.slice(0, Math.max(0, open.length - room)))
    el.hidden = true;
  open = open.filter((el) => !el.hidden);
}

/** a window or the card opened or closed */
function changed() {
  const before = open;
  open = before.filter((el) => !el.hidden);
  for (const el of windows) if (!el.hidden && !open.includes(el)) open.push(el);
  makeRoom();
  for (const el of dragged) if (el.hidden) dragged.delete(el);
  tile();
  // one you dragged stays put, unless opening another makes them overlap
  const opened = open.some((el) => !before.includes(el));
  const loose = open.filter((el) => !dragged.has(el));
  const covered =
    opened && [...dragged].some((el) => loose.some((o) => overlap(el, o)));
  if (covered) {
    dragged.clear();
    tile();
  }
}

/** keep a dragged window's top edge where it can be reached */
function keepOnScreen(
  /** @type {HTMLElement} */ el,
  /** @type {number} */ x,
  /** @type {number} */ y,
) {
  const w = el.offsetWidth;
  moveTo(
    el,
    Math.max(80 - w, Math.min(innerWidth - 80, x)),
    Math.max(0, Math.min(innerHeight - 40, y)),
  );
}

/** the scrolled parts of a window round `at`, innermost first
 * @param {Element} at @param {HTMLElement} el */
function scrollers(at, el) {
  const found = [];
  for (let p = /** @type {Element | null} */ (at); p; p = p.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(p);
    if (/auto|scroll/.test(overflowX + overflowY)) found.push(p);
    if (p === el) break;
  }
  return found;
}

/** @param {Element} part */
const canScroll = (part) =>
  part.scrollHeight > part.clientHeight + 1 &&
  !part.matches(FIELDS) &&
  /auto|scroll/.test(getComputedStyle(part).overflowY);

/** is the pointer on a scroll bar of `part`? @param {Element} part @param {PointerEvent} e */
function onScrollbar(part, e) {
  const box = part.getBoundingClientRect(),
    { clientWidth, clientHeight } = part,
    x = e.clientX - box.left - part.clientLeft,
    y = e.clientY - box.top - part.clientTop;
  // some browsers lay the bars over the contents, where they take no room
  const over = (/** @type {number} */ whole, /** @type {number} */ inner) =>
    whole - inner < 4 ? OVERLAY : 0;
  const right = clientWidth - over(box.width, clientWidth),
    bottom = clientHeight - over(box.height, clientHeight);
  return (
    (part.scrollHeight > clientHeight + 1 && x >= right) ||
    (part.scrollWidth > clientWidth + 1 && y >= bottom)
  );
}

/** a drag that began on a button should not press it as well @param {HTMLElement} el */
function swallowClick(el) {
  const stop = (/** @type {Event} */ e) => {
    e.stopPropagation();
    e.preventDefault();
  };
  el.addEventListener("click", stop, { capture: true, once: true });
  setTimeout(() => el.removeEventListener("click", stop, true));
}

/** @param {HTMLElement} el */
function draggable(el) {
  /**
   * What you hold: where you took it, inside the window and on the screen,
   * whether by the heading, and the part a drag up or down would scroll.
   * @type {{ x: number, y: number, fromX: number, fromY: number, grip: boolean,
   *   part: Element | undefined, top: number } | null}
   */
  let held = null;
  /** @type {"" | "move" | "scroll"} */
  let doing = "";
  el.addEventListener("pointerdown", (e) => {
    for (const other of windows) other.style.zIndex = other === el ? "8" : "";
    const at = /** @type {Element} */ (e.target),
      grip = Boolean(at.closest(".grip"));
    // a finger scrolls the window by itself, so it drags by the heading only
    if (e.button || !(e.pointerType === "mouse" || grip)) return;
    const parts = scrollers(at, el);
    if (at.closest(FIELDS) || parts.some((p) => onScrollbar(p, e))) return;
    const box = el.getBoundingClientRect(),
      // under the pointer, or else wherever this window's list is
      part = [...parts, ...el.querySelectorAll("*")].find(canScroll);
    held = {
      ...{ x: e.clientX - box.left, y: e.clientY - box.top },
      ...{ fromX: e.clientX, fromY: e.clientY },
      ...{ grip, part, top: part?.scrollTop ?? 0 },
    };
  });
  el.addEventListener("pointermove", (e) => {
    if (!held) return;
    const [dx, dy] = [e.clientX - held.fromX, e.clientY - held.fromY];
    if (!doing) {
      if (Math.hypot(dx, dy) < SLACK) return;
      const upright = Math.abs(dy) > Math.abs(dx);
      doing = held.part && upright && !held.grip ? "scroll" : "move";
      el.setPointerCapture(e.pointerId); // only now, so that clicks still work
      el.classList.add("dragging");
    }
    if (doing === "scroll" && held.part) held.part.scrollTop = held.top - dy;
    if (doing !== "move") return;
    dragged.add(el);
    keepOnScreen(el, e.clientX - held.x, e.clientY - held.y);
  });
  const drop = () => {
    if (doing) swallowClick(el);
    held = null;
    doing = "";
    el.classList.remove("dragging");
  };
  el.addEventListener("pointerup", drop);
  el.addEventListener("pointercancel", drop);
}

const watch = new MutationObserver(changed);
const grown = new ResizeObserver(tile);
for (const el of windows) {
  draggable(el);
  watch.observe(el, { attributeFilter: ["hidden"] });
  grown.observe(el);
}
watch.observe(card, { attributeFilter: ["class"] });
addEventListener("resize", () => {
  tile();
  for (const el of dragged) keepOnScreen(el, el.offsetLeft, el.offsetTop);
});
