// Small helpers the node shaders share.
import { floor } from "three";

// GLSL's mod: the result takes the sign of the divisor, so it wraps cleanly
export const floorMod = (x, y) => x.sub(y.mul(floor(x.div(y))));
