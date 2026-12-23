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
    pen.fillStyle = "#fff";
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    line(pen, module.name, 112, ROW * 0.57);
    module.weeks.forEach((week, w) => {
      line(pen, module.name, 42, ROW * (w + 1.24));
      line(pen, week.name, 72, ROW * (w + 1.66));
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
