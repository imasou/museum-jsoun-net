// The player list: hold Tab, like in Minecraft.
import { select } from "../core/config.js";
import { myName } from "../net/live.js";
import { peerNames } from "../net/peers.js";

const panel = select("#tablist");

function render() {
  const names = [myName(), ...peerNames().sort((a, b) => a.localeCompare(b))];
  const title = document.createElement("b");
  title.textContent = `players online: ${names.length}`;
  const rows = names.map((name, i) => {
    const row = document.createElement("div");
    row.textContent = i === 0 ? `${name} (you)` : name;
    return row;
  });
  panel.replaceChildren(title, ...rows);
}

addEventListener("keydown", (e) => {
  if (e.key !== "Tab" || e.target.closest?.("input, textarea, select")) return;
  e.preventDefault(); // keep the browser from moving focus
  if (!panel.hidden) return;
  render();
  panel.hidden = false;
});
addEventListener("keyup", (e) => {
  if (e.key === "Tab") panel.hidden = true;
});
addEventListener("blur", () => {
  panel.hidden = true;
});
