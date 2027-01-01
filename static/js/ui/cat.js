// @ts-check
// What you can do with the cat, and how the page tells you: f or the feed button
// puts food down where you look, and a blow that meets the cat is a push.
import {
  FEED_GAP,
  PLANET,
  mealSpot,
  onPlan,
  pushWay,
} from "../core/cat-plan.js";
import { IS_TOUCH, select } from "../core/config.js";
import { state } from "../core/state.js";
import { cat } from "../net/cat.js";
import { send } from "../net/live.js";
import { player, stance } from "../player/physics.js";
import { catSpot } from "../world/cat.js";

const NEAR = 9; // metres: close enough to be told about it
const mark = select("#hitmark"),
  button = select("#feed");
let fedAt = -Infinity,
  canFeed = false,
  canPush = false,
  near = false;

/** once a frame @param {boolean} reading */
export function updateCatHelp(reading) {
  const at = /** @type {import("../core/planets.js").Vec} */ ([
      ...[player.x, player.y, player.z],
    ]),
    spot = catSpot(),
    free = spot && stance.p === PLANET && !reading && !state.flight;
  near = canPush = canFeed = false;
  if (spot && free) {
    const [x, z] = onPlan(at);
    near = Math.hypot(x - spot[0], z - spot[1]) < NEAR;
    canPush = pushWay(at, stance.q, player.yaw, spot) !== null;
    canFeed =
      performance.now() - fedAt > FEED_GAP &&
      mealSpot(at, stance.q, player.yaw) !== null;
  }
  mark.classList.toggle("cat", canPush);
  if (button.hidden === canFeed) button.hidden = !canFeed;
}
export const catNear = () => near;

/** the hint line beside the cat or in its garden, or "" */
export function catHint() {
  if (canPush && cat.doing === "fallen") return "it gets up by itself";
  const push = IS_TOUCH
      ? "the sword button pushes it"
      : "right click to push it",
    feed = IS_TOUCH ? "" : "f to feed the cat";
  if (!canPush) return canFeed ? feed : "";
  const first = cat.doing === "asleep" ? "asleep" : canFeed ? feed : "";
  return first ? `${first} · ${push}` : push;
}

function feed() {
  if (canFeed && send({ type: "feed", yaw: player.yaw }))
    fedAt = performance.now();
}
button.onclick = feed;
addEventListener("keydown", (e) => {
  const at = /** @type {Element | null} */ (e.target);
  if (e.key.toLowerCase() !== "f" || e.repeat) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (!at?.closest?.("input, textarea, select")) feed();
});
