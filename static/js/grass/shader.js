// @ts-check
// GLSL added to the standard material to shape and sway the blades.
import * as THREE from "three";
import { BENDS, CUBE_GLSL, STRAIGHT } from "../core/planets.js";
import { WIND_GLSL } from "../world/clouds.js";
import { CELLS } from "../world/land.js";
import { GROUND } from "../world/materials.js";
import { HALF } from "./mask.js";
import { STEPS } from "./trail.js";

const GROUND_LIN = new THREE.Color(GROUND)
  .toArray()
  .map((/** @type {number} */ v) => v.toFixed(3))
  .join(", "); // the lawn colour in the shader's linear space
export const BARE = 24; // bare places on a planet, at most
const N = (CELLS + 1).toFixed(1);

/** the ground of the planet you are on, in its own axes: \`ball\` is its middle, \`eye\` where you look from, \`shape\` its cut
 * (metres), height of the level part, radius */
export const GROUND_GLSL = `uniform sampler2D landMap, lawnMask; uniform vec3 ball, eye; uniform vec4 shape; uniform vec4 bare[${BARE}]; uniform vec4 track;
  ${CUBE_GLSL}
  // x: how far the ground is from the middle, y: how much grass, z: lamplight
  vec3 landAt(float face, vec2 at) {
    vec2 cell = (at * 0.5 + 0.5) * ${CELLS.toFixed(1)};
    return texture2D(landMap, vec2((face * ${N} + cell.x + 0.5) / (6.0 * ${N}), (cell.y + 0.5) / ${N})).xyz;
  }
  // away from the track (core/planets.js, bend) and from what stands beside it
  float openAt(vec3 dir) {
    float a = atan(dir.z, dir.y), s = (a < 0.0 ? a + 6.2831853 : a) * shape.w, all = 6.2831853 * shape.w;
    float free = smoothstep(${STRAIGHT.toFixed(1)}, ${(STRAIGHT + 50).toFixed(1)}, min(s, all - s));
    float u = asin(clamp(dir.x, -1.0, 1.0)) * shape.w - ${BENDS.toFixed(1)} * free * sin(18.849556 * s / all + track.z);
    float open = s > track.x && s < track.y ? smoothstep(1.15, 1.5, abs(u)) : 1.0;
    for (int i = 0; i < ${BARE}; i++) {
      if (bare[i].w <= 0.0) break;
      vec3 off = (dir - bare[i].xyz) * shape.w;
      open *= smoothstep(bare[i].w - 0.5, bare[i].w, length(off));
    }
    return open;
  }
  // is this blade clear of paths and walls?
  float clearAt(vec3 dir) {
    float side = length(dir.xz), a = atan(side, dir.y), edge = atan(shape.x / shape.y);
    float far = a < edge ? shape.y * tan(a) : shape.x + (a - edge) * shape.w;
    vec2 plan = dir.xz / max(side, 1e-5) * far;
    if (max(abs(plan.x), abs(plan.y)) > ${(HALF - 0.5).toFixed(1)}) return openAt(dir);
    return smoothstep(0.35, 0.65, texture2D(lawnMask, plan / ${(2 * HALF).toFixed(1)} + 0.5).r) * openAt(dir);
  }`;

export const VERTEX_DECLARATIONS = `#include <common>
        attribute vec3 chunk; attribute vec4 seed; uniform float cloudTime, chunks; uniform vec2 gIn, gOut; varying float vLamp; varying vec3 vUp;
        #ifdef TRODDEN
        uniform vec4 trail[${STEPS}];
        #endif
        ${WIND_GLSL}
        ${GROUND_GLSL}`;

