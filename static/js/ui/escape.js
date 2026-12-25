// @ts-check
// Esc closes whatever is open: the item card, settings, the editors and the
// controls list. (With the cursor locked the browser uses the first Esc to
// release it, so that one never reaches the page.) The command line and the
// two editor forms also handle Esc themselves.
import { select } from "../core/config.js";
import { close } from "./card.js";
import { letGo } from "./carry.js";
import { settingsOpen } from "./elements.js";

const PANELS = ["#editor", "#rooms", "#study", "#travel", "#keys", "#tablist"];

addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  close();
  letGo();
  if (settingsOpen()) select("#close-settings").click();
  for (const id of PANELS) select(id).hidden = true;
  // without a name yet, the welcome menu is the only way in
  if (select("#join").hidden) select("#welcome").hidden = true;
});
