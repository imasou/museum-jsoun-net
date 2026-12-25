// @ts-check
// The live connection: names, other people, saved edits and the shared clock.
import { scene } from "../core/renderer.js";
import { myDevice } from "../ui/devices.js";
import { player } from "../player/physics.js";
import { select } from "../core/config.js";
import { addPeer, peerCount, peerIds, removePeer } from "./peers.js";
import { state } from "../core/state.js";
import { handleE2EMessage, setMyId } from "./e2e.js";
import { reconcile } from "./prediction.js";

/**
 * @type {WebSocket}
 */
let socket;
let from = 0; // the clock offset (ms) when the last change arrived
let goal = 0; // where it is heading
let changedAt = 0; // performance.now() of that change
let connected = false; // set true after welcome received
const CYCLE_MS = 1200 * 1000; // a whole day and night

// The way round the day that is shorter, in ms.
const shortest = (/** @type {number} */ gap) => {
  const wrapped = gap % CYCLE_MS;
  if (wrapped > CYCLE_MS / 2) return wrapped - CYCLE_MS;
  return wrapped < -CYCLE_MS / 2 ? wrapped + CYCLE_MS : wrapped;
};

// The shared clock never jumps. A new value is eased in along the shorter way
// round the day, by elapsed time, so slow frames cannot make it skip.
function clockOffset() {
  const t = (performance.now() - changedAt) / 1000;
  return from + shortest(goal - from) * (1 - Math.exp(-1.5 * t));
}

/**
 * @param {number} newGoal
 */
function steerClock(newGoal) {
  from = clockOffset();
  goal = newGoal;
  changedAt = performance.now();
}

export const serverSeconds = () => (Date.now() + clockOffset()) / 1000;
export const currentTime = serverSeconds;
export const isConnected = () => connected;

// no server: only this window's clock changes
export const setManualTime = (/** @type {number} */ sec) =>
  steerClock(sec * 1000 - Date.now());

// change the username: kept in this browser and told to the server
let current = "guest";
export const myName = () => current;

/**
 * @param {string} name
 */
export function setName(name) {
  const clean = name.trim().slice(0, 20) || "guest";
  current = clean;
  localStorage.setItem("palace-name", clean);
  send({ type: "name", name: clean, device: myDevice() });
}

/** @param {import("../../../types/protocol").ClientMessage} message */
export function send(message) {
  if (socket?.readyState !== WebSocket.OPEN) return false;
  socket.send(JSON.stringify(message));
  return true;
}

// come back to the same spot after the palace is rebuilt
/** back from a reload after a saved edit, or from a lost connection: stay where we were */
let returning = false;
function reload() {
  sessionStorage.setItem("palace-spot", JSON.stringify(player));
  location.reload();
}

// The server tells us how hard we were shoved or hit; our own physics, with
// its friction and gravity, then carries it out, so it looks like real motion.
/** @param {{ vx: number, vz: number, vy: number, replace: boolean }} push */
function applyPush({ vx, vz, vy, replace }) {
  if (replace) {
    // a hit, as in Minecraft 1.7: halve what you had, add the knockback, and
    // the upward speed may not pass the knockback's own
    player.vx = player.vx / 2 + vx;
    player.vz = player.vz / 2 + vz;
    player.vy = Math.min(player.vy / 2 + vy, vy);
    state.wasGrounded = false;
    return;
  }
  player.vx += vx;
  player.vz += vz;
}

const note = (/** @type {string} */ message) =>
  dispatchEvent(
    new CustomEvent("palace:chat", { detail: { name: "system", message } }),
  );

/**
 * @type {number | null}
 */
let myId = null;

// who was hit, or that our own hit landed: the screen effects listen for it
/**
 * @param {{ type: any; id: any; }} message
 */
function announce(message) {
  dispatchEvent(
    new CustomEvent(`palace:${message.type}`, { detail: message.id }),
  );
}

export const getMyId = () => myId;

// messages that only set a value or tell the screen something
/** @param {import("../../../types/protocol").ServerMessage} message */
function simple(message) {
  if (message.type === "hurt") announce(message);
  else if (message.type === "pong")
    myPing = Math.round(performance.now() - message.t);
  else if (message.type === "push") applyPush(message);
  else if (message.type === "e2e_key" || message.type === "e2e_chat")
    handleE2EMessage(message);
  else if (message.type === "reconciled") reconcile(message, message.seq);
  else return false;
  return true;
}

