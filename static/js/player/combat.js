// @ts-check
// Right click hits the player in front of you; the server decides. A click is
// one swing. Holding it keeps swinging after a short wait, and a hit lands
// again the moment the other player's half second of protection ends, so
// holding is as fast as it gets.
import { send } from "../net/live.js";
import { holdSword, swing } from "../ui/feedback.js";
import { canvas, locked } from "./mouse.js";
import { player } from "./physics.js";

const HOLD_AFTER = 250; // milliseconds before a press counts as holding
const REPEAT = 50; // then as often as the server will look
let wait = 0;
let timer = 0;
let touching = false; // the hit button on a touch screen is held

function strike() {
  if (!locked() && !touching) return stop();
  // where you were looking when you swung: the server checks the hit against
  // this, not against wherever your last position update had you looking
  send({ type: "hit", yaw: player.yaw, pitch: player.pitch });
  return undefined;
}

function stop() {
  clearTimeout(wait);
  clearInterval(timer);
  wait = 0;
  timer = 0;
  holdSword(false);
}

function hold() {
  holdSword(true); // the sword stays shown, no animation, until release
  strike();
  timer = setInterval(strike, REPEAT);
}

function press() {
  stop();
  strike();
  swing(); // shown for every swing, not only the ones that land
  wait = setTimeout(hold, HOLD_AFTER);
}

// the touch screen's hit button: the same press, hold and release
export function pressHit() {
  touching = true;
  press();
}
export function releaseHit() {
  touching = false;
  stop();
}

canvas.addEventListener("contextmenu", (e) => e.preventDefault());
canvas.addEventListener("mousedown", (e) => {
  if (e.button === 2 && locked()) press();
});
addEventListener("mouseup", (e) => {
  if (e.button === 2) stop();
});
addEventListener("blur", stop);
document.addEventListener("pointerlockchange", () => {
  if (!locked()) stop();
});
