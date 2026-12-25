// @ts-check
// Entry point: loads every file in order and runs the frame loop.
import "./core/config.js";
import "./core/state.js";
import "./core/renderer.js";
import "./ui/elements.js";
import "./world/light.js";
import "./world/clouds.js";
import "./world/materials.js";
import "./world/shafts.js";
import "./ui/compass.js";
import "./world/sky.js";
import "./world/items.js";
import "./world/halls.js";
import "./world/course.js";
import { drawCloudMap } from "./world/cloudmap.js";
import "./grass/mask.js";
import "./grass/trail.js";
import "./grass/blades.js";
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
import "./world/daynight.js";
import { GPU, renderer, scene, camera } from "./core/renderer.js";
import { state } from "./core/state.js";
import { updateTrail } from "./grass/trail.js";
import { placeCamera } from "./loop/camera.js";
import { updateHint } from "./loop/hud.js";
import { readInput } from "./loop/input.js";
import { updateScenery } from "./loop/scenery.js";
import { keys } from "./player/keyboard.js";
import { close } from "./ui/card.js";
import { updateCompass } from "./ui/compass.js";
import { card } from "./ui/elements.js";
import { postCam, postScene, renderTarget } from "./view/panini.js";
import { drawn, watchSpeed } from "./view/quality.js";

import { movePeers, updatePeerTrails } from "./net/peers.js";
import { predict } from "./net/prediction.js";
import { getMyId, send } from "./net/live.js";
import { player, roomOf } from "./player/physics.js";
import { showFloors } from "./world/halls.js";
import { moveGhost } from "./ui/ghost.js";
import "./ui/editor.js";
import "./player/combat.js";
import "./ui/commands.js";
import "./ui/tablist.js";
import "./player/guard.js";
import "./ui/feedback.js";
import "./ui/escape.js";
import "./ui/windows.js";
import "./ui/fading.js";
import { moveFeet } from "./player/feet.js";

// the node (TSL) shaders only exist in the WebGPU build of Three.js, so they load only there
const gpu = GPU ? await import("./gpu/nodes.js") : null;
gpu?.useNodeShaders();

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

function draw() {
  if (gpu) return gpu.drawWide();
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
 * @param {number} seq
 */
function sendState(now, seq) {
  if (now - lastSent < 40) return; // a hidden tab's timer is 50 ms, give or take
  const { x, y, z, yaw, pitch } = player;
  const grounded = state.wasGrounded;
  const zoom = state.zoom;
  // a new connection has a new id, and needs to hear where we are at once
  const key = [getMyId(), x, y, z, yaw, pitch, zoom, grounded].join();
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
    seq,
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
  updatePeerTrails(dt); // each player's own grounded flag decides
}

// Errors are left to surface: a swallowed error is what hid a NaN camera.
/**
 * @param {number} now
 */
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  if (last) watchSpeed(now - last);
  last = now;
  const reading = card.classList.contains("on");
  const input = readInput();
  const seq = predict(input, dt); // client-side prediction
  putDownIfMoved(input, reading);
  placeCamera(reading, dt);
  moveGhost(dt);
  updateScenery();
  showFloors(player.y, roomOf() >= 0);
  gpu?.syncNodes(); // the node shaders read the same sky and clock
  drawCloudMap(now);
  updateHint(reading);
  updateCompass();
  movePeers(dt);
  moveFeet();
  growTrails(dt);
  sendState(now, seq);
  draw();
}

await gpu?.warmUp();
renderer.setAnimationLoop(frame);

// A hidden tab gets no animation frames and the browser slows its timers to
// about one a second, so the player would freeze and jump for everyone else.
// A worker's timer is not slowed, and its messages wake this page 20 times a
// second: while hidden, each one runs the same movement and sends the
// position. Nothing is drawn.
let hiddenAt = 0;
function hiddenStep() {
  if (!document.hidden) return void (hiddenAt = 0);
  const now = performance.now();
  let left = Math.min(1, (now - (hiddenAt || now)) / 1000);
  hiddenAt = now;
  let seq = 0;
  while (left > 1e-3) {
    const dt = Math.min(0.05, left);
    seq = predict(readInput(), dt);
    left -= dt;
  }
  if (seq) sendState(now, seq);
}
const tickerSource = "setInterval(() => postMessage(0), 50)";
const ticker = new Worker(
  URL.createObjectURL(new Blob([tickerSource], { type: "text/javascript" })),
);
ticker.onmessage = hiddenStep;
