// @ts-check
// Hand painted surfaces: wood grain, stonework, shingles and so on, painted
// once onto small canvases when the page loads. They are shades of grey that
// multiply a solid's own colour, and their light and dark also raise a relief.
import * as THREE from "three";

export const BRUSH = 0, // plain paint, with the strokes showing
  WOOD = 1,
  STONE = 2, // courses of blocks
  PLASTER = 3,
  SHINGLE = 4,
  CLOTH = 5,
  BARK = 6,
  ROCK = 7, // one stone by itself
  PLANKS = 8;
/** how many metres a painting covers, by skin */
export const COVERS = [1.4, 1.1, 2.6, 6.2, 1.8, 0.8, 1.5, 1.3, 1.5];
/** how deep its relief is, in metres */
export const RELIEF = [
  0.004, 0.012, 0.045, 0.014, 0.05, 0.006, 0.05, 0.02, 0.02,
];

const SIZE = 512,
  TAU = Math.PI * 2;
let state = 77;
/** repeatable, so everyone sees the same strokes */
const roll = () => {
  state = (Math.imul(state ^ (state >>> 15), 2246822519) + 0x9e3779b9) | 0;
  return ((state ^ (state >>> 13)) >>> 0) / 4294967296;
};
const between = (/** @type {number} */ a, /** @type {number} */ b) =>
  a + (b - a) * roll();
/** a grey, leaning warm (1) or cool (-1) */
const grey = (/** @type {number} */ v, lean = 0, alpha = 1) =>
  `rgb(${v + lean * 9} ${v + lean * 2} ${v - lean * 10} / ${alpha})`;

/** @typedef {CanvasRenderingContext2D} Pen */
/** draw something that may cross the edge, so that the painting repeats without a seam
 * @param {Pen} pen @param {number} x @param {number} y @param {number} reach @param {() => void} draw */
function wrapped(pen, x, y, reach, draw) {
  for (const dx of [-SIZE, 0, SIZE])
    for (const dy of [-SIZE, 0, SIZE]) {
      const [u, v] = [x + dx, y + dy];
      if (u < -reach || v < -reach || u > SIZE + reach || v > SIZE + reach)
        continue;
      pen.save();
      pen.translate(u, v);
      draw();
      pen.restore();
    }
}

/** loose brush strokes all over
 * @param {Pen} pen @param {{ n: number, long: number, wide: number, turn: number, wild: number, strength: number }} how */
function strokes(pen, { n, long, wide, turn, wild, strength }) {
  pen.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const [l, w] = [long * between(0.5, 1.2), wide * between(0.4, 1.3)],
      a = turn + between(-wild, wild),
      bend = between(-0.2, 0.2) * l,
      light = roll() < 0.5;
    const color = grey(light ? 245 : 90, between(-1, 1), strength * roll());
    wrapped(pen, roll() * SIZE, roll() * SIZE, l, () => {
      pen.rotate(a);
      pen.strokeStyle = color;
      pen.lineWidth = w;
      pen.beginPath();
      pen.moveTo(-l / 2, 0);
      pen.quadraticCurveTo(0, bend, l / 2, 0);
      pen.stroke();
    });
  }
}

/** a lumpy outline round the box w by h, corners rounded off @param {Pen} pen */
function lump(pen, /** @type {number} */ w, /** @type {number} */ h) {
  const r = Math.min(w, h) * between(0.18, 0.34),
    j = () => between(-3, 3);
  pen.beginPath();
  pen.moveTo(r, j());
  pen.quadraticCurveTo(w / 2, j(), w - r, j());
  pen.quadraticCurveTo(w, 0, w + j(), r);
  pen.lineTo(w + j(), h - r);
  pen.quadraticCurveTo(w, h, w - r, h + j());
  pen.quadraticCurveTo(w / 2, h + j(), r, h + j());
  pen.quadraticCurveTo(0, h, j(), h - r);
  pen.lineTo(j(), r);
  pen.quadraticCurveTo(0, 0, r, 0);
  pen.closePath();
}

