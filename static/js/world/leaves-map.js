// @ts-check
// The picture on every spray of leaves: a leafy twig on the left, a bough of
// needles on the right, both growing from the bottom edge. It is drawn in shades
// of white, because the colour comes from the tree.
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
      line(384, y, 384 + dx, y + dy, 7, 0.55);
      const n = Math.round(long / 4);
      for (let k = 1; k <= n; k++)
        for (const lean of [-1, 1]) {
          const t = k / n,
            a = Math.atan2(dy, dx) + lean * 0.75;
          const [x, z] = [384 + dx * t, y + dy * t];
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
function draw() {
  const canvas = Object.assign(document.createElement("canvas"), {
    width: SIZE * 2,
    height: SIZE,
  });
  const pen = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
  let seed = 3;
  const roll = () => Math.abs(Math.sin((seed += 12.9898) * 43.7585)) % 1;
  bough(pen, roll);
  pen.clearRect(0, 0, SIZE, SIZE);
  twig(pen, roll);
  const { data } = pen.getImageData(0, 0, SIZE * 2, SIZE);
  // see-through pixels are light too, or the edges of the leaves would be dark
  for (let i = 0; i < data.length; i += 4)
    if (data[i + 3] < 128) data.fill(205, i, i + 3);
  const map = new THREE.DataTexture(new Uint8Array(data), SIZE * 2, SIZE);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}
export const leafMap = draw();
