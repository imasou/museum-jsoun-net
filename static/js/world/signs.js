// @ts-check
// The boards that name things: each building's module over its door, and the
// module and week on every floor, in the module's own colour.
import * as THREE from "three";
import { std } from "./clouds.js";

const WIDE = 1024,
  ROW = 160, // px of canvas for each board
  FONT = "'IM Fell English', Garamond, Georgia, serif",
  GLOW = 0.4; // the same day and night, so a board can be read in the dark

/**
 * Write one line, squeezed if it is too long for the board.
 * @param {CanvasRenderingContext2D} pen
 * @param {string} text
 * @param {number} size
 * @param {number} y
 */
function line(pen, text, size, y) {
  pen.font = `${size}px ${FONT}`;
  pen.fillText(text, WIDE / 2, y, WIDE - 80);
}

/** the wood showing through the paint, and a worn gold line round each board
 * @param {CanvasRenderingContext2D} pen @param {number} height */
function grain(pen, height) {
  for (let i = 0; i < height / 1.6; i++) {
    const r = (/** @type {number} */ k) => Math.abs(Math.sin(i * k) * 9973) % 1;
    pen.fillStyle =
      r(3.1) < 0.6 ? "rgb(0 0 0 / 0.13)" : "rgb(255 240 210 / 0.08)";
    pen.fillRect(
      r(1.7) * WIDE - 200,
      r(2.3) * height,
      150 + r(5.9) * 500,
      1 + r(4.7) * 3,
    );
  }
  for (let y = 0; y < height; y += ROW) {
    pen.fillStyle = "rgb(0 0 0 / 0.3)";
    for (const at of [0.34, 0.67]) pen.fillRect(0, y + ROW * at, WIDE, 2.5); // planks
    pen.strokeStyle = "rgb(222 176 92 / 0.85)";
    pen.lineWidth = 4;
    pen.strokeRect(12, y + 11, WIDE - 24, ROW - 22);
  }
}

/**
 * The boards of one building share a picture and a material: row 0 names the
 * module, row w + 1 its week w.
 * @param {{ name: string, hue: number, weeks: { name: string }[] }} module
 */
export function signsFor(module) {
  const rows = module.weeks.length + 1;
  const canvas = Object.assign(document.createElement("canvas"), {
    width: WIDE,
    height: ROW * rows,
  });
  const pen = /** @type {CanvasRenderingContext2D} */ (canvas.getContext("2d"));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const draw = () => {
    // dark enough for white writing, whatever the hue
    pen.fillStyle = `hsl(${module.hue * 360} 48% 30%)`;
    pen.fillRect(0, 0, WIDE, canvas.height);
    grain(pen, canvas.height);
    pen.fillStyle = "#fff4dc";
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    line(pen, module.name, 112, ROW * 0.57);
    module.weeks.forEach((week, w) => {
      line(pen, module.name, 56, ROW * (w + 1.25));
      line(pen, week.name, 74, ROW * (w + 1.7));
    });
    map.needsUpdate = true;
  };
  draw();
  document.fonts.load(`72px ${FONT}`).then(draw, () => {}); // again in the real font
  const mat = std(0xffffff, 1);
  Object.assign(mat, { map, emissiveMap: map, emissiveIntensity: GLOW });

  /**
   * a board facing south, `width` metres wide, its back at z
   * @param {number} row
   * @param {number} width
   * @param {number} x
   * @param {number} y
   * @param {number} z
   */
  return (row, width, x, y, z) => {
    const deep = 0.12;
    const geo = new THREE.BoxGeometry(width, (width * ROW) / WIDE, deep);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const front = i >= 16 && i < 20; // the +z face; the others stay plain
      const v = front ? uv.getY(i) : 0.02;
      uv.setXY(i, front ? uv.getX(i) : 0.005, 1 - (row + 1 - v) / rows);
    }
    const board = new THREE.Mesh(geo, mat);
    board.position.set(x, y, z + deep / 2);
    board.castShadow = board.receiveShadow = true;
    return board;
  };
}
