// @ts-check
// Sky and sea in node form (the GLSL is in world/sky.js).
import { SHAPE } from "../world/island.js";
import {
  BackSide,
  Break,
  Discard,
  Fn,
  If,
  positionGeometry,
  Loop,
  NodeMaterial,
  acos,
  atan2,
  clamp,
  cameraPosition,
  cross,
  dot,
  exp,
  float,
  floor,
  fract,
  length,
  max,
  mix,
  normalize,
  oneMinus,
  positionWorld,
  pow,
  reflect,
  screenCoordinate,
  sin,
  smoothstep,
  step,
  vec2,
  vec3,
  vec4,
} from "three";
import { layoutFn } from "./math.js";
import {} from "../core/config.js";
import { cloudDensity, cloudSun } from "./cloud.js";
import {
  bodyUp,
  cloudTime,
  dusk,
  moon,
  night,
  skySteps,
  sunDir,
} from "./uniforms.js";

const DAY_HAZE = vec3(0.42, 0.63, 0.88);
const NIGHT_SKY = vec3(0.008, 0.012, 0.04);

// ---- the cloud layer, marched along the view ray ----
/**
 * @param {TSLNode} dir
 * @param {TSLNode} ang
 * @param {TSLNode} col
 */
function cloudLayer(dir, ang, col) {
  const cover = float(0).toVar();
  If(skySteps.greaterThan(0.5).and(dir.y.greaterThan(0.04)), () => {
    const t0 = float(35).sub(cameraPosition.y).div(dir.y);
    const dt = float(60).div(dir.y).div(skySteps);
    const grain = dot(screenCoordinate.xy, vec2(0.06711056, 0.00583715));
    const jitter = fract(fract(grain).mul(52.9829189)).mul(0.5).add(0.25);
    const trans = float(1).toVar();
    const lit = float(0).toVar();
    Loop(12, (/** @type {{ i: TSLNode }} */ { i }) => {
      If(float(i).greaterThanEqual(skySteps).or(trans.lessThan(0.02)), () => {
        Break();
      });
      const p = cameraPosition.add(
        dir.mul(t0.add(float(i).add(jitter).mul(dt))),
      );
      const d = cloudDensity(p);
      If(d.greaterThan(0.01), () => {
        const shade = exp(cloudDensity(p.add(sunDir.mul(25))).mul(-4));
        const a = oneMinus(exp(d.mul(dt).mul(-0.09)));
        const height = clamp(p.y.sub(35).div(60), 0, 1);
        lit.addAssign(
          trans
            .mul(a)
            .mul(shade.mul(0.9).add(0.1))
            .mul(height.mul(0.45).add(0.55)),
        );
        trans.mulAssign(oneMinus(a));
      });
    });
    cover.assign(oneMinus(trans));
    const base = mix(
      vec3(0.6, 0.62, 0.72),
      vec3(1),
      clamp(lit.div(max(cover, 0.001)), 0, 1),
    );
    const cloud = base.mul(mix(vec3(1), vec3(0.05, 0.07, 0.13), night)).toVar();
    const glow = exp(ang.mul(-3.5))
      .mul(0.45)
      .mul(oneMinus(cover.mul(0.6)))
      .mul(oneMinus(moon))
      .mul(bodyUp);
    cloud.assign(mix(cloud, vec3(1, 0.92, 0.78), glow));
    col.assign(mix(col, cloud, cover.mul(smoothstep(0.04, 0.2, dir.y))));
  });
  return cover;
}

// ---- long rays fanning out across the whole sky ----
/**
 * @param {TSLNode} dir
 * @param {TSLNode} ang
 * @param {TSLNode} cover
 * @param {TSLNode} col
 */
function skyRays(dir, ang, cover, col) {
  const sx = normalize(cross(vec3(0, 1, 0), sunDir));
  const sy = cross(sunDir, sx);
  const az = atan2(dot(dir, sy), dot(dir, sx));
  const t = cloudTime;
  const wide = pow(
    sin(az.mul(9).add(0.7).add(t.mul(0.02)))
      .mul(0.5)
      .add(0.5),
    2,
  );
  const mid = sin(az.mul(29).add(2).sub(t.mul(0.03)))
    .mul(0.45)
    .add(0.55);
  const low = sin(az.mul(5).add(1).add(t.mul(0.01)))
    .mul(0.55)
    .add(0.45);
  const shine = exp(ang.mul(-4)).add(exp(ang.mul(-0.7)).mul(0.9));
  const strength = clamp(
    max(wide.mul(mid).mul(low), 0)
      .mul(shine)
      .mul(0.6)
      .mul(smoothstep(0, 0.3, dir.y)),
    0,
    0.92,
  )
    .mul(oneMinus(cover.mul(0.65)))
    .mul(smoothstep(0.04, 0.075, ang))
    .mul(oneMinus(moon))
    .mul(bodyUp);
  col.assign(mix(col, vec3(1, 0.8, 0.5), strength));
}

