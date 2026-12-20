// @ts-check
// The shape of a palace, shared by the page and the server: modules (one
// building each), made of weeks (one floor each, ground floor first), made of
// items (the loci, in route order).

export const MAX_MODULES = 8;
export const MAX_WEEKS = 14;
export const MAX_ITEMS = 30;

/** what an item can be: the four book shapes, then the cue objects (world/things.js builds them) */
export const SHAPES = [
  "book",
  "open",
  "page",
  "stack",
  "mug",
  "kettle",
  "flask",
  "bucket",
  "candle",
  "donut",
  "mushroom",
  "cactus",
  "hammer",
  "ladder",
  "key",
  "magnet",
  "spring",
  "pencil",
  "magnifier",
  "thermometer",
  "battery",
  "resistor",
  "capacitor",
  "switch",
  "bulb",
  "die",
  "coins",
  "cards",
  "lottery",
  "abacus",
  "dominoes",
  "target",
  "kite",
  "drum",
  "guitar",
  "seesaw",
  "trophy",
  "crown",
  "house",
  "door",
  "stairs",
  "tree",
  "bridge",
  "tower",
  "pyramid",
  "bathtub",
  "chair",
  "lamp",
  "umbrella",
  "busstop",
  "slide",
  "scales",
  "hourglass",
  "clock",
  "telescope",
  "globe",
  "antenna",
  "bellcurve",
  "bars",
  "wave",
  "heatbar",
  "plate",
  "rocket",
  "funnel",
  "chain",
  "fish",
  "snowman",
  "boat",
  "anchor",
  "heart",
  "star",
  "crate",
  "net",
  "wheel",
  "bell",
];

/**
 * @typedef {{ title: string, shape: string, image: string, recall: string, color?: string | number }} Locus
 * @typedef {{ name: string, blocks?: { x: number, z: number, w: number, d: number, h: number }[], loci: Locus[] }} Week
 * @typedef {{ name: string, hue: number, weeks: Week[] }} Module
 * @typedef {{ name: string, module: number, week: number, hue: number,
 *   blocks?: Week["blocks"], loci: Locus[] }} Floor one floor of one building
 */

/** a hue for the n-th module, spread round the colour wheel */
export const hueFor = (/** @type {number} */ n) => (n * 0.17) % 1;

/**
 * Every floor of every building in order, as one list. A floor shares its
 * week's `loci` array, so changing a floor's items changes the module.
 * @param {Module[]} modules
 * @returns {Floor[]}
 */
export const floorsOf = (modules) =>
  modules.flatMap((m, module) =>
    m.weeks.map((w, week) => ({
      name: `${m.name} · ${w.name}`,
      module,
      week,
      hue: m.hue,
      blocks: w.blocks,
      loci: w.loci,
    })),
  );

/**
 * Before modules, a palace was a list of rooms. Each old room becomes a
 * module of one week, so nothing saved is lost.
 * @param {unknown} saved
 * @returns {Module[] | null} null if it is neither shape
 */
export function asModules(saved) {
  if (!Array.isArray(saved) || !saved.length) return null;
  if (saved.every((m) => Array.isArray(m?.weeks))) return saved;
  if (!saved.every((r) => Array.isArray(r?.loci))) return null;
  return saved.map((room, i) => ({
    name: String(room.name ?? "module"),
    hue: Number.isFinite(room.hue) ? room.hue : hueFor(i),
    weeks: [{ name: "week 1", blocks: room.blocks, loci: room.loci }],
  }));
}
