// Mutable values shared between files.
// Values that one file changes and another reads. Imports are read-only, so they live in one object.
import { ZOOM_STEP } from "./config.js";
export const state = {
  tween: null,
  current: null,
  grace: 0,
  wantLock: false,
  scripted: false,
  zoom: 1,
  stepOff: 0,
  drag: null,
  wasGrounded: false,
  tier: 0,
};

// the z key: hold to zoom (binoculars), release to unzoom
export function setZoom(hold) {
  state.zoom = hold ? 1 + ZOOM_STEP : 1;
}
