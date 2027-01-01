// @ts-check
// Entry point: loads every file in order and runs the frame loop.
import "./core/config.js";
import "./core/state.js";
import "./core/renderer.js";
import "./ui/elements.js";
import "./world/light.js";
import "./world/clouds.js";
import "./world/materials.js";
import "./ui/compass.js";
import "./world/sky.js";
import "./world/items.js";
import { sun } from "./world/light.js";
import { catchUp, later } from "./core/later.js";
import { buildAll, loaded } from "./loading.js";
import { BUILDINGS, REDUCED_MOTION } from "./core/config.js";
import { cull, uploadAll } from "./world/cull.js";
import { turnWorlds } from "./world/place.js";
import { nearest, turned } from "./core/planets.js";
import { growGrass } from "./grass/blades.js";
import { groundsOf } from "./world/garden.js";
import { stepOn } from "./world/launch.js";
import { aimMark } from "./ui/teleport.js";
import "./grass/motes.js";
import "./player/physics.js";
import "./player/keyboard.js";
import "./player/mouse.js";
import "./player/touch.js";
import "./ui/aim.js";
import "./ui/card.js";
import "./ui/studypanel.js";
import "./view/panini.js";
import "./view/quality.js";
import "./ui/settings.js";
import { renderer, scene, camera } from "./core/renderer.js";
import { state } from "./core/state.js";
import { updateTrail } from "./grass/trail.js";
import { approach } from "./loop/approach.js";
import { placeCamera } from "./loop/camera.js";
import { updateHint } from "./loop/hud.js";
import { readInput } from "./loop/input.js";
import { updateScenery } from "./loop/scenery.js";
import { keys } from "./player/keyboard.js";
import { close } from "./ui/card.js";
import { keepGrades } from "./ui/study.js";
import { updateCompass } from "./ui/compass.js";
import { card } from "./ui/elements.js";
import { locked } from "./player/mouse.js";
import { target } from "./ui/aim.js";
import { carrying } from "./ui/carry.js";
import { postCam, postScene, renderTarget } from "./view/panini.js";
import { applySettings, drawn, watchSpeed } from "./view/quality.js";

import { hasPeers, movePeers, updatePeerTrails } from "./net/peers.js";
import { catStirs, drawCat } from "./world/cat.js";
import { movePlayer } from "./loop/movement.js";
import { currentTime, getMyId, send } from "./net/live.js";
import { player, stance } from "./player/physics.js";
import { buildNext, done, showFloors } from "./world/halls.js";
import { moveGhost } from "./ui/ghost.js";
import { moveSheets } from "./world/sheets.js";
import "./ui/editor.js";
import "./player/combat.js";
import "./ui/commands.js";
import "./ui/travel.js";
import { updateCatHelp } from "./ui/cat.js";
import { updateTips } from "./ui/tips.js";
import "./ui/tablist.js";
import "./player/guard.js";
import "./ui/feedback.js";
import "./ui/escape.js";
import "./ui/windows.js";
import { showDue } from "./ui/welcome.js"; // after windows.js, which gives it its place
import "./ui/fading.js";
import { covered } from "./ui/cardsview.js";
import { moveFeet } from "./player/feet.js";

// All of it is made behind the loading screen, the planet you are on first.
for (const job of groundsOf(0)) job();
const here = nearest(player.x, player.y, player.z).i;
if (here) while (done < here) buildNext();
for (let b = done; b < BUILDINGS; b++) later(buildNext);
for (let i = 1; i <= BUILDINGS; i++) for (const job of groundsOf(i)) later(job);
applySettings();

let last = 0;

// moving away puts the item down
/**
 * @param {{ forward: any; strafe: any; turn: any; tilt: any; }} input
 * @param {any} reading
 */
function putDownIfMoved(input, reading) {
  const moved =
    input.forward || input.strafe || input.turn || input.tilt || keys[" "];
  if (reading && performance.now() > state.grace && moved) close();
}

// Nothing casts a moving shadow but the players and what the wind moves, so the
// shadow map, the dearest thing to draw, is drawn less often while you stand still.
let shadowAt = -Infinity;
function refreshShadows(
  /** @type {number} */ now,
  /** @type {boolean} */ changed,
) {
  const moving =
      hasPeers() ||
      catStirs() ||
      (!state.flight && Math.hypot(player.vx, player.vz, player.vy) > 0.05),
    wait = moving ? 30 : 100;
  if (!changed && now - shadowAt < wait) return;
  shadowAt = now;
  sun.shadow.needsUpdate = true;
}

function draw() {
  renderer.setRenderTarget(renderTarget);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderer.render(postScene, postCam);
}

const REST_GAP = 1000; // ms between updates while nothing changes
const SETTLE = 5; // updates sent in a row once we stop, so that others see it
let lastSent = 0,
  lastKey = "",
  repeats = 0; // how often the last position was sent again
/** @type {Extract<import("../../types/protocol").ClientMessage, { type: "move" }> | null} */
let lastMove = null;
/**
 * At most 25 updates a second go to the server, whatever the frame rate, and
 * one a second while you stand still.
 * @param {number} now
 */
