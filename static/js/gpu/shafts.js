// @ts-check
// The light shafts in node form (the GLSL is in world/shafts.js).
import {
  DoubleSide,
  Fn,
  NodeMaterial,
  abs,
  attribute,
  cameraPosition,
  distance,
  dot,
  float,
  normalWorld,
  normalize,
  pow,
  positionWorld,
  select,
  smoothstep,
  texture,
  uniform,
  vec3,
  vec4,
} from "three";
import { onWebGPU } from "../core/renderer.js";
import { sun } from "../world/light.js";
import { cloudOver } from "./cloudmap.js";
import { rayColour, rayK, shadowsOn } from "./uniforms.js";

// 1 where the sun's shadow map says light arrives. It reads the map itself: a
// shadow node here sends the node builder into endless recursion alongside the
// cloud-shaded sun. The body runs when the beams are first drawn, after the
// halls, so the map exists by then (unless shadows are off).
const sunArrives = Fn(() => {
  const depth = sun.shadow.map?.depthTexture;
  if (!depth) return float(1);
  const at = uniform(sun.shadow.matrix).mul(vec4(positionWorld, 1));
  // stored upside down, and with a depth from -1 to 1 on WebGPU
  const z = (onWebGPU ? at.z.mul(2).sub(1) : at.z).add(sun.shadow.bias);
  const lit = texture(depth, vec3(at.x, at.y.oneMinus(), 0).xy).compare(z);
  return select(shadowsOn.greaterThan(0.5), lit, float(1));
});

function shaftMaterial(/** @type {ShaderMaterial} */ old) {
  const lo = uniform(old.uniforms.lo.value);
  const hi = uniform(old.uniforms.hi.value);
  const along = attribute("along", "float");
  const fade = attribute("fade", "float");
  const eye = normalize(cameraPosition.sub(positionWorld));
  const facing = pow(abs(dot(normalize(normalWorld), eye)), 1.2);
  const near = smoothstep(1.5, 6, distance(cameraPosition, positionWorld));
  const p = positionWorld;
  const inside = p.x
    .greaterThanEqual(lo.x)
    .and(p.y.greaterThanEqual(lo.y))
    .and(p.z.greaterThanEqual(lo.z))
    .and(p.x.lessThanEqual(hi.x))
    .and(p.y.lessThanEqual(hi.y))
    .and(p.z.lessThanEqual(hi.z));
  const alpha = facing
    .mul(float(1).sub(along))
    .mul(smoothstep(0, 0.15, along))
    .mul(near)
    .mul(sunArrives())
    .mul(cloudOver(positionWorld))
    .mul(rayK)
    .mul(fade)
    .mul(select(inside, float(1), float(0)));
  const material = new NodeMaterial();
  material.fragmentNode = vec4(rayColour, alpha);
  material.transparent = true;
  material.depthWrite = false;
  material.side = DoubleSide;
  material.forceSinglePass = true; // not back faces, then front ones
  return material;
}

// every hall shares one shader material: give each its node twin
/** @typedef {import("three").ShaderMaterial} ShaderMaterial */
/** @typedef {import("three").Mesh<any, ShaderMaterial | NodeMaterial>} Beam */
export function swapShafts(/** @type {import("three").Group} */ rays) {
  /** @type {Map<ShaderMaterial, NodeMaterial>} */
  const twins = new Map();
  for (const child of rays.children) {
    const mesh = /** @type {Beam} */ (child);
    const old = /** @type {ShaderMaterial} */ (mesh.material);
    let twin = twins.get(old);
    if (!twin) twins.set(old, (twin = shaftMaterial(old)));
    mesh.material = twin;
  }
}
