// @ts-check
// The light shafts in node form (the GLSL is in world/shafts.js). One difference:
// the GLSL version also asks the sun's shadow map whether light really arrives
// (a shadow node here sent the node builder into endless recursion alongside
// the cloud-shaded sun), so a beam is only limited to its own room and to the
// windows facing the sun.
import {
  DoubleSide,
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
  uniform,
  vec4,
} from "three";
import { cloudSun } from "./cloud.js";
import { rayColour, rayK } from "./uniforms.js";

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
    .mul(cloudSun(positionWorld))
    .mul(rayK)
    .mul(fade)
    .mul(select(inside, float(1), float(0)));
  const material = new NodeMaterial();
  material.fragmentNode = vec4(rayColour, alpha);
  material.transparent = true;
  material.depthWrite = false;
  material.side = DoubleSide;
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
