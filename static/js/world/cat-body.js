// @ts-check
// What the cat looks like. It sends where the parts of its body are, which are
// plain capsules; over them goes one skin: tubes with a smooth bend from part to
// part for the trunk, the tail and the legs, made again for every pose, and a head.
import * as THREE from "three";
import { PER_SEGMENT } from "../net/playback.js";
import { std } from "./clouds.js";
import { GLOW } from "./materials.js";

/** @typedef {import("../../../types/protocol").CatSegment} CatSegment */
/** a place a tube goes through, in the axes of a part, and how thick it is there
 * @typedef {{ part: string, at: [number, number, number], r: number }} Knot */
/** @typedef {{ knots: Knot[], rings: number,
 *   colour: (along: number, up: number) => THREE.Color }} Tube */

const GINGER = new THREE.Color(0xc98a4b),
  STRIPE = new THREE.Color(0xa0662f),
  CREAM = new THREE.Color(0xf0e2c8),
  NOSE = new THREE.Color(0xb9766a),
  DARK = new THREE.Color(0x15120f);
const TAU = Math.PI * 2,
  SIDES = 12,
  CAP = [0, 0.38, 0.71, 0.92]; // how wide the rings of a round end are

const step = (/** @type {number} */ v, /** @type {number} */ a, b = a + 0.1) =>
  THREE.MathUtils.smoothstep(v, a, b);
const blend = (
  /** @type {THREE.Color} */ a,
  /** @type {THREE.Color} */ b,
  /** @type {number} */ k,
) => a.clone().lerp(b, k);

/** @type {(part: string, x: number, y: number, r: number) => Knot} */
const knot = (part, x, y, r) => ({ part, at: [x, y, 0], r });
/** ginger with darker stripes across the back, and cream underneath */
const coat = (/** @type {number} */ along, /** @type {number} */ up) =>
  blend(
    blend(
      GINGER,
      STRIPE,
      0.8 * step(Math.sin(along * 44), 0.3, 0.7) * step(up, 0, 0.5),
    ),
    CREAM,
    step(-up, 0.45, 0.8),
  );

/** @type {Tube[]} */
const TUBES = [
  {
    knots: [
      knot("pelvis", -0.06, 0, 0.043),
      knot("pelvis", 0, 0, 0.055),
      knot("lumbar", 0, -0.004, 0.056),
      knot("thorax", -0.03, -0.004, 0.06),
      knot("thorax", 0.05, 0, 0.055),
      knot("neck", 0, 0, 0.04),
      knot("head", -0.02, 0, 0.034),
    ],
    rings: 34,
    colour: coat,
  },
  {
    knots: [
      knot("pelvis", -0.06, 0.015, 0.018),
      knot("tail1", 0, 0, 0.016),
      knot("tail2", 0, 0, 0.016),
      knot("tail3", 0, 0, 0.016),
      knot("tail3", -0.04, 0, 0.013),
    ],
    rings: 22,
    colour: (along) =>
      along > 0.86
        ? CREAM
        : blend(GINGER, STRIPE, 0.8 * step(Math.sin(along * 36), 0.2, 0.6)),
  },
  ...["LF", "RF", "LH", "RH"].map((leg) => {
    const [long, foot, thigh] = leg.endsWith("F")
      ? [0.0355, 0.018, 0.03]
      : [0.037, 0.022, 0.035];
    return {
      knots: [
        knot(`${leg}.girdle`, 0, 0, thigh),
        knot(`${leg}.upper`, 0, 0, thigh * 0.85),
        knot(`${leg}.lower`, 0, long, 0.02),
        knot(`${leg}.lower`, 0, -long, 0.016),
        knot(`${leg}.paw`, 0, 0, 0.016),
        knot(`${leg}.paw`, 0.008, -foot, 0.018),
      ],
      rings: 18,
      colour: (/** @type {number} */ along) =>
        blend(GINGER, CREAM, step(along, 0.74, 0.82)),
    };
  }),
];

const fur = std(0xffffff, 0.95, GLOW);
fur.vertexColors = true;

