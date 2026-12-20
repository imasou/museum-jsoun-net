// @ts-check
// The item card and travel between items.
import { inspect, player, roomOf, wrap } from "../player/physics.js";
import { EYE_HEIGHT, REDUCED_MOTION, select } from "../core/config.js";
import { card, fade, panel } from "./elements.js";
import { state } from "../core/state.js";
import { lockIn, unlock } from "../player/mouse.js";
import { loci } from "../world/halls.js";

// ---- maths: $…$ inline and $$…$$ on its own line, drawn by KaTeX ----------------------
/**
 * Fill an element with text whose maths is typeset. Card text comes from
 * anyone with the edit key, so the plain parts go in as text nodes and KaTeX
 * gets trust: false (no links, no raw HTML).
 * @param {Element} element
 * @param {string} text
 */
function typeset(element, text) {
  const tex = globalThis.katex;
  if (!tex) return void (element.textContent = text);
  const parts = text.split(/(\$\$[^$]+\$\$|\$[^$]+\$)/);
  element.replaceChildren(
    ...parts.map((part, i) => {
      if (i % 2 === 0) return document.createTextNode(part);
      const display = part.startsWith("$$");
      const span = document.createElement(display ? "div" : "span");
      const source = part.slice(display ? 2 : 1, display ? -2 : -1);
      tex.render(source, span, {
        displayMode: display,
        throwOnError: false,
        trust: false,
      });
      return span;
    }),
  );
}

// ---- card, travel --------------------------------------------------------------------
/**
 * @param {any} l
 */
function go(l) {
  if (l.roomIndex !== roomOf() || REDUCED_MOTION) {
    fade.classList.add("on");
    setTimeout(() => {
      Object.assign(player, {
        x: l.sx,
        z: l.sz,
        y: l.lvl,
        yaw: l.yaw,
        pitch: 0,
        vx: 0,
        vz: 0,
        vy: 0,
      });
      state.tween = null;
      fade.classList.remove("on");
    }, 230);
    return;
  }
  state.tween = {
    t: 0,
    x: player.x,
    z: player.z,
    yaw: player.yaw,
    pitch: player.pitch,
    dy: wrap(l.yaw - player.yaw),
    tp: 0,
    b: l,
  };
}
/**
 * @param {{ room: any; k: any; of: any; title: any; image: any; recall: any; roomIndex: number; }} l
 * @param {boolean} travel
 */
export function open(l, travel) {
  const was = card.classList.contains("on");
  state.current = l;
  select("#c-meta").textContent = `${l.room} · ${l.k}/${l.of}`;
  typeset(select("#c-title"), l.title);
  select("#c-image").textContent = l.image ?? "";
  typeset(select("#c-recall"), l.recall);
  card.classList.add("on");
  state.grace = performance.now() + 500;
  unlock(); // free the cursor so the card's buttons can be clicked
  if (!was)
    Object.assign(inspect, {
      x: player.x,
      y: player.y + EYE_HEIGHT + state.stepOff,
      z: player.z,
      yaw: player.yaw,
      pitch: player.pitch,
    });
  if (travel && l.roomIndex !== roomOf()) go(l);
}
export function close() {
  card.classList.remove("on");
  if (state.wantLock) lockIn();
}
/**
 * @param {number} d
 */
export function nav(d) {
  open(
    loci[
      (state.current
        ? state.current.i + d + loci.length
        : d > 0
          ? 0
          : loci.length - 1) % loci.length
    ],
    true,
  );
}
select("#next").onclick = () => nav(1);
select("#prev").onclick = () => nav(-1);
select("#close").onclick = close;
select("#open-settings").onclick = () => {
  unlock();
  panel.hidden = false;
};
select("#close-settings").onclick = () => {
  panel.hidden = true;
  if (state.wantLock) lockIn();
};
