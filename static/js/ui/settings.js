// @ts-check
// The settings panel.
import { select, settings } from "../core/config.js";
import { state } from "../core/state.js";
import { applySettings } from "../view/quality.js";

// ---- settings ------------------------------------------------------------------------
/** @type {any[][]} */
const OPTS = [
  // key, label, then min / max / step for a slider, a list for a menu, or nothing for a switch
  ["auto", "lower graphics when slow"],
  ["sens", "look sensitivity", 0.02, 3, 0.01],
  ["fov", "field of view", 70, 110, 1],
  ["panini", "panini strength", 0, 1, 0.05],
  ["bright", "brightness", 0.7, 1.5, 0.05],
  ["scale", "render scale", 0.5, 1, 0.05],
  ["shadows", "shadows", ["off", "low", "high"]],
  ["rays", "light shafts"],
  ["clouds", "clouds", ["off", "low", "high"]],
  ["grass", "grass and wind", ["off", "low", "high"]],
];
/** @type {Record<string, any>} */
const values = settings;
OPTS.forEach(([key, label, a, b, step]) => {
  const row = document.createElement("label"),
    name = document.createElement("span"),
    out = document.createElement("output");
  /** @type {any} */
  const input = document.createElement(Array.isArray(a) ? "select" : "input");
  name.textContent = label;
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
    state.tier = 0;
    applySettings();
  };
  read();
  row.append(name);
  if (input.type === "range") row.append(out);
  row.append(input);
  select("#opts").append(row);
});
applySettings();