function sendState(now) {
  if (now - lastSent < 40) return; // a hidden tab's timer is 50 ms, give or take
  const { x, y, z, yaw, pitch } = player;
  const grounded = state.wasGrounded;
  const zoom = state.zoom;
  const sit = state.sitting?.high ?? 0;
  const on = stance.p.i,
    tilt = stance.q;
  // a new connection has a new id, and needs to hear where we are at once
  const key = [
    getMyId(),
    x,
    y,
    z,
    yaw,
    pitch,
    zoom,
    grounded,
    sit,
    on,
    tilt,
  ].join();
  const same = key === lastKey;
  if (same && repeats >= SETTLE && now - lastSent < REST_GAP) return;
  if (!same && repeats >= SETTLE && lastMove) {
    // after a rest, first say that we stood here until now, or the others
    // would draw this first step as spread over the whole rest
    repeats = 0;
    lastSent = now;
    send({ ...lastMove, t: now });
    return;
  }
  repeats = same ? repeats + 1 : 0;
  lastKey = key;
  lastSent = now;
  lastMove = {
    type: "move",
    x,
    y,
    z,
    yaw,
    pitch,
    zoom,
    grounded,
    sit,
    on,
    tilt,
    t: now,
  };
  send(lastMove);
}

/**
 * @param {number} dt
 */
function growTrails(dt) {
  if (drawn.grass <= 0) return;
  const on = state.wasGrounded && !state.tween;
  updateTrail(dt, on);
  updatePeerTrails(); // each player's own grounded flag decides
}

/** the planets to where they are by the shared clock */
turned.still = REDUCED_MOTION;
const turn = () => turnWorlds(REDUCED_MOTION ? 0 : currentTime());

let steppedAt = 0;
/** move the player on to this moment, by at most so many seconds
 * @param {number} now @param {number} most */
function advance(now, most) {
  turn();
  const reading = card.classList.contains("on"),
    input = readInput();
  let left = Math.max(0, Math.min(most, (now - (steppedAt || now)) / 1000));
  steppedAt = now;
  do {
    const dt = Math.min(0.05, left);
    // behind another screen, nobody is looking at a note to walk to
    movePlayer(covered() ? input : approach(input, reading, dt), dt);
    stepOn();
    left -= dt;
  } while (left > 1e-3);
  return { reading, input };
}

// Errors are left to surface: a swallowed error is what hid a NaN camera.
/**
 * @param {number} now
 */
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  if (last) watchSpeed(now - last);
  last = now;
  drawCat(now); // before you move, as you cannot walk through it
  const { reading, input } = advance(now, 0.05);
  putDownIfMoved(input, reading);
  placeCamera(reading, dt);
  moveGhost(dt);
  const moved = updateScenery(dt);
  showFloors(player.y, stance.p.i - 1);
  moveSheets(dt); // after showFloors
  cull(camera.position); // after showFloors
  growGrass(stance.p);
  aimMark(locked() && !reading && !carrying() && !target());
  updateCatHelp(reading);
  updateHint(reading);
  updateTips(dt);
  updateCompass();
  movePeers(dt);
  moveFeet();
  growTrails(dt);
  sendState(now);
  refreshShadows(now, catchUp(6) > 0 || moved);
  draw();
}

await buildAll();
keepGrades();
showDue();
turn();
placeCamera(false, 0);
updateScenery(0);
growGrass(stance.p);
// every shader at once, side by side, instead of one after the other
renderer.setRenderTarget(renderTarget);
await renderer.compileAsync(scene, camera);
renderer.setRenderTarget(null);
sun.shadow.needsUpdate = true;
uploadAll(scene, draw);
renderer.setAnimationLoop(frame);
addEventListener("palace:pause", () => renderer.setAnimationLoop(null));
addEventListener("palace:resume", () => renderer.setAnimationLoop(frame));
// the first frames are the slowest: drawn behind the first screen, or they would
// swallow its fade
await new Promise((drawn) =>
  requestAnimationFrame(() => requestAnimationFrame(drawn)),
);
loaded();

// A page nobody sees gets no animation frames: a hidden tab, but also a window
// that is covered or on another desktop, which may still count as visible. The
// player has to go on all the same, or blows would pile up and all act at once on
// your return. Browsers slow the timers of such a page too, but not a worker's:
// its messages wake this page 20 times a second. Without a frame for a while, each
// one runs the same movement and sends the position. Nothing is drawn.
const UNSEEN = 250; // ms without a frame
function unseenStep() {
  const now = performance.now();
  if (!document.hidden && now - last < UNSEEN) return;
  if (now - steppedAt < 25) return; // messages that queued up behind a slow frame
  advance(now, 1);
  sendState(now);
}
const tickerSource = "setInterval(() => postMessage(0), 50)";
const ticker = new Worker(
  URL.createObjectURL(new Blob([tickerSource], { type: "text/javascript" })),
);
ticker.onmessage = unseenStep;
