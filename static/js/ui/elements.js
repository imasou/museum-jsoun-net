// @ts-check
// Page elements used by several files.
import { select } from "../core/config.js";

// ---- page elements ----
export const card = select("#card"),
  fade = select("#fade"),
  panel = select("#settings");
export const settingsOpen = () => !panel.hidden;
