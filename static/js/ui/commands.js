// @ts-check
// The command line: press / (or t) to type a command or chat, /help lists them.
import { START, select } from "../core/config.js";
import { GPU, onWebGPU } from "../core/renderer.js";
import { ROOMS } from "../../data.js";
import { peerIds, peerList, peerName, peerNames } from "../net/peers.js";
import {
  currentTime,
  isConnected,
  myName,
  send,
  setManualTime,
  setName,
} from "../net/live.js";
import { player, roomOf } from "../player/physics.js";
import { loci } from "../world/halls.js";
import { chatLines, record } from "../net/chatlog.js";
import { open } from "./card.js";

const box = select("#cmd");
const log = select("#cmd-log");
const scroll = select("#cmd-scroll");
const input = /** @type {HTMLInputElement} */ (select("#cmd-in"));
/**
 * @type {any[]}
 */
const history = [];
let hideTimer = 0;

/**
 * @param {string} line
 * @param {string | undefined} [cls]
 */
function say(line, cls) {
  const div = Object.assign(document.createElement("div"), {
    textContent: line,
  });
  if (cls) div.className = cls;
  log.append(div);
  while (log.children.length > 8) log.firstChild?.remove();
  box.classList.add("show");
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => box.classList.remove("show"), 8000);
}

const key = () => localStorage.getItem("palace-key") ?? "";

/**
 * @param {string} words
 */
function find(words) {
  const want = words.toLowerCase();
  const room = ROOMS.findIndex((/** @type {{ name: string; }} */ r) =>
    r.name.toLowerCase().includes(want),
  );
  const item = loci.find((l) => l.title.toLowerCase().includes(want));
  return { room, item };
}

/**
 * @param {any} words
 */
function tp(words) {
  const { room, item } = find(words);
  const target = item ?? loci.find((l) => l.roomIndex === room);
  if (!words || !target) return say("usage: tp <floor or item>");
  open(target, true);
  say(`going to ${target.title}`);
}

// the day is 20 minutes: noon at 0, sunset 5 minutes in, midnight at 10
const PHASES = { noon: 0, sunset: 300, midnight: 600, sunrise: 900 };

/**
 * @param {string} arg
 */
function parseTime(arg) {
  if (arg in PHASES) return PHASES[/** @type {keyof typeof PHASES} */ (arg)];
  const m = arg.match(/^(\d+)(?::(\d{1,2}))?$/);
  if (!m) return null;
  return arg.includes(":")
    ? Number(m[1]) * 3600 + Number(m[2]) * 60
    : Number(arg);
}

/**
 * @param {any} arg
 */
function setTimeArg(arg) {
  const sec = parseTime(arg);
  if (sec === null)
    return say("usage: time noon|sunset|midnight|sunrise|<seconds>");
  const k = key();
  if (!k) return say("need edit key: /key <password>");
  if (isConnected()) send({ type: "time", sec, key: k });
  else setManualTime(sec); // no server: only this window changes
  say(`time set to ${arg}`);
}

/**
 * @param {string} words
 */
function time(words) {
  const arg = words.trim();
  if (arg) return setTimeArg(arg);
  const t = currentTime() % 1200;
  const night = t >= 300 && t < 900;
  const next = (t < 600 ? 600 : 1200) - t;
  const mins = `${Math.floor(next / 60)}m ${Math.floor(next % 60)}s`;
  say(
    `${night ? "night" : "day"}; ${t < 600 ? "midnight" : "noon"} in ${mins}`,
  );
}

/**
 * @param {string} words
 */
function settime(words) {
  const arg = words.trim();
  if (!arg) return say("usage: settime <seconds or hh:mm>");
  setTimeArg(arg);
}

function renderer_() {
  const backend = onWebGPU ? "WebGPU" : "WebGL 2";
  say(`drawing with ${backend}${GPU ? " (node shaders)" : ""}`);
}

/**
 * @param {{ split: (arg0: string) => { (): any; new (): any; map: { (arg0: (s: any) => any): [any, any, any]; new (): any; }; }; }} words
 */
function addItem(words) {
  const [title, shape, color] = words
    .split("|")
    .map((/** @type {string} */ s) => s.trim());
  if (!title) return say("usage: add <title> | <shape> | <#colour>");
  const locus = { title, shape, color, image: "", recall: "" };
  const room = Math.max(0, roomOf());
  send({ type: "edit", key: key(), room, index: -1, locus });
  say(`adding "${title}" to ${ROOMS[room].name}...`);
}

// from the floor you are on: its module, or its week
/**
 * @param {import("../../../types/protocol").RoomOp} op
 * @param {string} words
 */
function roomOp(op, words) {
  const room = Math.max(0, roomOf());
  send({ type: "room", op, key: key(), room, name: words });
  say(`${op}...`);
}

