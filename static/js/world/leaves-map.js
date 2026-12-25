// @ts-check
// The pictures on every plant, each growing from the bottom edge of its square.
// They are drawn in shades of white, because the colour comes from the plant.
import * as THREE from "three";

const SIZE = 256;
/** @param {CanvasRenderingContext2D} pen */
function leaf(
  pen,
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ turn,
  /** @type {number} */ long,
  /** @type {number} */ light,
) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(turn);
  for (const side of [-1, 1]) {
    const v = Math.round(255 * light * (side > 0 ? 1 : 0.84)); // two halves, one in the shade
    pen.fillStyle = `rgb(${v} ${v} ${v})`;
    pen.beginPath();
    pen.moveTo(0, 0);
    pen.quadraticCurveTo(side * long * 0.38, long * 0.45, 0, long);
    pen.fill();
  }
  pen.restore();
}
function twig(
  /** @type {CanvasRenderingContext2D} */ pen,
  /** @type {() => number} */ roll,
) {
  pen.strokeStyle = "rgb(120 105 90)";
  const shoots = Array.from({ length: 11 }, (_, i) => {
    const y = 14 + i * 17,
      side = i % 2 ? 1 : -1;
    return { y, side, long: 88 * Math.sin(0.5 + (i / 11) * 2.3) };
  });
  pen.lineWidth = 3;
  pen.beginPath();
  pen.moveTo(128, 0);
  pen.lineTo(128, 205);
  for (const s of shoots) {
    pen.moveTo(128, s.y);
    pen.lineTo(128 + s.side * s.long, s.y + s.long * 0.55);
  }
  pen.stroke();
  for (const s of shoots)
    for (let k = 1; k <= 5; k++)
      for (const lean of [-0.8, 0.7]) {
        const t = k / 5;
        leaf(
          pen,
          128 + s.side * s.long * t,
          s.y + s.long * 0.55 * t,
          -s.side * 1.05 + lean + roll() * 0.5 - 0.25,
          27 + roll() * 9,
          0.72 + roll() * 0.28,
        );
      }
  for (const lean of [-0.6, 0, 0.6]) leaf(pen, 128, 200, lean, 36, 0.95);
}
/** a drooping bough: twigs along a stem, needles along the twigs */
function bough(
  /** @type {CanvasRenderingContext2D} */ pen,
  /** @type {() => number} */ roll,
) {
  const line = (
    /** @type {number} */ x0,
    /** @type {number} */ y0,
    /** @type {number} */ x1,
    /** @type {number} */ y1,
    /** @type {number} */ wide,
    /** @type {number} */ light,
  ) => {
    const v = Math.round(255 * light);
    pen.strokeStyle = `rgb(${v} ${v} ${v})`;
    pen.lineWidth = wide;
    pen.beginPath();
    pen.moveTo(x0, y0);
    pen.lineTo(x1, y1);
    pen.stroke();
  };
  for (let i = 0; i < 17; i++)
    for (const side of [-1, 1]) {
      const y = i * 14,
        long = Math.min(116, 40 + i * 14) * (1 - i / 18) + 14;
      const [dx, dy] = [side * long * 0.86, long * 0.5];
      line(128, y, 128 + dx, y + dy, 7, 0.55);
      const n = Math.round(long / 4);
      for (let k = 1; k <= n; k++)
        for (const lean of [-1, 1]) {
          const t = k / n,
            a = Math.atan2(dy, dx) + lean * 0.75;
          const [x, z] = [128 + dx * t, y + dy * t];
          line(
            x,
            z,
            x + 13 * Math.cos(a),
            z + 13 * Math.sin(a),
            3,
            0.7 + roll() * 0.3,
          );
        }
    }
}
/** @typedef {CanvasRenderingContext2D} Pen */
const grey = (/** @type {number} */ light) => {
  const v = Math.round(255 * Math.min(1, light));
  return `rgb(${v} ${v} ${v})`;
};
/** fill a shape that is the same on both sides of the middle, one side in the
 * shade @param {Pen} pen @param {[number, number][]} edge from foot to tip */