/** one painted stone: lit along its top, dark along its foot @param {Pen} pen */
function stone(
  pen,
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ w,
  /** @type {number} */ h,
  /** @type {number} */ tone,
) {
  const lean = between(-1, 1),
    seed = state;
  wrapped(pen, x, y, Math.max(w, h), () => {
    state = seed; // the same stone on both sides of the seam
    lump(pen, w, h);
    const g = pen.createLinearGradient(0, 0, w * 0.15, h);
    g.addColorStop(0, grey(tone + 34, lean));
    g.addColorStop(0.35, grey(tone, lean));
    g.addColorStop(1, grey(tone - 46, lean));
    pen.fillStyle = g;
    pen.fill();
    pen.clip();
    for (let i = 0; i < 9; i++) {
      pen.strokeStyle = grey(roll() < 0.5 ? 235 : 105, lean, 0.16);
      pen.lineWidth = between(3, 10);
      const [px, py] = [roll() * w, roll() * h];
      pen.beginPath();
      pen.moveTo(px, py);
      pen.lineTo(px + between(8, 34), py + between(-7, 7));
      pen.stroke();
    }
    pen.strokeStyle = grey(250, 0.6, 0.55); // the catch of light on its edge
    pen.lineWidth = 4;
    pen.beginPath();
    pen.moveTo(5, h * 0.55);
    pen.quadraticCurveTo(3, 5, w * 0.3, 5);
    pen.lineTo(w * between(0.55, 0.9), 5);
    pen.stroke();
  });
}

/** courses of stones over the whole painting @param {Pen} pen */
function courses(pen, /** @type {number[]} */ heights, gap = 7) {
  let y = 0;
  for (const h of heights) {
    const n = Math.round(between(3.4, 5.4) * (90 / h) ** 0.4);
    const cuts = Array.from({ length: n }, (_, i) => i + between(-0.2, 0.2)),
      start = roll() * SIZE;
    cuts.forEach((c, i) => {
      const end = i + 1 < n ? cuts[i + 1] : cuts[0] + n;
      const [a, b] = [(c * SIZE) / n, (end * SIZE) / n];
      stone(
        pen,
        (start + a + SIZE) % SIZE,
        y + gap / 2,
        b - a - gap,
        h - gap,
        between(168, 212),
      );
    });
    y += h;
  }
}

/** a crack that wanders off @param {Pen} pen */
function crack(pen, /** @type {number} */ long, /** @type {number} */ alpha) {
  const pts = [[0, 0]];
  let a = roll() * TAU;
  for (let i = 0; i < 7; i++) {
    a += between(-0.8, 0.8);
    const [x, y] = pts[pts.length - 1];
    const step = long / 7;
    pts.push([x + Math.cos(a) * step, y + Math.sin(a) * step]);
  }
  wrapped(pen, roll() * SIZE, roll() * SIZE, long, () => {
    pen.lineJoin = "round";
    for (const [shift, color, wide] of /** @type {const} */ ([
      [1.6, grey(248, 0, alpha * 0.7), 2],
      [0, grey(70, 0, alpha), 1.8],
    ])) {
      pen.strokeStyle = color;
      pen.lineWidth = wide;
      pen.beginPath();
      pts.forEach(([x, y], i) =>
        i ? pen.lineTo(x + shift, y + shift) : pen.moveTo(x + shift, y + shift),
      );
      pen.stroke();
    }
  });
}

/** long lines down the painting, bending together @param {Pen} pen */
function grain(
  pen,
  /** @type {number} */ n,
  /** @type {number} */ wide,
  /** @type {number} */ strength,
  sway = 9,
) {
  const [p, q] = [roll() * TAU, roll() * TAU];
  for (let i = 0; i < n; i++) {
    const x = roll() * SIZE,
      dark = roll() < 0.6,
      from = roll() * SIZE,
      long = between(0.35, 1) * SIZE;
    pen.strokeStyle = grey(dark ? 78 : 246, between(0, 1), strength * roll());
    pen.lineWidth = wide * between(0.3, 1.4);
    wrapped(pen, x, from, SIZE, () => {
      pen.beginPath();
      for (let y = 0; y <= long; y += 32) {
        const t = ((from + y) / SIZE) * TAU,
          at = (x / SIZE) * TAU;
        const bend = sway * (Math.sin(t + p + at) + 0.6 * Math.sin(2 * t + q));
        if (y) pen.lineTo(bend, y);
        else pen.moveTo(bend, y);
      }
      pen.stroke();
    });
  }
}

