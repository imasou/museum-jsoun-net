// The lawn in node form (the GLSL is in grass/shader.js): every blade is placed
// from its seed, wrapped around you, shaped by the wind, the trail and the
// objects it must not grow under.
import {
  Color,
  DoubleSide,
  MeshStandardNodeMaterial,
  attribute,
  cameraPosition,
  clamp,
  cos,
  dot,
  float,
  fract,
  length,
  mix,
  positionGeometry,
  select,
  sin,
  smoothstep,
  texture,
  transformNormalToView,
  varying,
  vec2,
  vec3,
  vec4,
} from "three";
import { GLOW, GROUND } from "../world/materials.js";
import {
  PLATFORM_NORTH,
  PLATFORM_SOUTH,
  PLATFORM_WIDTH,
  glowMats,
} from "../core/config.js";
import { U_GRASS, WIND } from "../grass/mask.js";
import { floorMod } from "./math.js";
import { cloudTime } from "./uniforms.js";
import { trailLookup } from "./trail.js";

const MASK = U_GRASS.grassMask.value;
const WIDTH = PLATFORM_WIDTH;
const DEPTH = PLATFORM_SOUTH - PLATFORM_NORTH;

// 1 where grass may grow, 0 under objects, with a crisp edge
export function grassOk(xz) {
  const at = vec2(
    xz.x.add(WIDTH / 2).div(WIDTH),
    xz.y.sub(PLATFORM_NORTH).div(DEPTH),
  );
  const inside = at.x
    .greaterThan(0)
    .and(at.x.lessThan(1))
    .and(at.y.greaterThan(0))
    .and(at.y.lessThan(1));
  const mask = smoothstep(0.35, 0.65, texture(MASK, at, 0).r);
  return select(inside, mask, float(0));
}

const ground = new Color(GROUND);
const GROUND_LIN = vec3(ground.r, ground.g, ground.b);
const wind = vec2(WIND.x, WIND.y);

// how much of this ring is here at this distance: it thins out blade by blade
function ringShare(ring, dist) {
  const [inA, inB] = ring.inn;
  const [outA, outB] = ring.out;
  let share = float(1);
  if (outB > outA)
    share = share.mul(float(1).sub(smoothstep(outA, outB, dist)));
  if (inB > inA) share = share.mul(smoothstep(inA, inB, dist));
  return share;
}

// how the wind moves a blade rooted here: the gust, its lean and a flutter
function windAt(root, seed) {
  const phase = dot(root, wind).sub(cloudTime.mul(5)); // gusts travel downwind at 5 m/s
  const side = dot(root, vec2(wind.y.negate(), wind.x));
  const gust = sin(phase.mul(0.09).add(sin(side.mul(0.06)).mul(1.6)))
    .mul(0.5)
    .add(0.5);
  const lean = gust
    .mul(0.6)
    .add(0.2)
    .mul(
      sin(phase.mul(0.31).add(seed.w.mul(6)))
        .mul(0.25)
        .add(0.75),
    );
  const flutter = sin(
    phase.mul(0.9).add(seed.w.mul(40)).add(cloudTime.mul(2)),
  ).mul(0.07);
  return { gust, lean, flutter };
}

function shape(ring) {
  const seed = attribute("seed", "vec4");
  const local = positionGeometry; // x across the blade, y along it (0 to 1)
  const cam = cameraPosition.xz;
  const tile = float(ring.tile);
  const off = floorMod(seed.xy.mul(tile).sub(cam).add(tile.mul(0.5)), tile).sub(
    tile.mul(0.5),
  ); // this blade's spot, wrapped around you
  const root = cam.add(off);
  const dist = length(off);
  const own = fract(
    seed.x.mul(17.3).add(seed.y.mul(131.7)).add(seed.w.mul(7.1)),
  );
  const live = clamp(ringShare(ring, dist).mul(1.2).sub(own).mul(5), 0, 1).mul(
    grassOk(root),
  );
  const widen = dist.mul(0.1).add(1);
  const tall = dist.div(70).add(1); // wider and taller with distance
  let away = vec2(0, 0); // near an object, blades fan away from it
  let trample = vec4(0, 0, 0, 0);
  if (ring.trail) {
    const e = 0.3;
    away = vec2(
      grassOk(root.add(vec2(e, 0))).sub(grassOk(root.sub(vec2(e, 0)))),
      grassOk(root.add(vec2(0, e))).sub(grassOk(root.sub(vec2(0, e)))),
    );
    trample = trailLookup(root.div(64));
  }
  const t = local.y;
  const base = seed.z.mul(0.45).add(0.3).mul(tall).mul(live);
  const height = base.mul(float(1).sub(trample.z.mul(0.8)));
  const yaw = fract(seed.z.mul(91.7).add(seed.w.mul(13.1))).mul(6.2832);
  const across = vec2(cos(yaw), sin(yaw));
  const { gust, lean, flutter } = windAt(root, seed);
  const bend = t.mul(t);
  const spread = local.x.mul(seed.w.mul(0.04).add(0.075)).mul(widen).mul(live);
  const sway = wind
    .mul(lean.add(flutter))
    .mul(height)
    .add(trample.xy.mul(base).mul(0.7))
    .add(away.mul(base).mul(0.9))
    .mul(bend);
  const flat = root.add(across.mul(spread)).add(sway);
  const rise = t
    .mul(height)
    .sub(lean.add(length(trample.xy).mul(0.6)).mul(bend).mul(height).mul(0.3));
  return { position: vec3(flat.x, rise, flat.y), dist, gust, t };
}

export function grassMaterial(ring) {
  const { position, dist, gust, t } = shape(ring);
  const tint = attribute("color", "vec3");
  const far = mix(tint, GROUND_LIN, smoothstep(20, 110, dist).mul(0.65)); // far blades melt into the lawn
  const lit = far.mul(gust.sub(0.35).mul(t).mul(0.5).add(1)); // a gust makes blades brighten
  const material = new MeshStandardNodeMaterial({
    roughness: 1,
    side: DoubleSide,
  });
  material.emissive = new Color(GROUND);
  material.emissiveIntensity = GLOW;
  material.positionNode = position;
  material.colorNode = varying(vec4(lit, 1));
  // blades are lit like the ground, whichever face you see
  material.normalNode = transformNormalToView(vec3(0, 1, 0));
  glowMats.push(material);
  return material;
}