/** the rings of each tube: how far along it, how wide, and which end they round off */
const ROWS = TUBES.map(({ rings }) => [
  ...CAP.map((wide) => ({ t: 0, wide, end: -1 })),
  ...Array.from({ length: rings }, (_, i) => ({
    ...{ t: i / (rings - 1), wide: 1, end: 0 },
  })),
  ...CAP.map((wide) => ({ t: 1, wide, end: 1 })).reverse(),
]);
/** all the tubes as one mesh, still without a shape */
function skin() {
  /** @type {number[]} */ const colours = [],
    /** @type {number[]} */ triangles = [];
  let n = 0;
  TUBES.forEach(({ colour }, i) =>
    ROWS[i].forEach(({ t }, row, { length }) => {
      for (let k = 0; k < SIDES; k++, n++) {
        colours.push(...colour(t, Math.cos((k / SIDES) * TAU)).toArray());
        if (row === length - 1) continue;
        const next = k === SIDES - 1 ? n + 1 - SIDES : n + 1;
        triangles.push(n, next, n + SIDES, next, next + SIDES, n + SIDES);
      }
    }),
  );
  const geo = new THREE.BufferGeometry(),
    blank = () => new THREE.BufferAttribute(new Float32Array(n * 3), 3);
  geo.setAttribute("position", blank());
  geo.setAttribute("normal", blank());
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  geo.setIndex(triangles);
  const mesh = new THREE.Mesh(geo, fur);
  mesh.frustumCulled = false; // its bounds change with every pose
  return mesh;
}

/** where each knot is now, and which way the right of the cat is there */
const points = TUBES.map(({ knots }) =>
  knots.map(() => ({ p: new THREE.Vector3(), side: new THREE.Vector3() })),
);
const at = new THREE.Vector3(),
  way = new THREE.Vector3(),
  side = new THREE.Vector3(),
  up = new THREE.Vector3(),
  out = new THREE.Vector3(),
  turn = new THREE.Quaternion();
/** set the above to where a smooth line through the knots of a tube is at t, 0 to
 * 1, and the way it goes there @returns {number} how thick the tube is */
function follow(/** @type {number} */ tube, /** @type {number} */ t) {
  const list = points[tube],
    { knots } = TUBES[tube],
    last = list.length - 1,
    i = Math.min(last - 1, Math.floor(t * last)),
    u = t * last - i;
  const [u2, u3] = [u * u, u * u * u];
  // Catmull and Rom's weights of the four knots around, and how fast they change
  const weights = [
      ...[-u + 2 * u2 - u3, 2 - 5 * u2 + 3 * u3],
      ...[u + 4 * u2 - 3 * u3, u3 - u2],
    ],
    speeds = [
      ...[-1 + 4 * u - 3 * u2, -10 * u + 9 * u2],
      ...[1 + 8 * u - 9 * u2, 3 * u2 - 2 * u],
    ];
  at.set(0, 0, 0);
  way.set(0, 0, 0);
  for (let k = 0; k < 4; k++) {
    const { p } = list[Math.max(0, Math.min(last, i - 1 + k))];
    at.addScaledVector(p, weights[k] / 2);
    way.addScaledVector(p, speeds[k] / 2);
  }
  way.normalize();
  side.copy(list[i].side).lerp(list[i + 1].side, u);
  side.addScaledVector(way, -side.dot(way)).normalize();
  up.crossVectors(side, way);
  return knots[i].r + (knots[i + 1].r - knots[i].r) * u2 * (3 - 2 * u);
}
/** bend the skin to a pose, seen from (x, z)
 * @param {THREE.BufferGeometry} geo @param {Map<string, number>} index
 * @param {Float32Array} pose @param {number} x @param {number} z */
function bend(geo, index, pose, x, z) {
  const { position, normal } = geo.attributes;
  let n = 0;
  TUBES.forEach(({ knots }, tube) => {
    points[tube].forEach((point, i) => {
      const j = (index.get(knots[i].part) ?? 0) * PER_SEGMENT;
      turn.fromArray(pose, j + 3);
      point.p.fromArray(knots[i].at).applyQuaternion(turn);
      point.p.x += pose[j] - x;
      point.p.y += pose[j + 1];
      point.p.z += pose[j + 2] - z;
      point.side.set(0, 0, 1).applyQuaternion(turn);
    });
    for (const { t, wide, end } of ROWS[tube]) {
      const r = follow(tube, t),
        beyond = end * Math.sqrt(1 - wide * wide);
      for (let s = 0; s < SIDES; s++, n++) {
        const a = (s / SIDES) * TAU;
        out.copy(way).multiplyScalar(beyond);
        out.addScaledVector(up, Math.cos(a) * wide);
        out.addScaledVector(side, Math.sin(a) * wide);
        normal.setXYZ(n, out.x, out.y, out.z);
        out.multiplyScalar(r).add(at);
        position.setXYZ(n, out.x, out.y, out.z);
      }
    }
  });
  position.needsUpdate = normal.needsUpdate = true;
}