/** @param {Pen} pen */
function knots(pen, /** @type {number} */ n) {
  for (let i = 0; i < n; i++) {
    const r = between(9, 17);
    wrapped(pen, roll() * SIZE, roll() * SIZE, r * 3, () => {
      for (let k = 4; k > 0; k--) {
        pen.beginPath();
        pen.ellipse(0, 0, (r * k) / 4, (r * k) / 2.4, 0, 0, TAU);
        pen.fillStyle = grey(k % 2 ? 105 : 178, 0.6, 0.75);
        pen.fill();
      }
    });
  }
}

/** boards side by side, their edges worn round and nailed at the ends @param {Pen} pen */
function planks(pen) {
  const n = 6,
    w = SIZE / n;
  for (let i = 0; i < n; i++) {
    pen.fillStyle = grey(between(172, 214), between(-0.5, 1));
    pen.fillRect(i * w, 0, w, SIZE);
  }
  grain(pen, 40, 14, 0.16, 4);
  grain(pen, 170, 2.6, 0.55, 4);
  knots(pen, 3);
  for (let i = 0; i < n; i++) {
    pen.fillStyle = grey(62, 0, 0.95);
    pen.fillRect(i * w - 2.5, 0, 5, SIZE);
    pen.fillStyle = grey(250, 0.5, 0.4);
    pen.fillRect(i * w + 2.5, 0, 3.5, SIZE);
    const y = roll() * SIZE; // where two boards meet end to end
    pen.fillStyle = grey(62, 0, 0.9);
    pen.fillRect(i * w, y, w, 4);
    for (const [dx, dy] of [
      [0.25, 16],
      [0.75, 16],
      [0.25, -12],
      [0.75, -12],
    ]) {
      pen.beginPath();
      pen.arc((i + dx) * w, (y + dy + SIZE) % SIZE, 3.6, 0, TAU);
      pen.fill();
    }
  }
}

/** rows of round ended shingles, each row over the one below @param {Pen} pen */
function shingles(pen) {
  const rows = 6,
    across = 7,
    [w, h] = [SIZE / across, SIZE / rows];
  for (let r = rows; r >= 0; r--)
    for (let i = 0; i < across; i++) {
      const tone = between(165, 218),
        lean = between(-1, 1),
        drop = between(-4, 5);
      if (r === rows) continue;
      const x = (i + (r % 2) / 2) * w;
      wrapped(pen, x, r * h, h * 2, () => {
        pen.beginPath();
        pen.moveTo(1, -h * 0.3);
        pen.lineTo(1, h * 0.72 + drop);
        pen.quadraticCurveTo(w * 0.12, h * 1.1 + drop, w / 2, h * 1.12 + drop);
        pen.quadraticCurveTo(w * 0.9, h * 1.1 + drop, w - 2, h * 0.72 + drop);
        pen.lineTo(w - 2, -h * 0.3);
        const g = pen.createLinearGradient(0, 0, 0, h * 1.1);
        g.addColorStop(0, grey(tone - 84, lean));
        g.addColorStop(0.45, grey(tone, lean));
        g.addColorStop(1, grey(tone + 32, lean));
        pen.fillStyle = g;
        pen.shadowColor = grey(30, 0, 0.8);
        pen.shadowBlur = 7;
        pen.shadowOffsetY = 5;
        pen.fill();
        pen.shadowColor = "transparent";
        pen.lineWidth = 2;
        pen.strokeStyle = grey(70, 0, 0.35);
        pen.stroke();
      });
    }
}

