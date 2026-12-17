// Right click knocks back the player in front of you; the server decides.
import { send } from "../net/live.js";
import { canvas, locked } from "./mouse.js";

canvas.addEventListener("contextmenu", (e) => e.preventDefault());
canvas.addEventListener("mousedown", (e) => {
  if (e.button === 2 && locked()) send({ type: "hit" });
});
