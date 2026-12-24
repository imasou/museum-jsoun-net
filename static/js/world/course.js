// @ts-check
// Jump blocks, stairs and obstacles for movement.
import { block, flight, settle, slab } from "./halls.js";
import { GROUND_LAMPS } from "./grounds.js";
import { shine } from "./lamps.js";
import { blockMat } from "./materials.js";

// jump blocks: 0.2 and 0.45 are walked up, the rest need a jump
[0.2, 0.45, 0.7, 1.0, 1.5, 2.2].forEach((h, k) =>
  slab(-10 + k * 4, 50, 2, 2, h),
);
// a straight flight of stairs (16 steps, 0.2 up, 0.4 along) to a platform, then a flight down the far side
flight(
  -31.2,
  -28.8,
  44,
  Array.from({ length: 16 }, (_, k) => (k + 1) * 0.2),
  0.4,
);
flight(
  -31.2,
  -28.8,
  31,
  Array.from({ length: 15 }, (_, k) => 3.0 - k * 0.2),
  0.4,
); // 15 steps, 3.0 down to 0.2 (a 16th, 0.0 high, would sit exactly in the lawn's plane and flicker)
slab(-30, 34.3, 6, 6.6, 3.2);
// corners, a 1 m gap, a row of pillars, a three-sided alcove
slab(24, 40, 6, 0.6, 3);
slab(21.3, 42.5, 0.6, 5, 3);
slab(30, 36, 4, 0.6, 3);
slab(35, 36, 4, 0.6, 3);
for (let k = 0; k < 9; k++) slab(22 + k * 1.5, 30, 0.5, 0.5, 3);
slab(25.7, 23, 0.6, 4, 3);
slab(28.3, 23, 0.6, 4, 3);
slab(27, 21, 3.2, 0.6, 3);
// a low tunnel: 2.3 m clear (your head is 2.1 m: the eye sits 0.4 m below it, so the camera never touches the roof)
slab(12.4, 24, 0.4, 8, 2.3);
slab(15.6, 24, 0.4, 8, 2.3);
block(12.2, 20, 15.8, 28, 2.25, 2.7, blockMat); // the roof sinks 5 cm into the walls, so no seam lets light through
settle(shine(GROUND_LAMPS));