const skyColour = Fn(() => {
  const dir = normalize(positionWorld.sub(cameraPosition)).toVar();
  If(dir.y.lessThan(0), () => {
    Discard();
  });
  const day = mix(vec3(0.05, 0.2, 0.6), DAY_HAZE, exp(dir.y.max(0).mul(-4)));
  const col = mix(day, NIGHT_SKY, night).toVar();
  col.assign(
    mix(col, vec3(1, 0.45, 0.22), dusk.mul(exp(dir.y.mul(-3.5))).mul(0.8)),
  );
  const cell = floor(dir.mul(220));
  const star = step(
    0.997,
    fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))).mul(43758.5453)),
  );
  col.addAssign(
    star
      .mul(night)
      .mul(night)
      .mul(0.8)
      .mul(smoothstep(0.02, 0.2, dir.y)),
  );
  // the sun or moon: a bloom with a disc, drawn first so a cloud in front hides it
  const ang = acos(clamp(dot(dir, sunDir), -1, 1)).toVar();
  const halo = mix(vec3(1, 0.8, 0.5), vec3(0.25, 0.35, 0.6), moon);
  col.assign(
    mix(
      col,
      halo,
      exp(ang.mul(-9))
        .mul(mix(0.9, 0.5, moon))
        .mul(bodyUp),
    ),
  );
  const disc = mix(vec3(1, 0.99, 0.94), vec3(0.72, 0.8, 0.95), moon);
  col.assign(
    mix(col, disc, oneMinus(smoothstep(0.035, 0.05, ang)).mul(bodyUp)),
  );
  const cover = cloudLayer(dir, ang, col);
  skyRays(dir, ang, cover, col);
  return vec4(col, 1);
});

export const skyMaterial = new NodeMaterial();
skyMaterial.fragmentNode = skyColour();
skyMaterial.side = BackSide;
skyMaterial.depthWrite = false;

// ---- the sea ----
// a hash without sin(): many GPUs run WGSL's sin() at low precision for large
// arguments, which turned the noise into visible squares on the sea
const hash2 = layoutFn(
  ([p]) => {
    const q = fract(vec3(p.x, p.y, p.x).mul(0.1031));
    const r = q.add(dot(q, q.yzx.add(33.33)));
    return fract(r.x.add(r.y).mul(r.z));
  },
  {
    name: "hash2",
    type: "float",
    inputs: [{ name: "p", type: "vec2" }],
  },
);
const noise2 = layoutFn(
  ([p]) => {
    const i = floor(p);
    const g = fract(p);
    const f = g.mul(g).mul(float(3).sub(g.mul(2)));
    const at = (/** @type {number} */ x, /** @type {number} */ y) =>
      hash2(i.add(vec2(x, y)));
    return mix(mix(at(0, 0), at(1, 0), f.x), mix(at(0, 1), at(1, 1), f.x), f.y);
  },
  {
    name: "noise2",
    type: "float",
    inputs: [{ name: "p", type: "vec2" }],
  },
);
const fbm2 = layoutFn(
  ([start]) => {
    let p = start;
    let sum = float(0);
    let amp = 0.5;
    for (let octave = 0; octave < 3; octave++) {
      sum = sum.add(noise2(p).mul(amp));
      // turning each octave breaks up any grid
      p = vec2(p.x.mul(1.6).sub(p.y.mul(1.2)), p.x.mul(1.2).add(p.y.mul(1.6)));
      amp *= 0.5;
    }
    return sum;
  },
  {
    name: "fbm2",
    type: "float",
    inputs: [{ name: "start", type: "vec2" }],
  },
);
const swellAt = layoutFn(
  ([p, t]) => {
    const warp = vec2(
      fbm2(p.mul(0.02).add(t.mul(0.01))),
      fbm2(p.mul(0.02).sub(t.mul(0.012)).add(5)),
    );
    const q = p.add(warp.mul(8)); // the swell never tiles
    const big = fbm2(q.mul(0.09).add(vec2(t.mul(0.05), t.mul(0.03))));
    const small = fbm2(q.mul(0.45).sub(vec2(t.mul(0.08), 0)));
    return big.mul(1.6).add(small.mul(0.35));
  },
  {
    name: "swell",
    type: "float",
    inputs: [
      { name: "p", type: "vec2" },
      { name: "t", type: "float" },
    ],
  },
);
const swell = (/** @type {TSLNode} */ p) => swellAt(p, cloudTime);

