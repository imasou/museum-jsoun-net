// @ts-check
// The materials everything is drawn with, the wind, and the clouds: the same
// puffs that once drifted over the sea now hang between the stars (sky.js).
import { U_LAMP } from "../core/config.js";
import { GRAVITY } from "../core/orbit.js";
import * as THREE from "three";
import { GRAIN_GLSL, NOISE } from "./grain.js";

export const U_CLOUD = {
  cloudTime: { value: 0 },
};
/** which way the wind blows */
export const WIND = new THREE.Vector3(-0.92, -0.05, -0.38).normalize();
/** the cloud field: noise added up at three sizes */
export const CLOUD_GLSL = `
  float cl_h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float cl_n3(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(cl_h3(i), cl_h3(i + vec3(1.0, 0.0, 0.0)), f.x), mix(cl_h3(i + vec3(0.0, 1.0, 0.0)), cl_h3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
               mix(mix(cl_h3(i + vec3(0.0, 0.0, 1.0)), cl_h3(i + vec3(1.0, 0.0, 1.0)), f.x), mix(cl_h3(i + vec3(0.0, 1.0, 1.0)), cl_h3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
  }
  float cl_fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * cl_n3(p); p = p * 2.02 + vec3(3.1, 1.7, 5.3); a *= 0.5; } return s; }`;
/** how gusts roll over a place: the grass and the leaves share it */
export const WIND_GLSL = `const vec3 windWay = vec3(${WIND.toArray()
  .map((v) => v.toFixed(3))
  .join(", ")});
  float gustAt(vec3 p) {   // 0 in a lull, 1 in a gust; they travel downwind at 5 m/s
    float ph = dot(p, windWay) - 5.0 * cloudTime;
    return 0.5 + 0.5 * sin(ph * 0.09 + 1.6 * sin(dot(p, vec3(0.38, 0.3, -0.92)) * 0.06));
  }`;
/**
 * Lamplight (world/lamps.js) baked into each corner as `lamp`, with a glow in the
 * surface's own colour, so that wood in the shade does not turn grey.
 * @param {{ uniforms: any, vertexShader: string, fragmentShader: string }} sh
 */
function addLamplight(sh) {
  sh.uniforms.lampColor = U_LAMP;
  sh.vertexShader = sh.vertexShader
    .replace(
      "#include <common>",
      "#include <common>\nattribute float lamp; varying float vLamp;",
    )
    .replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvLamp = lamp;",
    );
  sh.fragmentShader = sh.fragmentShader
    .replace(
      "#include <common>",
      "#include <common>\nuniform vec3 lampColor; varying float vLamp;",
    )
    .replace(
      "#include <emissivemap_fragment>",
      "#include <emissivemap_fragment>\ntotalEmissiveRadiance = diffuseColor.rgb * (totalEmissiveRadiance + lampColor * vLamp);",
    );
}
/** the unevenness of stone, wood and earth (world/grain.js)
 * @param {{ uniforms: any, vertexShader: string, fragmentShader: string }} sh */
function addGrain(sh) {
  sh.uniforms.noise = NOISE;
  sh.vertexShader = sh.vertexShader
    .replace(
      "#include <common>",
      "#include <common>\nattribute vec4 grain; varying vec4 vGrain;",
    )
    .replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvGrain = grain;",
    );
  sh.fragmentShader = sh.fragmentShader
    .replace("#include <common>", "#include <common>\n" + GRAIN_GLSL)
    .replace(
      "#include <color_fragment>",
      "#include <color_fragment>\ndiffuseColor.rgb *= grainTone();",
    )
    .replace(
      "#include <normal_fragment_maps>",
      "#include <normal_fragment_maps>\nnormal = grainBump(normal, -vViewPosition, faceDirection);",
    );
}
/** leaves swing in the wind: each spray leans with the gusts and its tip flutters
 * @param {{ uniforms: any, vertexShader: string }} sh */
