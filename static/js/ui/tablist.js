// @ts-check
// The player list: hold Tab, like in Minecraft.
import { select } from "../core/config.js";
import { myName, pingMs } from "../net/live.js";
import { peerList } from "../net/peers.js";
import { deviceIcon, myDevice } from "./devices.js";

const panel = select("#tablist");

const ping = (/** @type {unknown} */ ms) =>
  Number.isFinite(ms) ? `${ms} ms` : "-";

/**
 * @param {string | Node} name
 * @param {any} ms
 * @param {string} device
 */
function line(name, ms, device) {
  const row = document.createElement("div");
  const label = document.createElement("span");
  label.append(deviceIcon(device ?? "desktop"));
  const time = document.createElement("span");
  label.append(name);
  time.textContent = ping(ms);
  time.className = "ping";
  row.append(label, time);
  return row;
}

function render() {
  const others = peerList().sort((a, b) => a.name.localeCompare(b.name));
  const title = document.createElement("b");
  title.textContent = `players online: ${others.length + 1}`;
  const rows = [
    line(`${myName()} (you)`, pingMs(), myDevice()),
    ...others.map((peer) => line(peer.name, peer.ping, peer.device)),
  ];
  panel.replaceChildren(title, ...rows);
}

let refresh = 0;

function show() {
  render();
  panel.hidden = false;
  clearInterval(refresh);
  refresh = setInterval(render, 1000); // pings change while it is open
}
function hide() {
  panel.hidden = true;
  clearInterval(refresh);
}
// the players button on a touch screen
export const toggleTablist = () => (panel.hidden ? show() : hide());

addEventListener("keydown", (e) => {
  if (
    e.key !== "Tab" ||
    /** @type {Element | null} */ (e.target)?.closest?.(
      "input, textarea, select",
    )
  )
    return;
  e.preventDefault(); // keep the browser from moving focus
  if (panel.hidden) show();
});
addEventListener("keyup", (e) => {
  if (e.key === "Tab") hide();
});
addEventListener("blur", hide);