function halves(pen, edge, light = 1) {
  for (const side of [-1, 1]) {
    pen.fillStyle = grey(light * (side > 0 ? 0.98 : 0.84));
    pen.beginPath();
    pen.moveTo(128, edge[0][1]);
    for (let i = 0; i + 1 < edge.length; i++) {
      const [x, y] = edge[i],
        [u, v] = edge[i + 1];
      pen.quadraticCurveTo(
        128 + side * x,
        y,
        128 + (side * (x + u)) / 2,
        (y + v) / 2,
      );
    }
    pen.lineTo(128, edge[edge.length - 1][1]);
    pen.fill();
  }
}
/** thin lines @param {Pen} pen @param {number[][]} lines x0, y0, bend x, bend y, x1, y1 */
function veins(pen, lines, wide = 2, light = 0.66) {
  pen.strokeStyle = grey(light);
  pen.lineWidth = wide;
  pen.beginPath();
  for (const [a, b, c, d, e, f] of lines) {
    pen.moveTo(a, b);
    pen.quadraticCurveTo(c, d, e, f);
  }
  pen.stroke();
}
/** a sprig of ivy: five-pointed leaves on a trailing stem */
function ivy(/** @type {Pen} */ pen, /** @type {() => number} */ roll) {
  veins(pen, [[128, 0, 118, 110, 132, 226]], 4, 0.5);
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? 1 : -1,
      size = 0.44 - i * 0.022;
    pen.save();
    pen.translate(128 + side * 3, 12 + i * 23);
    pen.rotate(-side * (0.95 + roll() * 0.4));
    pen.scale(size, size);
    pen.translate(-128, 0);
    const light = 0.78 + roll() * 0.24;
    pen.beginPath();
    halves(
      pen,
      [
        [0, 22],
        [70, -8],
        [96, 38],
        [58, 66],
        [116, 118],
        [52, 118],
        [44, 160],
        [0, 212],
      ],
      light,
    );
    const ribs = [
      [128, 20, 128, 100, 128, 200],
      ...[-1, 1].flatMap((s) => [
        [128, 24, 128 + s * 30, 40, 128 + s * 66, 34],
        [128, 26, 128 + s * 34, 70, 128 + s * 74, 108],
      ]),
    ];
    veins(pen, ribs, 6, light * 0.72);
    pen.restore();
  }
}
/** a fern's frond: leaflets getting shorter to the tip, each cut into lobes */
function frond(/** @type {Pen} */ pen, /** @type {() => number} */ roll) {
  veins(pen, [[128, 0, 128, 120, 128, 250]], 4, 0.55);
  for (let i = 0; i < 14; i++)
    for (const side of [-1, 1]) {
      const y = 14 + i * 16.5,
        long = 118 * Math.min(1, 0.55 + i * 0.16) * (1 - i / 14.5) ** 0.8,
        light = 0.72 + roll() * 0.28;
      // a leaflet: a long lobe with teeth along both its sides
      pen.save();
      pen.translate(128, y);
      pen.scale(side, 1);
      pen.rotate(0.36);
      pen.fillStyle = grey(light);
      pen.beginPath();
      pen.moveTo(0, -5);
      const teeth = Math.max(3, Math.round(long / 11));
      for (const [from, to, way] of [
        [0, teeth, -1],
        [teeth, 0, 1],
      ])
        for (let k = from; k !== to; k += Math.sign(to - from)) {
          const t = (k + 0.5) / teeth,
            deep = 7.5 * (1 - t * 0.75);
          pen.lineTo(long * t, way * deep);
          pen.lineTo(long * (t + 0.02), way * deep * 0.45);
        }
      pen.fill();
      veins(pen, [[0, 0, long * 0.5, 0, long * 0.95, 0]], 1.6, light * 0.7);
      pen.restore();
    }
}
/** one petal, creased along its length, paler to the edge */
function petal(/** @type {Pen} */ pen) {
  halves(pen, [
    [0, 0],
    [34, 20],
    [100, 120],
    [92, 214],
    [44, 252],
    [14, 238],
    [0, 236],
  ]);
  const creases = [-3, -2, -1, 0, 1, 2, 3].map((k) => [
    128,
    4,
    128 + k * 20,
    90,
    128 + k * 24,
    222 - Math.abs(k) * 12,
  ]);
  veins(pen, creases, 2.5, 0.78);
}
/** a long leaf with a rib and slanting veins */
function blade(/** @type {Pen} */ pen) {
  halves(pen, [
    [0, 0],
    [22, 20],
    [62, 100],
    [46, 180],
    [12, 236],
    [0, 254],
  ]);
  const ribs = Array.from({ length: 9 }, (_, i) => i * 22 + 16).flatMap((y) =>
    [-1, 1].map((s) => [128, y, 128 + s * 22, y + 12, 128 + s * 38, y + 34]),
  );
  veins(pen, ribs, 2, 0.74);
  veins(pen, [[128, 0, 128, 120, 128, 246]], 4, 0.68);
}
/** a spike of small bells, like lavender or a foxglove */
function spike(/** @type {Pen} */ pen, /** @type {() => number} */ roll) {
  veins(pen, [[128, 0, 128, 120, 128, 236]], 5, 0.5);
  for (let i = 0; i < 17; i++)
    for (const side of [-1, 1, 0]) {
      const y = 22 + i * 12.4 + (side ? 0 : 6),
        r = 19 * (1 - i / 24);
      pen.fillStyle = grey(0.74 + roll() * 0.26);
      pen.beginPath();
      pen.ellipse(128 + side * r * 1.35, y, r * 0.72, r, -side * 0.7, 0, 7);
      pen.fill();
      pen.fillStyle = grey(0.55);
      pen.beginPath();
      pen.ellipse(
        128 + side * r * 1.6,
        y - r * 0.5,
        r * 0.3,
        r * 0.26,
        0,
        0,
        7,
      );
      pen.fill();
    }
}
/** a tuft of wild grass with seed heads */
function tuft(/** @type {Pen} */ pen, /** @type {() => number} */ roll) {
  for (let i = 0; i < 26; i++) {
    const lean = (i / 25 - 0.5) * 2,
      tall = 130 + roll() * 110;
    const foot = 128 + lean * 26,
      tip = 128 + lean * 116;
    veins(
      pen,
      [[foot, 0, foot + lean * 16, tall * 0.7, tip, tall]],
      3 + roll() * 3,
      0.66 + roll() * 0.34,
    );
    if (i % 4 === 0)
      for (let k = 0; k < 7; k++) {
        pen.fillStyle = grey(0.95);
        pen.beginPath();
        pen.ellipse(
          tip - lean * k * 4,
          tall - k * 7,
          3.4,
          7,
          -lean * 0.6,
          0,
          7,
        );
        pen.fill();
      }
  }
}

