// @ts-check
// The cat's garden, behind the western wing of the maths castle. Plain data with
// no imports, as the server reads it too. x and z are on the planet's plan
// (planAt, surface), y is height above the ground, turn is radians about +y.

/** size: [wide, high, deep] of a box, [radius, high] of an upright cylinder,
 * [radius] of a sphere. color is what the cat sees, not what people see.
 * @typedef {{ name: string, shape: "box" | "cylinder" | "sphere", x: number,
 *   y: number, z: number, size: number[], turn: number, color: number,
 *   landmark: boolean }} Thing */
/** @typedef {{ x: number, z: number }} Spot */
/** @typedef {Spot & { turn: number }} Stood */

/** maths is the first module */
export const CAT_PLANET = 1;

const spot = (/** @type {number} */ x, /** @type {number} */ z) => ({ x, z });
const toward = (/** @type {Spot} */ from, /** @type {Spot} */ to) =>
  Math.atan2(to.x - from.x, to.z - from.z);
const stood = (/** @type {Spot} */ at, /** @type {Spot} */ to) => ({
  ...at,
  turn: toward(at, to),
});
const MIDDLE = spot(-22, -17),
  pond = spot(-21.5, -22.5);

/** where the scenery stands what; the list below is made from the same numbers */
export const PLAN = {
  pond: { ...pond, r: 2.7 },
  benches: [spot(-26.4, -22.4), spot(-19.8, -27.1)].map((at) =>
    stood(at, pond),
  ),
  trees: [spot(-14.5, -13), spot(-30.3, -13.8), spot(-29, -20)],
  lamp: spot(-24.9, -18.9),
  // the three landmarks, 16 to 17 metres from one another
  banner: stood(spot(-15.5, -10.4), MIDDLE),
  awning: stood(spot(-29.5, -16.8), spot(-22, -16.8)),
  rug: stood(spot(-16, -26.5), MIDDLE),
  shelter: { ...spot(-23, -14), half: 0.75 },
  dishes: [spot(-21, -10.8), spot(-27.5, -17), spot(-15, -18.5)],
  bowls: [spot(-27.5, -11), spot(-14.5, -23.5)],
};

/** the inner edge of the kerb, corner by corner */
const outline = /** @type {[number, number][]} */ ([
  [-12.8, -8.8],
  [-29.5, -8.8],
  [-32.5, -13],
  [-32.5, -18],
  [-28, -25],
  [-23, -29.5],
  [-12.8, -30],
]);
export const KERB = { wide: 0.3, high: 0.14 };

/** whether a place on the plan is inside the kerb */
export function inGarden(/** @type {number} */ x, /** @type {number} */ z) {
  let inside = false;
  outline.forEach(([bx, bz], i) => {
    const [ax, az] = outline[(i || outline.length) - 1];
    if (az > z !== bz > z && x < ax + ((bx - ax) * (z - az)) / (bz - az))
      inside = !inside;
  });
  return inside;
}

/** the kerb's sides: the middle of each, how long it is and how it is turned */
export const KERB_SIDES = outline.map(([ax, az], i) => {
  const [bx, bz] = outline[(i + 1) % outline.length];
  const [dx, dz] = [bx - ax, bz - az],
    long = Math.hypot(dx, dz),
    // outwards, as the corners go round clockwise on the plan
    out = [(dz / long) * (KERB.wide / 2), (-dx / long) * (KERB.wide / 2)];
  return {
    x: (ax + bx) / 2 + out[0],
    z: (az + bz) / 2 + out[1],
    long: long + KERB.wide,
    turn: Math.atan2(-dz, dx),
  };
});

const STONE = 0x8a8478,
  WOOD = 0x6b4c30,
  LEAF = 0x4c7a3a;

