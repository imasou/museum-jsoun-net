// The player list: hold Tab, like in Minecraft.
import { select } from "../core/config.js";
import { myName, pingMs } from "../net/live.js";
import { peerList } from "../net/peers.js";

const panel = select("#tablist");

const ping = (ms) => (Number.isFinite(ms) ? `${ms} ms` : "-");

function line(name, ms) {
  const row = document.createElement("div");
  const label = document.createElement("span");
  const time = document.createElement("span");
  label.textContent = name;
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
    line(`${myName()} (you)`, pingMs()),
    ...others.map((peer) => line(peer.name, peer.ping)),
  ];
  panel.replaceChildren(title, ...rows);
}

let refresh = 0;

addEventListener("keydown", (e) => {
  if (e.key !== "Tab" || e.target.closest?.("input, textarea, select")) return;
  e.preventDefault(); // keep the browser from moving focus
  if (!panel.hidden) return;
  render();
  panel.hidden = false;
  refresh = setInterval(render, 1000); // pings change while it is open
});
addEventListener("keyup", (e) => {
  if (e.key !== "Tab") return;
  panel.hidden = true;
  clearInterval(refresh);
});
addEventListener("blur", () => {
  panel.hidden = true;
  clearInterval(refresh);
});
