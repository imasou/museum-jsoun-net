// Small helpers the node shaders share.
import { float, floor, sin } from "three";

// GLSL's mod: the result takes the sign of the divisor, so it wraps cleanly
export const floorMod = (x, y) => x.sub(y.mul(floor(x.div(y))));

// sin() of a large angle (the clock runs up to 8192 s) loses precision on some
// GPUs and makes things jitter: wrap the angle into one turn first
export const wrappedSin = (x) => sin(floorMod(x, float(6.283185307)));