/** a box standing at a place, `ahead` of it the way it is turned and `aside` */
function thing(
  /** @type {string} */ name,
  /** @type {Spot & { turn?: number }} */ at,
  /** @type {[number, number, number]} */ [wide, high, deep],
  /** @type {number} */ y,
  /** @type {number} */ color,
  { aside = 0, ahead = 0, landmark = false } = {},
) {
  const turn = at.turn ?? 0,
    [s, c] = [Math.sin(turn), Math.cos(turn)];
  return /** @type {Thing} */ ({
    ...{ name, shape: "box", size: [wide, high, deep], turn, color, landmark },
    x: at.x + aside * c + ahead * s,
    y,
    z: at.z - aside * s + ahead * c,
  });
}
/** an upright cylinder from the ground, or from `foot` */
const post = (
  /** @type {string} */ name,
  /** @type {Spot} */ { x, z },
  /** @type {number} */ r,
  /** @type {number} */ high,
  /** @type {number} */ color,
  foot = 0,
) =>
  /** @type {Thing} */ ({
    ...{ name, shape: "cylinder", x, y: foot + high / 2, z, size: [r, high] },
    ...{ turn: 0, color, landmark: false },
  });

const { banner, awning, rug, shelter } = PLAN;

const things = [
  ...KERB_SIDES.map((o) =>
    thing("kerb", o, [o.long, KERB.high, KERB.wide], KERB.high / 2, STONE),
  ),
  // the castle walls behind the kerb
  thing("wing wall", spot(-19.5, -6), [22, 5, 0.6], 2.5, STONE),
  thing("hall wall", spot(-10, -20), [0.6, 5, 22], 2.5, STONE),
  post("pond rim", pond, PLAN.pond.r + 0.45, 0.2, STONE),
  ...PLAN.benches.map((o) =>
    thing("bench", o, [2.76, 0.65, 0.97], 0.33, WOOD, { ahead: -0.12 }),
  ),
  ...PLAN.trees.flatMap((o) => [
    post("trunk", o, 0.35, 2.2, WOOD),
    /** @type {Thing} */ ({
      ...{ name: "crown", shape: "sphere", x: o.x, y: 3, z: o.z, size: [1.3] },
      ...{ turn: 0, color: LEAF, landmark: false },
    }),
  ]),
  post("lamp post", PLAN.lamp, 0.2, 3.4, STONE),

  thing("banner", banner, [1.1, 1.7, 0.08], 1.7, 0xd81e1e, { landmark: true }),
  post("banner pole", banner, 0.08, 2.75, WOOD),
  thing("awning", awning, [2, 0.85, 0.3], 1.55, 0x1e5ad8, {
    ahead: 0.45,
    landmark: true,
  }),
  ...[-0.95, 0.95].map((aside) =>
    post(
      "awning post",
      thing("", awning, [0, 0, 0], 0, 0, { aside }),
      ...[0.07, 1.95, WOOD],
    ),
  ),
  thing("hung rug", rug, [1.5, 1.25, 0.12], 0.8, 0xf0c419, { landmark: true }),
  ...[-0.85, 0.85].map((aside) =>
    post(
      "rug post",
      thing("", rug, [0, 0, 0], 0, 0, { aside }),
      ...[0.07, 1.55, WOOD],
    ),
  ),

  ...[-1, 1].flatMap((i) =>
    [-1, 1].map((k) =>
      post(
        "shelter post",
        spot(shelter.x + i * shelter.half, shelter.z + k * shelter.half),
        ...[0.06, 0.95, WOOD],
      ),
    ),
  ),
  thing("shelter roof", shelter, [1.9, 0.5, 1.9], 1.2, WOOD),
];

export const CAT_GARDEN = {
  things,
  /** each dish, and how far from its middle food may lie */
  food: PLAN.dishes.map(({ x, z }) => ({ x, z, r: 0.25 })),
  water: PLAN.bowls.map(({ x, z }) => ({ x, z, r: 0.2, high: 0.04 })),
  spawn: { x: -19, z: -15, turn: 0 },
  outline,
};
