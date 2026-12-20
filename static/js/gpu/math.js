// @ts-check
// Small helpers the node shaders share.
import { Fn, float, floor, sin } from "three";

// GLSL's mod: the result takes the sign of the divisor, so it wraps cleanly
export const floorMod = (/** @type {TSLNode} */ x, /** @type {TSLValue} */ y) =>
  x.sub(floor(x.div(y)).mul(y));

// sin() of a large angle (the clock runs up to 8192 s) loses precision on some
// GPUs and makes things jitter: wrap the angle into one turn first
export const wrappedSin = (/** @type {TSLNode} */ x) =>
  sin(floorMod(x, float(6.283185307)));

/** @typedef {(...args: TSLValue[]) => TSLNode} NodeFunction */

/**
 * `Fn(body)` for a body that takes node arguments. @types/three 0.170 gives a
 * JavaScript callback the no-argument overload (its parameters count as
 * optional), so the result is cast to what Three r170 really returns.
 * @param {(args: TSLNode[]) => TSLNode} body
 */
export const nodeFn = (body) =>
  /** @type {NodeFunction & { setLayout: (l: TSLLayout) => NodeFunction }} */ (
    /** @type {unknown} */ (Fn(body))
  );

/**
 * `Fn(body).setLayout(layout)`: a real WGSL function rather than code inlined at
 * every call (@types/three 0.170 leaves `setLayout` out).
 * @param {(args: TSLNode[]) => TSLNode} body
 * @param {TSLLayout} layout
 */
export const layoutFn = (body, layout) => nodeFn(body).setLayout(layout);