function addWind(sh) {
  sh.uniforms.cloudTime = U_CLOUD.cloudTime;
  sh.vertexShader = sh.vertexShader
    .replace(
      "#include <common>",
      `#include <common>\nuniform float cloudTime;\n${WIND_GLSL}`,
    )
    .replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      {
        vec3 at = (modelMatrix * vec4(transformed, 1.0)).xyz;
        float g = gustAt(at), tip = fract(uv.y * ROWS_OF_LEAVES);
        float sway = sin(cloudTime * 1.25 + dot(at, vec3(0.31, 0.12, 0.27))) * 0.6 + 0.8 * g;
        vec3 flutter = 0.05 * sin(cloudTime * vec3(5.1, 4.3, 5.9) + at.yzx * 3.0);
        transformed += (windWay * sway * (SWAY_LOW + SWAY_TIP * tip) + flutter * tip) * (0.5 + 0.8 * g);
      }`,
    );
}
/** how fast a strand swings, in radians a second: a rope that hangs by one end
 * goes at 1.2 sqrt(g / length), whatever it weighs */
const STRAND = 9,
  SWING = (1.2024 * Math.sqrt(GRAVITY / STRAND)).toFixed(3);
/** a willow's strands swing from where they hang: `hang` is how far down a
 * corner is, in metres @param {{ uniforms: any, vertexShader: string, fragmentShader: string }} sh */
function addSwing(sh) {
  sh.uniforms.cloudTime = U_CLOUD.cloudTime;
  sh.vertexShader = sh.vertexShader
    .replace(
      "#include <common>",
      `#include <common>\nuniform float cloudTime; attribute float hang; varying float vHang;\n${WIND_GLSL}`,
    )
    .replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      {
        float g = gustAt(position), down = hang * hang / (hang + 5.0), ph = dot(position, vec3(0.21, 0.0, 0.17));
        vec3 sway = windWay * (0.10 + 0.24 * g + 0.10 * sin(cloudTime * ${SWING} + ph - hang * 0.16));
        sway += vec3(-windWay.z, 0.0, windWay.x) * 0.07 * sin(cloudTime * ${SWING} + ph * 1.7 - hang * 0.2);
        transformed += sway * down; transformed.y += dot(sway, sway) * down * 0.4;
        vHang = hang;
      }`,
    );
  // the ends of the strands give off a little light of their own
  sh.fragmentShader = sh.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying float vHang;")
    .replace(
      "#include <emissivemap_fragment>",
      "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.5 * smoothstep(3.0, 12.0, vHang);",
    );
}
/** leaves are lit by the side of the tree they are on, whichever face you see
 * @param {{ fragmentShader: string }} sh */
function addLeafLight(sh) {
  sh.fragmentShader = sh.fragmentShader.replace(
    "#include <normal_fragment_begin>",
    "#include <normal_fragment_begin>\nnormal = normalize(vNormal);",
  );
}
/** @type {Record<string, ((sh: any) => void)[]>} */
const BAKED = {
  std: [],
  solid: [addLamplight, addGrain],
  leaf: [addLamplight, addWind, addLeafLight],
  pot: [addLamplight, addLeafLight], // indoors, out of the wind
  willow: [addLamplight, addSwing, addLeafLight],
};
/** `kind`: a baked mesh (world/merge.js) of solids or of leaves has more to it */
export const std = (
  /** @type {THREE.ColorRepresentation} */ c,
  /** @type {number} */ rough,
  glow = 0,
  emissive = 0xffffff,
  /** @type {"std" | "solid" | "leaf" | "pot" | "willow"} */ kind = "std",
) => {
  const m = new THREE.MeshStandardMaterial({
    color: c,
    roughness: rough,
    emissive,
    emissiveIntensity: glow,
  });
  m.shadowSide = THREE.FrontSide; // the shadow map holds the faces that face the light, so a shadow starts exactly at the object's foot
  if (kind === "leaf")
    m.defines = { ROWS_OF_LEAVES: "3.0", SWAY_LOW: "0.05", SWAY_TIP: "0.06" };
  m.onBeforeCompile = (sh) => BAKED[kind].forEach((add) => add(sh));
  m.customProgramCacheKey = () => kind;
  return m;
};