/** plaster that has come away here and there from the bricks behind @param {Pen} pen */
function patches(pen) {
  for (const [x, y, r] of [[150, 210, 40]]) {
    pen.save();
    pen.beginPath();
    for (let k = 0; k <= 14; k++) {
      const a = (k / 14) * TAU,
        d = r * (1 + 0.28 * Math.sin(k * 2.3));
      pen.lineTo(x + d * 1.35 * Math.cos(a), y + d * Math.sin(a));
    }
    pen.closePath();
    pen.strokeStyle = grey(250, 0, 0.8);
    pen.lineWidth = 5;
    pen.stroke();
    pen.clip();
    pen.fillStyle = grey(110, 0.5);
    pen.fillRect(x - 2 * r, y - 2 * r, 4 * r, 4 * r);
    for (let j = -4; j < 5; j++)
      for (let i = -4; i < 5; i++) {
        pen.fillStyle = grey(between(140, 180), 2.6);
        pen.fillRect(x + (i + (j & 1) / 2) * 25, y + j * 12, 22, 9);
      }
    pen.restore();
  }
}

/** @type {((pen: Pen) => void)[]} in the order of the numbers above */
const PAINTERS = [
  (pen) =>
    strokes(pen, {
      n: 420,
      long: 90,
      wide: 13,
      turn: 0.5,
      wild: 0.7,
      strength: 0.2,
    }),
  (pen) => {
    grain(pen, 60, 22, 0.16);
    grain(pen, 150, 3.4, 0.62);
    knots(pen, 4);
  },
  (pen) => {
    pen.fillStyle = grey(96, 0.3);
    pen.fillRect(0, 0, SIZE, SIZE);
    courses(pen, [92, 74, 104, 82, 70, 90]);
  },
  (pen) => {
    strokes(pen, {
      n: 260,
      long: 130,
      wide: 26,
      turn: 0,
      wild: 1.6,
      strength: 0.11,
    });
    patches(pen);
    for (let i = 0; i < 5; i++) crack(pen, between(60, 150), 0.42);
  },
  shingles,
  (pen) => {
    for (let i = 0; i < SIZE; i += 8) {
      pen.fillStyle = grey(i % 16 ? 236 : 130, 0, 0.13);
      pen.fillRect(i, 0, 4, SIZE);
      pen.fillRect(0, i, SIZE, 4);
    }
    strokes(pen, {
      n: 90,
      long: 160,
      wide: 24,
      turn: 1.4,
      wild: 0.3,
      strength: 0.13,
    });
  },
  (pen) => {
    grain(pen, 70, 20, 0.35, 16);
    grain(pen, 100, 7, 0.95, 16);
  },
  (pen) => {
    strokes(pen, {
      n: 300,
      long: 60,
      wide: 20,
      turn: 0.3,
      wild: 1.5,
      strength: 0.24,
    });
    for (let i = 0; i < 9; i++) crack(pen, between(60, 170), 0.5);
  },
  planks,
];

function paintAll() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const pen = /** @type {Pen} */ (
    canvas.getContext("2d", { willReadFrequently: true })
  );
  const data = new Uint8Array(SIZE * SIZE * 4 * PAINTERS.length);
  PAINTERS.forEach((painter, i) => {
    pen.fillStyle = grey(196);
    pen.fillRect(0, 0, SIZE, SIZE);
    painter(pen);
    data.set(pen.getImageData(0, 0, SIZE, SIZE).data, i * SIZE * SIZE * 4);
  });
  const map = new THREE.DataArrayTexture(data, SIZE, SIZE, PAINTERS.length);
  map.format = THREE.RGBAFormat;
  map.type = THREE.UnsignedByteType;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 8;
  map.needsUpdate = true;
  return map;
}
export const U_SKINS = { skins: { value: paintAll() } };