const COMMANDS = {
  help: () => say(`commands: ${Object.keys(COMMANDS).join(" ")}`),
  key: (/** @type {string} */ w) =>
    w
      ? (localStorage.setItem("palace-key", w), say("edit key saved"))
      : say(key() ? "an edit key is saved" : "usage: key <edit key>"),
  name: (/** @type {string} */ w) =>
    w
      ? (setName(w), say(`you are ${w.slice(0, 20)}`))
      : say("usage: name <username>"),
  who: () =>
    say(
      `online: you${peerNames()
        .map((n) => `, ${n}`)
        .join("")}`,
    ),
  tp,
  home: () => (Object.assign(player, START), say("back at the start")),
  time,
  settime,

  renderer: renderer_,
  add: addItem,
  newmodule: (/** @type {string} */ w) => roomOp("module", w),
  newweek: (/** @type {string} */ w) => roomOp("week", w),
  renamemodule: (/** @type {string} */ w) => roomOp("renamemodule", w),
  renameweek: (/** @type {string} */ w) => roomOp("renameweek", w),
  delweek: () => roomOp("removeweek", ""),
  clear: () => log.replaceChildren(),
  fingerprint: showFingerprint,
};

// compare this code with the other person's, out loud, to rule out a swapped key
/**
 * @param {string} name
 */
async function showFingerprint(name) {
  const person = peerList().find(
    (p) => p.name.toLowerCase() === name.toLowerCase(),
  );
  if (!person) return say("usage: fingerprint <player's exact name>");
  const { fingerprint } = await import("../net/e2e.js");
  const code = await fingerprint(person.id);
  say(code ? `${person.name}: ${code}` : "no key from them yet");
}

/**
 * @param {string} line
 */
function run(line) {
  if (!line.startsWith("/")) return chat(line);
  const [name, ...rest] = line.replace(/^\//, "").trim().split(/\s+/);
  const command =
    /** @type {Record<string, ((rest: string) => void) | undefined>} */ (
      /** @type {unknown} */ (COMMANDS)
    )[name.toLowerCase()];
  if (command) command(rest.join(" "));
  else say(`unknown command: ${name} (try help)`);
}

/**
 * @param {string} message
 */
async function chat(message) {
  const text = message.trim();
  if (!text) return;
  const { sendE2EChat } = await import("../net/e2e.js");
  const wanted = peerIds().length;
  const sent = await sendE2EChat(text);
  record(myName(), text);
  say(`${myName()}: ${text}`, "chat");
  if (sent < wanted)
    say(`reached ${sent} of ${wanted}: secure channel still opening`);
}

// older chat, shown only while the input is open, so it never pops up as new
function showScrollback() {
  const rows = chatLines()
    .slice(-12)
    .map(({ name, text }) =>
      Object.assign(document.createElement("div"), {
        textContent: `${name}: ${text}`,
      }),
    );
  scroll.replaceChildren(...rows);
}

function close() {
  box.classList.remove("typing");
  input.value = "";
  input.blur();
}

input.addEventListener("keydown", (e) => {
  e.stopPropagation();
  if (e.key === "Escape") close();
  if (e.key === "ArrowUp" && history.length) input.value = history.at(-1);
  if (e.key !== "Enter" || !input.value.trim()) return;
  history.push(input.value);
  run(input.value);
  close();
});
addEventListener("palace:refused", (e) =>
  say(
    e.detail?.keySet === false
      ? "refused: the server has no EDIT_KEY (add it as a runtime secret)"
      : "refused: wrong key, or a limit was reached",
  ),
);
addEventListener("palace:chat", (e) => {
  const { name, message } = e.detail;
  say(`${name}: ${message}`, "chat");
});
addEventListener("palace:e2e_chat", (e) => {
  const { from, message } = e.detail;
  record(peerName(from), message);
  say(`${peerName(from)}: ${message}`, "chat");
});
// Opens on keydown and swallows the key: on keyup the browser has already
// seen "/" (Firefox quick find) or "'" and may have grabbed the next keys.
export function openChat(start = "") {
  showScrollback();
  box.classList.add("show", "typing");
  input.value = start;
  input.focus();
}
// a touch keyboard closes without an Escape key: closing it closes the line
input.addEventListener("blur", () => {
  if (document.body.classList.contains("touch")) setTimeout(close, 100);
});
addEventListener("keydown", (e) => {
  if (e.key !== "/" && e.key !== "t" && e.key !== "'") return;
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (
    /** @type {Element | null} */ (e.target)?.closest?.(
      "input, textarea, select",
    )
  )
    return;
  e.preventDefault();
  openChat(e.key === "/" ? "/" : ""); // "/" starts a command, t starts chat
});