// the twin of SHORE_GLSL in world/island.js
function inland(/** @type {TSLNode} */ p) {
  const { HALF_X, HALF_Z, BAYS, POWER, COVE, MIDDLE } = SHAPE,
    q = p.sub(vec2(0, MIDDLE)),
    r = length(q).add(0.001),
    a = atan2(q.y, q.x);
  const s = pow(q.div(vec2(HALF_X, HALF_Z)).abs(), vec2(POWER));
  const cove = oneMinus(
    smoothstep(COVE.from, COVE.to, a.sub(Math.PI / 2).abs()),
  );
  const edge = r
    .div(max(pow(s.x.add(s.y), 1 / POWER), 0.001))
    .sub(cove.mul(COVE.deep));
  return BAYS.reduce(
    (sum, [n, high, at]) => sum.add(sin(a.mul(n).add(at)).mul(high)),
    /** @type {TSLNode} */ (edge),
  ).sub(r);
}

const seaColour = Fn(() => {
  // the sea is drawn on a square grid (see nodes.js): cut it back to the round
  // 880 m disc the GLSL version uses, so it has no corners
  If(length(positionGeometry.xy).greaterThan(880), () => {
    Discard();
  });
  const vp = positionWorld;
  const toEye = cameraPosition.sub(vp);
  const dist = length(toEye.xz);
  const V = normalize(toEye);
  const still = oneMinus(smoothstep(60, 500, dist)); // far water goes glassy
  const e = 0.35;
  const h0 = swell(vp.xz);
  const slope = (/** @type {number} */ dx, /** @type {number} */ dz) =>
    swell(vp.xz.add(vec2(dx, dz)))
      .sub(h0)
      .div(e)
      .mul(0.35)
      .mul(still)
      .negate();
  const n = normalize(vec3(slope(e, 0), 1, slope(0, e)));
  const dr = max(inland(vp.xz).negate(), 0); // distance from the beach
  const patches = fbm2(vp.xz.mul(0.012).add(3));
  const col = mix(
    vec3(0.002, 0.014, 0.085),
    vec3(0.006, 0.07, 0.24),
    smoothstep(0.25, 0.7, patches),
  ).toVar();
  col.assign(mix(col, vec3(0.03, 0.3, 0.36), exp(dr.mul(-0.06)).mul(0.8)));
  const fres = pow(oneMinus(max(dot(n, V), 0)), 5);
  col.assign(mix(col, vec3(0.62, 0.76, 0.98), clamp(fres.mul(0.8), 0, 1)));
  col.assign(mix(col, vec3(0.5, 0.6, 0.52), exp(dr.mul(-0.45)).mul(0.55)));
  const wave = dr
    .add(noise2(vp.xz.mul(0.35).add(cloudTime.mul(0.12))).mul(0.9))
    .add(sin(cloudTime.mul(0.7).add(noise2(vp.xz.mul(0.12)).mul(6))).mul(0.5));
  const foam = oneMinus(smoothstep(0.5, 1.7, wave))
    .add(oneMinus(smoothstep(0, 0.5, wave.sub(3.6).abs())).mul(0.5))
    .mul(
      noise2(vp.xz.mul(2.2).add(cloudTime.mul(0.3)))
        .mul(0.55)
        .add(0.45),
    );
  col.assign(mix(col, vec3(1), foam));
  const sunny = cloudSun(vp); // 1 in sunlight, less under a cloud
  col.mulAssign(mix(0.6, 1, sunny));
  col.mulAssign(mix(vec3(1), vec3(0.08, 0.11, 0.22), night));
  const glint = pow(max(dot(reflect(V.negate(), n), sunDir), 0), 220);
  col.addAssign(
    mix(vec3(1, 0.96, 0.88), vec3(0.3, 0.4, 0.65), moon)
      .mul(bodyUp)
      .mul(glint)
      .mul(0.5)
      .mul(sunny),
  );
  const haze = mix(DAY_HAZE, NIGHT_SKY, night);
  col.assign(mix(col, haze, smoothstep(150, 800, dist).mul(0.65)));
  return vec4(col, 1);
});

export const seaMaterial = new NodeMaterial();
seaMaterial.fragmentNode = seaColour();
