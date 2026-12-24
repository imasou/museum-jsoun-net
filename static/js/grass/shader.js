// @ts-check
// GLSL added to the standard material to shape and sway the blades.
import * as THREE from "three";
import { GROUND } from "../world/materials.js";
import { GRASS_MASK_GLSL, WIND } from "./mask.js";

const GROUND_LIN = (() => {
  const c = new THREE.Color(GROUND);
  return `${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)}`;
})(); // the lawn colour in the shader's linear space

export const VERTEX_DECLARATIONS = `#include <common>
        attribute vec4 seed; uniform float cloudTime, gTile, gTrail; uniform vec2 gIn, gOut; uniform sampler2D grassTrail; varying float vLamp;
        ${GRASS_MASK_GLSL}`;

export const VERTEX_BODY = `#include <begin_vertex>
        {
          vec2 cam = cameraPosition.xz;
          vec2 off = mod(seed.xy * gTile - cam + 0.5 * gTile, gTile) - 0.5 * gTile;   // this blade's spot, wrapped around you
          vec2 root = cam + off;
          float dist = length(off);
          float f = (gOut.y > gOut.x ? 1.0 - smoothstep(gOut.x, gOut.y, dist) : 1.0) * (gIn.y > gIn.x ? smoothstep(gIn.x, gIn.y, dist) : 1.0);   // how much of this ring is here
          float r = fract(seed.x * 17.3 + seed.y * 131.7 + seed.w * 7.1);   // this blade's own threshold: rings blend by thinning out, blade by blade
          vec4 lawn = lawnAt(root);
          vec2 land = landAt(root);
          vLamp = lawn.w * (0.45 + 0.55 * position.y);   // lamplight, less of it down among the blades
          float live = clamp((f * 1.2 - r) * 5.0, 0.0, 1.0) * lawn.x * smoothstep(0.3, 0.8, land.y);   // and none under objects: grass runs right up to their feet
          float wS = 1.0 + dist * 0.15, hS = 1.0 + dist / 70.0;   // blades get wider and taller with distance, the same for every ring, so coverage holds up
          vec2 ep = gTrail > 0.5 ? lawn.yz : vec2(0.0);   // near an object, blades fan away from it instead of poking through it
          vec4 tv = gTrail > 0.5 ? texture2D(grassTrail, root / 64.0) : vec4(0.0);   // trampled? (xy: pushed away from your path, z: how flat)
          float t = position.y;
          float patchy = 0.5 + 0.5 * sin(root.x * 0.31 + 2.0 * sin(root.y * 0.17)) * sin(root.y * 0.27 + 1.3);   // longer, drier grass grows in patches
          float H0 = (0.26 + 0.3 * seed.z + 0.34 * seed.w * seed.w * patchy) * hS * live;
          float H = H0 * (1.0 - 0.8 * tv.z);
          float yaw = fract(seed.z * 91.7 + seed.w * 13.1) * 6.2832;
          vec2 across = vec2(cos(yaw), sin(yaw));
          vec2 wd = vec2(${WIND.x.toFixed(2)}, ${WIND.y.toFixed(2)});
          float ph = dot(root, wd) - 5.0 * cloudTime;   // gusts travel downwind at 5 m/s
          float gust = 0.5 + 0.5 * sin(ph * 0.09 + 1.6 * sin(dot(root, vec2(-wd.y, wd.x)) * 0.06));   // broad rolling gusts
          float lean = (0.2 + 0.6 * gust) * (0.75 + 0.25 * sin(ph * 0.31 + seed.w * 6.0));
          float flutter = 0.07 * sin(ph * 0.9 + seed.w * 40.0 + cloudTime * 2.0);
          float bend = t * t;
          vec3 p = vec3(root.x, 0.0, root.y);
          p.xz += across * position.x * (0.042 + 0.034 * seed.w) * wS * live;
          p.xz += (wd * (lean + flutter) * H + tv.xy * H0 * 0.7 + ep * H0 * 0.9) * bend;
          p.y = t * H - (lean + length(tv.xy) * 0.6) * bend * H * 0.3;
          p.y += land.x;
          transformed = p;
          float dry = smoothstep(0.62, 1.0, seed.w * 0.55 + patchy * 0.5);
          vColor = mix(vColor, vec3(0.42, 0.33, 0.13) * (0.35 + t), dry * 0.75) * (0.78 + 0.44 * r);   // no two blades quite alike
          vColor = mix(vColor, vec3(${GROUND_LIN}), smoothstep(20.0, 110.0, dist) * 0.65);   // far blades melt into the lawn colour
          vColor *= 1.0 + 0.5 * (gust - 0.35) * t;   // blades brighten as a gust bends them: the wind shows as light rolling over the lawn
        }`;

export const FRAGMENT_DECLARATIONS =
  "#include <common>\nuniform vec3 lampColor; varying float vLamp;";
export const FRAGMENT_LAMPLIGHT =
  "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * lampColor * vLamp;";

export const FRAGMENT_NORMAL =
  "#include <normal_fragment_begin>\n  normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);   // blades are lit like the ground, whichever face you see";
