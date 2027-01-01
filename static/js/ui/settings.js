// @ts-check
// The settings panel.
import { select, settings } from "../core/config.js";
import { state } from "../core/state.js";
import { applySettings } from "../view/quality.js";
import { applyTheme } from "./theme.js";

// ---- settings ------------------------------------------------------------------------
/** @type {any[][]} */
const OPTS = [
  // key, label, what it does, then min / max / step for a slider, a list for a menu, or nothing for a switch
  [
    "dark",
    "menus",
    "light or dark menus, or whichever your device uses",
    ["light", "dark", "same as device"],
  ],
  [
    "auto",
    "lower graphics when slow",
    "turn graphics down by itself when frames drop",
  ],
  [
    "sens",
    "look sensitivity",
    "how far the view turns as the mouse moves",
    0.02,
    3,
    0.01,
  ],
  [
    "approach",
    "walk to what you look at",
    "keep looking at a note for 3 seconds and you walk over to it",
  ],
  ["tips", "hints", "short hints as you go, each until you have done it"],
  ["fov", "field of view", "how wide you see, in degrees", 70, 110, 1],
  [
    "panini",
    "panini strength",
    "how much stretching at the edges is straightened",
    0,
    1,
    0.05,
  ],
  ["bright", "brightness", "how bright the picture is", 0.7, 1.5, 0.05],
  [
    "scale",
    "render scale",
    "sharpness: lower is faster and blurrier",
    0.5,
    1,
    0.05,
  ],
  ["shadows", "shadows", "quality of the shadows", ["off", "low", "high"]],
  [
    "grass",
    "grass and wind",
    "how much grass there is",
    ["off", "low", "high"],
  ],
];
/** @type {Record<string, any>} */
const values = settings;
OPTS.forEach(([key, label, what, a, b, step]) => {
  const row = document.createElement("label"),
    name = document.createElement("span"),
    out = document.createElement("output");
  /** @type {any} */
  const input = document.createElement(Array.isArray(a) ? "select" : "input");
  name.textContent = label;
  row.title = what;
  if (Array.isArray(a)) {
    a.forEach((t, i) => input.add(new Option(t, String(i))));
    input.value = values[key];
  } else if (a === undefined) {
    input.type = "checkbox";
    input.checked = values[key];
  } else {
    Object.assign(input, { type: "range", min: a, max: b, step });
    input.value = values[key];
  }
  const read = () => {
    values[key] =
      input.type === "checkbox" ? input.checked : parseFloat(input.value);
    out.textContent = input.type === "range" ? values[key] : "";
  };
  input.oninput = input.onchange = () => {
    read();
    try {
      localStorage.setItem("palace-settings", JSON.stringify(settings));
    } catch (e) {}
    if (key === "dark") return applyTheme();
    if (key === "approach" || key === "tips") return;
    state.tier = 0;
    applySettings();
  };
  read();
  if (key === "dark")
    addEventListener("palace:theme", (e) => {
      input.value = String(/** @type {CustomEvent} */ (e).detail);
    });
  if (key === "tips")
    addEventListener("palace:settings", () => {
      input.checked = settings.tips;
      input.onchange();
    });
  row.append(name);
  if (input.type === "range") row.append(out);
  row.append(input);
  select("#opts").append(row);
});
applySettings();
