// @ts-check
// The lawn in node form (the GLSL is in grass/shader.js): every blade is placed
// from its seed, wrapped around you, shaped by the wind, the trail and the
// objects it must not grow under.
import {
  Color,
  If,
  Vector2,
  DoubleSide,
  MeshStandardNodeMaterial,
  attribute,
  cameraPosition,
  clamp,
  cos,
  diffuseColor,
  dot,
  faceDirection,
  float,
  fract,
  length,
  materialEmissive,
  mix,
  positionGeometry,
  select,
  sin,
  smoothstep,
  texture,
  uniform,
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
  U_LAMP,
  glowMats,
} from "../core/config.js";
import { LAMP_MOST, U_GRASS, WIND } from "../grass/mask.js";
import { LAND } from "../world/island.js";
import { floorMod, wrappedSin, nodeFn } from "./math.js";
import { cloudTime } from "./uniforms.js";
import { trailLookup } from "./trail.js";

/** @typedef {import("../grass/blades.js").GrassRing} GrassRing */

const MASK = U_GRASS.grassMask.value;
const WIDTH = PLATFORM_WIDTH;
const DEPTH = PLATFORM_SOUTH - PLATFORM_NORTH;

// x: 1 where grass may grow, 0 under objects, with a crisp edge; yz: which way
// blades fan out near an object; w: lamplight
function lawnAt(/** @type {TSLNode} */ xz) {
  const at = vec2(
    xz.x.add(WIDTH / 2).div(WIDTH),
    xz.y.sub(PLATFORM_NORTH).div(DEPTH),
  );
  const inside = at.x
    .greaterThan(0)
    .and(at.x.lessThan(1))
    .and(at.y.greaterThan(0))
    .and(at.y.lessThan(1));
  const lawn = texture(MASK, at, 0).toVar();
  const free = smoothstep(0.35, 0.65, lawn.r);
  const fan = lawn.gb.mul(255).sub(128).div(127);
  return select(
    inside,
    vec4(free, fan, lawn.a.mul(LAMP_MOST)),
    vec4(1, 0, 0, 0),
  );
}

// x: how high the ground is; y: how much grass grows there
const landAt = (/** @type {TSLNode} */ xz) =>
  texture(
    U_GRASS.grassLand.value,
    xz.sub(vec2(LAND.x0 - 0.5, LAND.z0 - 0.5)).div(vec2(LAND.nx, LAND.nz)),
    0,
  ).xy;

const ground = new Color(GROUND);
const GROUND_LIN = vec3(ground.r, ground.g, ground.b);
const wind = vec2(WIND.x, WIND.y);

// One material for all three rings, so WebGPU builds one pipeline instead of
// three: what differs per ring are uniforms, read from the mesh being drawn.
/** @returns {GrassRing} the ring of the mesh being drawn */
const ringOf = (/** @type {import("three").NodeFrame} */ { object }) =>
  /** @type {import("three").Object3D} */ (object).userData.ring;
const perRing = (/** @type {(ring: GrassRing) => number} */ read) =>
  uniform(0).onObjectUpdate((frame) => read(ringOf(frame)));
const tile = perRing((ring) => ring.tile);
const inner = uniform(new Vector2()).onObjectUpdate((frame) =>
  inner.value.set(...ringOf(frame).inn),
);
const outer = uniform(new Vector2()).onObjectUpdate((frame) =>
  outer.value.set(...ringOf(frame).out),
);
const trailed = perRing((ring) => ring.trail);

// how much of this ring is here at this distance: it thins out blade by blade
function ringShare(/** @type {TSLNode} */ dist) {
  const fadeOut = select(
    outer.y.greaterThan(outer.x),
    float(1).sub(smoothstep(outer.x, outer.y, dist)),
    float(1),
  );
  const fadeIn = select(
    inner.y.greaterThan(inner.x),
    smoothstep(inner.x, inner.y, dist),
    float(1),
  );
  return fadeOut.mul(fadeIn);
}

// the inner ring only: trampled? (xy: pushed away from your path, z: how flat)
const trampled = nodeFn(([root]) => {
  const trample = vec4(0, 0, 0, 0).toVar();
  If(trailed.greaterThan(0.5), () => {
    trample.assign(trailLookup(root.div(64)));
  });
  return trample;
});

// how the wind moves a blade rooted here: the gust, its lean and a flutter
function windAt(/** @type {TSLNode} */ root, /** @type {TSLNode} */ seed) {
  const sin = wrappedSin;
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

function shape() {
  const seed = attribute("seed", "vec4");
  const local = positionGeometry; // x across the blade, y along it (0 to 1)
  const cam = cameraPosition.xz;
  const off = floorMod(seed.xy.mul(tile).sub(cam).add(tile.mul(0.5)), tile).sub(
    tile.mul(0.5),
  ); // this blade's spot, wrapped around you
  const root = cam.add(off);
  const dist = length(off);
  const own = fract(
    seed.x.mul(17.3).add(seed.y.mul(131.7)).add(seed.w.mul(7.1)),
  );
  const lawn = lawnAt(root).toVar();
  const land = landAt(root).toVar();
  const live = clamp(ringShare(dist).mul(1.2).sub(own).mul(5), 0, 1).mul(
    lawn.x.mul(smoothstep(0.3, 0.8, land.y)),
  );
  const widen = dist.mul(0.15).add(1);
  const tall = dist.div(70).add(1); // wider and taller with distance
  // the inner ring only: near an object, blades fan away from it
  const away = select(trailed.greaterThan(0.5), lawn.yz, vec2(0));
  const trample = trampled(root);
  const t = local.y;
  // longer, drier grass grows in patches
  const patchy = sin(root.x.mul(0.31).add(sin(root.y.mul(0.17)).mul(2)))
    .mul(sin(root.y.mul(0.27).add(1.3)))
    .mul(0.5)
    .add(0.5);
  const base = seed.z
    .mul(0.3)
    .add(0.26)
    .add(seed.w.mul(seed.w).mul(patchy).mul(0.34))
    .mul(tall)
    .mul(live);
  const dry = smoothstep(0.62, 1, seed.w.mul(0.55).add(patchy.mul(0.5)));
  const height = base.mul(float(1).sub(trample.z.mul(0.8)));
  const yaw = fract(seed.z.mul(91.7).add(seed.w.mul(13.1))).mul(6.2832);
  const across = vec2(cos(yaw), sin(yaw));
  const { gust, lean, flutter } = windAt(root, seed);
  const bend = t.mul(t);
  const spread = local.x.mul(seed.w.mul(0.034).add(0.042)).mul(widen).mul(live);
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
  const lamp = lawn.w.mul(t.mul(0.55).add(0.45)); // less of it down among the blades
  return {
    position: vec3(flat.x, rise.add(land.x), flat.y),
    dist,
    gust,
    t,
    lamp,
    dry,
    own,
  };
}

export function grassMaterial() {
  const { position, dist, gust, t, lamp, dry, own } = shape();
  const straw = vec3(0.42, 0.33, 0.13).mul(t.add(0.35));
  const tint = mix(attribute("color", "vec3"), straw, dry.mul(0.75)).mul(
    own.mul(0.44).add(0.78),
  ); // no two blades quite alike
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
  // blades are lit like the ground, whichever face you see: Three turns the
  // normal round on a back face, so turn it round once more
  material.normalNode = transformNormalToView(vec3(0, 1, 0)).mul(faceDirection);
  material.emissiveNode = materialEmissive.add(
    diffuseColor.rgb.mul(uniform(U_LAMP.value)).mul(varying(lamp)),
  );
  glowMats.push(material);
  return material;
}