/** @param {import("../../../types/protocol").ServerMessage} message */
function receive(message) {
  if (simple(message)) return;
  if (message.type === "welcome") {
    if (message.you && message.you.id) {
      myId = message.you.id;
      setMyId(message.you.id);
    }
    steerClock(message.now - Date.now()); // includes any time command
    connected = true;
    note(`${myName()} joined`); // so you see your own arrival too
    if (message.you && !returning) {
      // the server picks where we appear: take only the position and facing
      const you = message.you;
      Object.assign(player, {
        x: you.x,
        y: you.y,
        z: you.z,
        yaw: you.yaw,
        pitch: you.pitch,
      });
    }
    returning = true; // if the connection drops, the next welcome moves nobody
    if (message.others) {
      const here = new Set(message.others.map((p) => p.id));
      for (const id of peerIds()) if (!here.has(id)) removePeer(scene, id);
      for (const p of message.others) {
        if (p.publicKey) {
          handleE2EMessage({ type: "e2e_key", from: p.id, key: p.publicKey });
        }
        addPeer(scene, p);
      }
    }
  }
  if (message.type === "move") addPeer(scene, message);

  if (message.type === "leave") removePeer(scene, message.id);
  if (message.type === "join") {
    // only someone arriving now: the people already here send nothing
    note(`${message.name} joined`);
  }
  if (message.type === "time") {
    steerClock(message.now - Date.now()); // everyone, and anyone who joins later
    if (message.by) {
      dispatchEvent(
        new CustomEvent("palace:chat", {
          detail: { name: "system", message: `time set by ${message.by}` },
        }),
      );
    }
  }
  // plaintext chat removed; E2E only
  if (message.type === "changed") reload();
  if (message.type === "refused") {
    dispatchEvent(
      new CustomEvent("palace:refused", { detail: { keySet: message.keySet } }),
    );
    const why = "not saved: check the key or the limits";
    select("#edit-note").textContent = why;
    select("#rooms-note").textContent = why;
  }
}

// Leaving the page (a link, or back and forward) must close the connection:
// a page kept for the back button is frozen, not closed, and would stay in
// the world as a motionless figure. Coming back reconnects.
let leaving = false;
addEventListener("pagehide", () => {
  leaving = true;
  socket?.close(1000, "leaving");
});
addEventListener("pageshow", (e) => {
  if (!e.persisted || !leaving) return;
  leaving = false;
  connect(current);
});

/**
 * @param {string} name
 */
function connect(name) {
  socket = new WebSocket(
    `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/api/live`,
  );
  socket.addEventListener("open", () => {
    console.info("[live] WebSocket connected");
    send({ type: "name", name, device: myDevice() });
  });
  socket.addEventListener("message", (event) => {
    try {
      receive(JSON.parse(event.data));
    } catch (e) {
      console.error("[live] message parse error:", e);
    }
  });
  socket.addEventListener("error", (e) => {
    console.error("[live] WebSocket error:", e);
  });
  socket.addEventListener("close", (e) => {
    console.warn("[live] WebSocket closed:", e.code, e.reason);
    connected = false;
    if (!leaving) setTimeout(() => connect(current), 3000);
  });
}

/**
 * @type {number | null}
 */
let myPing = null;
export const pingMs = () => myPing;

// time a round trip every two seconds; the answer arrives as "pong"
function measurePing() {
  send({ type: "ping", t: performance.now(), ms: myPing });
}

// Positions go out from main.js, with the step number and the clock; this
// only keeps the label current. (It used to send a second, bare position 50
// times a second as well, which doubled the traffic and made every other
// update arrive out of step.)
function tick() {
  const live = socket?.readyState === WebSocket.OPEN;
  select("#online").textContent = live
    ? `online: ${peerCount() + 1}`
    : "offline (no server)";
}

function start() {
  const spot = sessionStorage.getItem("palace-spot");
  if (spot) {
    Object.assign(player, JSON.parse(spot));
    returning = true;
  }
  sessionStorage.removeItem("palace-spot");
  // ?name=bob joins as bob without saving it, so two windows can differ
  const asked = new URLSearchParams(location.search).get("name");
  /** @type {string | null} */
  let name = asked?.slice(0, 20) || localStorage.getItem("palace-name");
  const form = /** @type {HTMLFormElement} */ (select("#join"));
  const join = () => {
    current = name ?? "guest";
    form.hidden = true;
    connect(current);
    setInterval(tick, 500);
    setInterval(measurePing, 2000);
  };
  if (name) return join();
  form.hidden = false;
  form.addEventListener("keydown", (e) => e.stopPropagation());
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    name =
      /** @type {any} */ (form.elements).username.value.trim().slice(0, 20) ||
      "guest";
    localStorage.setItem("palace-name", String(name));
    join();
  });
}

start();

// which build is running: public/version.txt is written by build.py
fetch("/version.txt", { cache: "no-store" })
  .then((r) => (r.ok ? r.text() : ""))
  .then((text) => {
    const built = text.trim();
    if (!built) return;
    console.info(`[palace] build ${built}`);
    select("#online").title = `build ${built}`;
  })
  .catch(() => {});
