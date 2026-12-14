// What the keys and the walking stick are asking for this frame.
import { state } from "../core/state.js";
import { keys } from "../player/keyboard.js";
import { stick } from "../player/touch.js";

const held = (...names) => (names.some((name) => keys[name]) ? 1 : 0);

export function readInput() {
  // arrows turn, or strafe while Alt is held
  const arrows = held("ArrowRight") - held("ArrowLeft");
  const forward = held("w", "ArrowUp") - held("s", "ArrowDown") - stick.dy;
  const strafe =
    held("d") -
    held("a") +
    held(".") -
    held(",") +
    (keys.Alt ? arrows : 0) +
    stick.dx;
  const turn = keys.Alt ? 0 : -arrows;
  const tilt = held("PageUp") - held("PageDown");
  if (forward || strafe || turn || tilt) state.tween = null;
  return { forward, strafe, turn, tilt };
}
