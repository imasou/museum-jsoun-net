// Mutable values shared between files.
// Values that one file changes and another reads. Imports are read-only, so they live in one object.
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