// ---- which part of the painting goes where --------------------------------------------
/** these run on from one block to the next, so they follow the world */
const RUNS_ON = [STONE, PLASTER];
/** @param {THREE.BufferGeometry} g the size of a solid along its own axes */
function sizeOf(g) {
  const p = /** @type {any} */ (g).parameters;
  if (p?.width && p.depth) return [p.width, p.height, p.depth];
  if (!g.boundingBox) g.computeBoundingBox();
  const { min, max } = /** @type {THREE.Box3} */ (g.boundingBox);
  return [max.x - min.x, max.y - min.y, max.z - min.z];
}

/** a flat sided solid: each face shows the painting square on, its length along the grain */
function onFaces(
  /** @type {ArrayLike<number>} */ position,
  /** @type {ArrayLike<number>} */ normal,
  /** @type {number[] | null} */ size,
  /** @type {(i: number, u: number, v: number) => void} */ put,
) {
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = [
      Math.abs(normal[i]),
      Math.abs(normal[i + 1]),
      Math.abs(normal[i + 2]),
    ];
    const n = y > x && y > z ? 1 : x > z ? 0 : 2;
    let u = n === 0 ? 2 : 0,
      v = n === 1 ? 2 : 1;
    if (size && size[u] > size[v]) [u, v] = [v, u];
    put(i / 3, position[i + u], position[i + v]);
  }
}

/**
 * Where on its painting each corner of a solid is: (u, v, skin), written into
 * `out` from corner `at`.
 * @param {THREE.BufferGeometry} g already where it stands, except `own`
 * @param {ArrayLike<number>} own its corners before that
 * @param {ArrayLike<number>} ownNormal
 * @param {number} skin
 * @param {Float32Array} out
 * @param {number} at
 */
export function skinOn(g, own, ownNormal, skin, out, at) {
  const covers = COVERS[skin],
    [du, dv] = [((at * 0.37) % 1) * 7, ((at * 0.61) % 1) * 7]; // no two alike
  const put = (
    /** @type {number} */ i,
    /** @type {number} */ u,
    /** @type {number} */ v,
  ) => {
    const k = (at + i) * 3;
    out[k] = u / covers;
    out[k + 1] = -v / covers; // the top of a painting is up
    out[k + 2] = skin;
  };
  const position = g.attributes.position.array,
    normal = g.attributes.normal.array,
    p = /** @type {any} */ (g).parameters;
  const round = p?.radialSegments || p?.radius || p?.tube || p?.points;
  if (!round || !g.attributes.uv) {
    if (RUNS_ON.includes(skin)) onFaces(position, normal, null, put);
    else
      onFaces(own, ownNormal, sizeOf(g), (i, u, v) => put(i, u + du, v + dv));
    return;
  }
  const uv = g.attributes.uv.array,
    wide = p.radiusBottom ?? p.radius ?? 0.3,
    turns = Math.max(1, Math.round((TAU * wide) / covers)) * covers; // whole paintings round it
  const tall = p.height ?? wide * 3;
  for (let i = 0; i < uv.length / 2; i++)
    put(
      i,
      uv[i * 2] * turns,
      RUNS_ON.includes(skin) ? position[i * 3 + 1] : uv[i * 2 + 1] * tall + dv,
    );
}

// ---- in the shaders (the node twin is in gpu/nodes.js) ----------------------------------
export const SKIN_GLSL = `uniform sampler2DArray skins; varying vec3 vSkin;
  float skinTone = 0.0;
  const float RELIEF[${RELIEF.length}] = float[](${RELIEF.map((r) => r.toFixed(4)).join(", ")});
  vec3 skinAt(vec2 at) { return texture(skins, vec3(at, floor(vSkin.z + 0.5))).rgb; }
  vec3 raise(vec3 n, vec3 p, float face) {   // tilt the normal by the relief
    float deep = RELIEF[int(vSkin.z + 0.5)];
    float right = skinAt(vSkin.xy + dFdx(vSkin.xy)).g - skinTone, up = skinAt(vSkin.xy + dFdy(vSkin.xy)).g - skinTone;
    vec3 px = dFdx(p), py = dFdy(p), a = cross(py, n), b = cross(n, px);
    float det = dot(px, a) * face;
    return normalize(abs(det) * n - sign(det) * deep * (right * a + up * b));
  }`;
