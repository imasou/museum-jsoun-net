// @ts-check
// The pollen in node form (the GLSL is in grass/motes.js). WebGPU draws points
// one pixel wide, so each mote is a small camera-facing quad instead.
import {
  BufferAttribute,
  BufferGeometry,
  Mesh,
  NodeMaterial,
  abs,
  attribute,
  cameraPosition,
  cameraProjectionMatrix,
  cameraViewMatrix,
  clamp,
  float,
  length,
  max,
  screenSize,
  mix,
  step,
  sin,
  smoothstep,
  texture,
  varying,
  vec2,
  vec3,
  vec4,
} from "three";
import { WIND } from "../grass/mask.js";
import { moteGeo } from "../grass/motes.js";
import { scene } from "../core/renderer.js";
import { U_GRASS } from "../grass/mask.js";
import {
  PLATFORM_NORTH,
  PLATFORM_SOUTH,
  PLATFORM_WIDTH,
} from "../core/config.js";
import { floorMod } from "./math.js";
import { cloudTime } from "./uniforms.js";

const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];
const BOX = 64;
const HEIGHT = 8;

function quads() {
  const seeds = moteGeo.attributes.seed.array;
  const n = seeds.length / 3;
  const seed = new Float32Array(n * 12);
  const corner = new Float32Array(n * 8);
  const index = [];
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < 4; c++) {
      seed.set(seeds.subarray(i * 3, i * 3 + 3), (i * 4 + c) * 3);
      corner.set(CORNERS[c], (i * 4 + c) * 2);
    }
    const b = i * 4;
    index.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const geo = new BufferGeometry();
  geo.setAttribute(
    "position",
    new BufferAttribute(new Float32Array(n * 12), 3),
  );
  geo.setAttribute("seed", new BufferAttribute(seed, 3));
  geo.setAttribute("corner", new BufferAttribute(corner, 2));
  geo.setIndex(index);
  return geo;
}

const MASK = U_GRASS.grassMask.value;

// 1 over the lawn, 0 under the halls (the same lookup the blades use)
/**
 * @param {{ x: { add: (arg0: number) => { (): any; new (): any; div: { (arg0: number): any; new (): any; }; }; }; z: { sub: (arg0: number) => { (): any; new (): any; div: { (arg0: number): any; new (): any; }; }; }; }} p
 */
function lawn(p) {
  const at = vec2(
    p.x.add(PLATFORM_WIDTH / 2).div(PLATFORM_WIDTH),
    p.z.sub(PLATFORM_NORTH).div(PLATFORM_SOUTH - PLATFORM_NORTH),
  );
  const inside = step(0, at.x)
    .mul(step(at.x, 1))
    .mul(step(0, at.y))
    .mul(step(at.y, 1));
  return inside.mul(smoothstep(0.35, 0.65, texture(MASK, at, 0).r));
}

function material() {
  const seed = attribute("seed", "vec3");
  const corner = attribute("corner", "vec2");
  const drift = vec2(WIND.x, WIND.y).mul(4.5).mul(cloudTime);
  const off = floorMod(
    seed.xz
      .mul(BOX)
      .add(drift)
      .sub(cameraPosition.xz)
      .add(BOX / 2),
    float(BOX),
  ).sub(BOX / 2);
  const bob = sin(cloudTime.mul(1.3).add(seed.x.mul(40))).mul(0.35);
  const wp = vec3(
    cameraPosition.x.add(off.x),
    seed.y.mul(HEIGHT).add(0.3).add(bob),
    cameraPosition.z.add(off.y),
  );
  const edge = max(abs(off.x), abs(off.y)).div(BOX / 2);
  const fadeEdge = float(1).sub(smoothstep(0.55, 0.95, edge));
  const ok = mix(lawn(wp), float(1), step(5, wp.y));
  const alpha = varying(fadeEdge.mul(ok).mul(0.8));
  const view = cameraViewMatrix.mul(vec4(wp, 1));
  const depth = max(view.z.negate(), 0.5);
  const size = clamp(float(34).div(depth), 1.5, 5); // pixels across
  const perPixel = depth
    .mul(2)
    .div(screenSize.y.mul(cameraProjectionMatrix[1].y));
  const right = vec3(
    cameraViewMatrix[0].x,
    cameraViewMatrix[1].x,
    cameraViewMatrix[2].x,
  );
  const up = vec3(
    cameraViewMatrix[0].y,
    cameraViewMatrix[1].y,
    cameraViewMatrix[2].y,
  );
  const reach = size.mul(perPixel).mul(0.5);
  const material = new NodeMaterial();
  material.positionNode = wp.add(
    right.mul(corner.x).add(up.mul(corner.y)).mul(reach),
  );
  const d = length(varying(corner)).mul(0.5);
  material.fragmentNode = vec4(
    1,
    0.96,
    0.8,
    float(1)
      .sub(smoothstep(0.15, 0.5, d))
      .mul(alpha),
  );
  material.transparent = true;
  material.depthWrite = false;
  return material;
}

export function moteMesh() {
  const mesh = new Mesh(quads(), material());
  mesh.frustumCulled = false;
  scene.add(mesh);
  return mesh;
}