/** a lump of one colour, stretched */
function lump(
  /** @type {THREE.BufferGeometry} */ geo,
  /** @type {THREE.Color} */ color,
  /** @type {[number, number, number]} */ at,
  /** @type {[number, number, number]} */ size,
) {
  const o = new THREE.Mesh(geo, std(color, 0.9, color === DARK ? 0 : GLOW));
  o.position.set(...at);
  o.scale.set(...size);
  return o;
}
/** it looks along x */
function makeHead() {
  const group = new THREE.Group(),
    ball = new THREE.SphereGeometry(1, 20, 14),
    ear = new THREE.ConeGeometry(1, 1, 4).translate(0, 0.5, 0);
  const eyes = [-1, 1].map((s) =>
    lump(ball, DARK, [0.037, 0.012, s * 0.023], [0.008, 0.011, 0.008]),
  );
  group.add(
    lump(ball, GINGER, [0, 0.003, 0], [0.05, 0.045, 0.05]),
    lump(ball, CREAM, [0.036, -0.014, 0], [0.025, 0.018, 0.026]),
    lump(ball, NOSE, [0.059, -0.005, 0], [0.006, 0.005, 0.008]),
    ...eyes,
    ...[-1, 1].map((s) => {
      const o = lump(
        ear,
        STRIPE,
        [-0.004, 0.03, s * 0.026],
        [0.014, 0.046, 0.024],
      );
      o.rotation.x = s * 0.35;
      return o;
    }),
  );
  group.scale.setScalar(1.12);
  return { group, eyes };
}

/** the parts as they are, for a body of which the names say nothing to us */
function plainBody(/** @type {CatSegment[]} */ segments) {
  const group = new THREE.Group();
  const parts = segments.map(({ shapes }) => {
    const part = new THREE.Group();
    for (const { shape: o, offset } of shapes) {
      const geo =
        o.kind === "capsule"
          ? new THREE.CapsuleGeometry(o.radius, 2 * o.halfHeight, 6, 14)
          : new THREE.SphereGeometry(o.radius, 14, 10);
      if (o.kind === "capsule" && o.axis === "x") geo.rotateZ(Math.PI / 2);
      if (o.kind === "capsule" && o.axis === "z") geo.rotateX(Math.PI / 2);
      geo.translate(offset.x, offset.y, offset.z);
      part.add(new THREE.Mesh(geo, std(GINGER, 0.95, GLOW)));
    }
    group.add(part);
    return part;
  });
  /** @param {Float32Array} pose @param {number} x @param {number} z */
  const move = (pose, x, z) =>
    parts.forEach((part, i) => {
      part.position.fromArray(pose, i * PER_SEGMENT);
      part.position.x -= x;
      part.position.z -= z;
      part.quaternion.fromArray(pose, i * PER_SEGMENT + 3);
    });
  return { group, move, shut: () => {} };
}

/** a body for these parts. `move` puts it in a pose, seen from (x, z); `shut`
 * closes its eyes @param {CatSegment[]} segments */
export function catBody(segments) {
  const index = new Map(segments.map(({ name }, i) => [name, i]));
  const known = TUBES.every(({ knots }) =>
    knots.every((k) => index.has(k.part)),
  );
  const body = known ? furredBody(index) : plainBody(segments);
  body.group.traverse((o) => {
    o.castShadow = o.receiveShadow = true;
    o.userData.moves = true;
  });
  return body;
}
function furredBody(/** @type {Map<string, number>} */ index) {
  const group = new THREE.Group(),
    mesh = skin(),
    head = makeHead(),
    first = (index.get("head") ?? 0) * PER_SEGMENT;
  group.add(mesh, head.group);
  /** @param {Float32Array} pose @param {number} x @param {number} z */
  const move = (pose, x, z) => {
    bend(mesh.geometry, index, pose, x, z);
    const [u, v, w] = pose.subarray(first, first + 3);
    head.group.position.set(u - x, v, w - z);
    head.group.quaternion.fromArray(pose, first + 3);
  };
  const shut = (/** @type {boolean} */ closed) => {
    for (const eye of head.eyes) eye.scale.y = closed ? 0.0015 : 0.011;
  };
  return { group, move, shut };
}

const fish = (() => {
  const s = new THREE.Shape();
  s.moveTo(0.05, 0);
  s.quadraticCurveTo(0.01, 0.034, -0.03, 0.006);
  s.lineTo(-0.055, 0.022);
  s.lineTo(-0.048, 0);
  s.lineTo(-0.055, -0.022);
  s.lineTo(-0.03, -0.006);
  s.quadraticCurveTo(0.01, -0.034, 0.05, 0);
  return new THREE.ExtrudeGeometry(s, {
    ...{ depth: 0.008, bevelSize: 0.004, bevelThickness: 0.005 },
    ...{ bevelSegments: 2, curveSegments: 8 },
  })
    .rotateX(-Math.PI / 2)
    .translate(0, 0.006, 0);
})();
const scales = std(0x9fb0b5, 0.6, GLOW);
/** a little dried fish, lying flat */
export function morsel() {
  const o = new THREE.Mesh(fish, scales);
  o.castShadow = o.receiveShadow = true;
  o.userData.moves = true;
  return o;
}
