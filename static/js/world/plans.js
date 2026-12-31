// @ts-check
// Which rooms are built from what they teach. A room is known by its notes, so it
// stays the same place when its week is moved or renamed.
import { MODULES } from "../../data.js";

/** the notes of the cistern, in the order of its stands (cistern.js) */
const CISTERN = [
  // the pantry shelf
  "what a fluid is",
  "density and specific gravity",
  "Newton's law of viscosity",
  "kinematic viscosity",
  // the stove
  "ideal gas law",
  "air density at 1 bar, 20 °C",
  "gas viscosity and temperature",
  "liquid viscosity and temperature",
  "continuum assumption",
  // the channel
  "streamline",
  "streakline",
  "pathline",
  "when the lines coincide",
  "pairs of flow types",
  "Mach regimes",
  // the steps into the pool
  "pressure in every direction",
  "pressure with height",
  "inclined tube example",
  "hydraulic lever",
  // the sluice gate
  "force on a flat surface",
  "centre of pressure",
  "inclined or curved surface",
  "submerged plate example",
  // the jetty
  "oil on water example",
  "reservoir valve example",
  "Archimedes",
];

const lociOf = (/** @type {number} */ b, /** @type {number} */ w) =>
  MODULES[b]?.weeks[w]?.loci ?? [];
export const lociCount = (/** @type {number} */ b, /** @type {number} */ w) =>
  lociOf(b, w).length;
/** is the room of week w in castle b the cistern? Most of its notes have to be there. */
export const isCistern = (/** @type {number} */ b, /** @type {number} */ w) =>
  2 * lociOf(b, w).filter((l) => CISTERN.includes(l.title)).length >
  CISTERN.length;

/** the stand of each note of that room. A note keeps its stand wherever it is in
 * the list; a new or renamed one gets the nearest stand that is free, and those
 * over and above that get the spare ones. */
export function standsOf(/** @type {number} */ b, /** @type {number} */ w) {
  const titles = lociOf(b, w).map((l) => l.title),
    own = titles.map((t, k) =>
      titles.indexOf(t) === k ? CISTERN.indexOf(t) : -1,
    ),
    free = CISTERN.map((_, i) => i).filter((i) => !own.includes(i));
  let spare = CISTERN.length;
  return own.map((stand, k) => {
    if (stand >= 0) return stand;
    free.sort((a, c) => Math.abs(a - k) - Math.abs(c - k));
    return free.shift() ?? spare++;
  });
}