/** a hanging strand of a willow: a thin stem with long leaves all the way */
function strand(
  /** @type {CanvasRenderingContext2D} */ pen,
  /** @type {() => number} */ roll,
) {
  for (const x of [40, 116, 176, 226]) {
    pen.strokeStyle = "rgb(150 140 130)";
    pen.lineWidth = 2;
    pen.beginPath();
    pen.moveTo(x, 0);
    pen.lineTo(x, 256);
    pen.stroke();
    for (let y = -40; y < 256; y += 21)
      for (const s of [-1, 1]) {
        pen.save();
        pen.translate(x, y + roll() * 20);
        pen.rotate(s * (0.08 + roll() * 0.62));
        pen.scale(0.42, 1); // a willow's leaves are narrow
        leaf(pen, 0, 0, 0, 44 + roll() * 34, 0.72 + roll() * 0.28);
        pen.restore();
      }
  }
}

/** the squares of the picture, in rows of four */
const ALL = [twig, bough, ivy, frond, petal, blade, spike, tuft, strand];
export const [TWIG, BOUGH, IVY, FROND, PETAL, BLADE, SPIKE, TUFT, STRAND] =
  ALL.keys();
export const ACROSS = 4,
  DOWN = 3;
function draw() {
  const [w, h] = [SIZE * ACROSS, SIZE * DOWN],
    pen = /** @type {Pen} */ (
      Object.assign(document.createElement("canvas"), {
        width: w,
        height: h,
      }).getContext("2d")
    );
  let seed = 3;
  const roll = () => Math.abs(Math.sin((seed += 12.9898) * 43.7585)) % 1;
  ALL.forEach((plant, i) => {
    pen.save();
    pen.translate((i % ACROSS) * SIZE, Math.floor(i / ACROSS) * SIZE);
    pen.beginPath();
    pen.rect(2, 0, SIZE - 4, SIZE - 3);
    pen.clip();
    plant(pen, roll);
    pen.restore();
  });
  const { data } = pen.getImageData(0, 0, w, h);
  // see-through pixels are light too, or the edges of the leaves would be dark
  for (let i = 0; i < data.length; i += 4)
    if (data[i + 3] < 128) data.fill(205, i, i + 3);
  const map = new THREE.DataTexture(new Uint8Array(data), w, h);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}
export const leafMap = draw();
