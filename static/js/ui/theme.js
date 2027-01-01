// @ts-check
// Light or dark menus: the setting, or else what the device uses.
import { settings } from "../core/config.js";

const device = matchMedia("(prefers-color-scheme: dark)");
export function applyTheme() {
  const dark = settings.dark === 2 ? device.matches : settings.dark === 1;
  document.documentElement.classList.toggle("dark", dark);
}
device.addEventListener("change", applyTheme);
// the first screen's toggle (theme-early.js) changes the same setting
addEventListener("palace:theme", (e) => {
  settings.dark = /** @type {CustomEvent} */ (e).detail;
  applyTheme();
});
applyTheme();