export const VERTEX_BODY = `#include <begin_vertex>
        {
          vec4 roll = fract(seed + vec4(0.0, 0.0, dot(chunk, vec3(0.37, 0.71, 0.13)), dot(chunk, vec3(0.19, 0.53, 0.89))));   // the blades of each patch are the same, but not their looks
          vec2 at = (chunk.yz + seed.xy) / chunks * 2.0 - 1.0;
          vec3 dir = cubeDir(chunk.x, at), land = landAt(chunk.x, at);
          vec3 up = dir, root = ball + dir * land.x;
          vUp = mat3(modelMatrix) * up;
          float dist = length(root - eye);
          float f = (1.0 - smoothstep(gOut.x, gOut.y, dist)) * (gIn.y > gIn.x ? smoothstep(gIn.x, gIn.y, dist) : 1.0);   // how much of this ring is here
          float r = fract(seed.x * 17.3 + seed.y * 131.7 + roll.w * 7.1);   // this blade's own threshold: rings blend by thinning out, blade by blade
          vLamp = land.z * (0.45 + 0.55 * position.y);   // lamplight, less of it down among the blades
          float live = clamp((f * 1.2 - r) * 5.0, 0.0, 1.0) * smoothstep(0.35, 0.75, land.y);
          if (live > 0.0) live *= clearAt(dir);
          float wS = 1.0 + dist * 0.12, hS = 1.0 + dist / 70.0;   // blades get wider and taller with distance, so coverage holds up
          vec3 pushed = vec3(0.0); float flat_ = 0.0;
          #ifdef TRODDEN
          for (int i = 0; i < ${STEPS}; i++) {
            vec4 s = trail[i];
            if (s.w <= 0.0) continue;
            vec3 off = root - s.xyz; float d = length(off), k = s.w * (1.0 - smoothstep(0.2, 0.65, d));
            if (k > flat_) { flat_ = k; pushed = off / max(d, 0.05) * k; }
          }
          #endif
          float t = position.y;
          float patchy = 0.5 + 0.5 * sin(root.x * 0.31 + 2.0 * sin(root.z * 0.17 + root.y * 0.2)) * sin(root.z * 0.27 + root.y * 0.23 + 1.3);   // longer, paler grass grows in patches
          float H0 = (0.26 + 0.3 * roll.z + 0.34 * roll.w * roll.w * patchy) * hS * live;
          float H = H0 * (1.0 - 0.8 * flat_);
          float yaw = fract(roll.z * 91.7 + roll.w * 13.1) * 6.2832;
          vec3 e1 = normalize(cross(up, vec3(0.31, 0.21, 0.93))), e2 = cross(up, e1);
          vec3 across = e1 * cos(yaw) + e2 * sin(yaw);
          vec3 wd = windWay - up * dot(windWay, up);
          float ph = dot(root, windWay) - 5.0 * cloudTime, gust = gustAt(root);
          float lean = (0.2 + 0.6 * gust) * (0.75 + 0.25 * sin(ph * 0.31 + roll.w * 6.0));
          float flutter = 0.07 * sin(ph * 0.9 + roll.w * 40.0 + cloudTime * 2.0);
          float bend = t * t;
          transformed = root + across * position.x * (0.03 + 0.026 * roll.w) * wS * live
            + (wd * (lean + flutter) * H + pushed * H0 * 0.7) * bend
            + up * (t * H - (lean + flat_ * 0.6) * bend * H * 0.3 - 0.02);
          float dry = smoothstep(0.62, 1.0, roll.w * 0.55 + patchy * 0.5);
          vColor = mix(vColor, vec3(0.42, 0.46, 0.14) * (0.35 + t), dry * 0.55) * (0.78 + 0.44 * r);   // no two blades quite alike
          vColor = mix(vColor, vec3(${GROUND_LIN}), smoothstep(14.0, 60.0, dist) * 0.6);   // far blades melt into the lawn colour
          vColor *= 1.0 + 0.5 * (gust - 0.35) * t;   // blades brighten as a gust bends them: the wind shows as light rolling over the lawn
        }`;

export const FRAGMENT_DECLARATIONS =
  "#include <common>\nuniform vec3 lampColor; varying float vLamp; varying vec3 vUp;";
export const FRAGMENT_LAMPLIGHT =
  "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * lampColor * vLamp;";
export const FRAGMENT_NORMAL =
  "#include <normal_fragment_begin>\n  normal = normalize((viewMatrix * vec4(vUp, 0.0)).xyz);   // blades are lit like the ground, whichever face you see";
