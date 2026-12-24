// @ts-check
// The cloud field shared by sky, ground, sea and shafts.
import { SUNDIR, U_LAMP, glowMats } from "../core/config.js";
import * as THREE from "three";
import { GRAIN_GLSL, NOISE } from "./grain.js";

// ---- the cloud field, shared by everything that has to agree about it: the sky draws the clouds, and the ground, the sea and the light shafts
// ask the same function how much cloud sits between a point and the sun. Positions are world positions, so a cloud overhead really shades what is under it.
export const U_CLOUD = {
  cloudTime: { value: 0 },
  cloudSteps: { value: 5 },
  sunDir: { value: SUNDIR },
  // how much sun gets through the clouds onto the platform (cloudmap.js), and
  // the rows that turn a world point into a place on that map
  cloudMap: { value: /** @type {THREE.Texture | null} */ (null) },
  cloudMapX: { value: new THREE.Vector4() },
  cloudMapY: { value: new THREE.Vector4() },
};
/**
 * @template {THREE.ShaderMaterial} M
 * @param {M} mat
 */
export const shareCloud = (mat) => {
  Object.assign(mat.uniforms, U_CLOUD);
  return mat;
}; // clones copy uniforms; point them back at the shared ones
export const CLOUD_GLSL = `uniform float cloudTime, cloudSteps; uniform vec3 sunDir;
  float cl_h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float cl_n3(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(cl_h3(i), cl_h3(i + vec3(1.0, 0.0, 0.0)), f.x), mix(cl_h3(i + vec3(0.0, 1.0, 0.0)), cl_h3(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
               mix(mix(cl_h3(i + vec3(0.0, 0.0, 1.0)), cl_h3(i + vec3(1.0, 0.0, 1.0)), f.x), mix(cl_h3(i + vec3(0.0, 1.0, 1.0)), cl_h3(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
  }
  float cl_fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 3; i++) { s += a * cl_n3(p); p = p * 2.02 + vec3(3.1, 1.7, 5.3); a *= 0.5; } return s; }
  float cl_dens(vec3 p) {   // big separate puffs floating low over the sea, between 35 and 95 m
    float hg = clamp((p.y - 35.0) / 60.0, 0.0, 1.0);
    float prof = smoothstep(0.0, 0.25, hg) * (1.0 - smoothstep(0.45, 1.0, hg));
    float n = cl_fbm(vec3(p.x, p.y * 1.4, p.z) * 0.02 + vec3(cloudTime * 0.09, 0.0, cloudTime * 0.03));
    return clamp((n - 0.59 + 0.12 * prof) * 8.0, 0.0, 1.0) * prof;
  }
  float cloudT(vec3 p) {   // how much of the sun gets through the clouds to a world point: 1 in the open, near 0 under the thick middle of a puff
    if (cloudSteps < 0.5) return 1.0;
    float t0 = max(35.0 - p.y, 0.0) / sunDir.y, dt = (60.0 / sunDir.y) / cloudSteps, od = 0.0;
    for (int i = 0; i < 8; i++) { if (float(i) >= cloudSteps) break; od += cl_dens(p + sunDir * (t0 + (float(i) + 0.5) * dt)) * dt * 0.09; }
    return smoothstep(0.3, 0.55, exp(-od * 0.5));   // steepened: a shadow is clearly in shade or clearly in sun, with a soft edge between
  }`;
// The same answer read from the map: marching through the clouds for every pixel
// was most of the cost of a frame. Only for points on the platform.
export const CLOUD_MAP_GLSL = `uniform float cloudSteps; uniform sampler2D cloudMap; uniform vec4 cloudMapX, cloudMapY;
  float cloudOver(vec3 p) {
    vec4 at = vec4(p, 1.0);
    return cloudSteps < 0.5 ? 1.0 : texture2D(cloudMap, vec2(dot(at, cloudMapX), dot(at, cloudMapY))).r;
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
  leaf: [addLamplight, addLeafLight],
};
/** `kind`: a baked mesh (world/merge.js) of solids or of leaves has more to it */
export const std = (
  /** @type {THREE.ColorRepresentation} */ c,
  /** @type {number} */ rough,
  glow = 0,
  emissive = 0xffffff,
  /** @type {"std" | "solid" | "leaf"} */ kind = "std",
) => {
  const m = new THREE.MeshStandardMaterial({
    color: c,
    roughness: rough,
    emissive,
    emissiveIntensity: glow,
  });
  m.shadowSide = THREE.FrontSide; // the shadow map holds the faces that face the sun (not the far side of each solid), so a shadow starts exactly at the object's foot
  m.onBeforeCompile = (sh) => {
    // the sun's light on this surface is cut by whatever cloud sits between it and the sun (the sky light is not)
    Object.assign(sh.uniforms, U_CLOUD);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vCW;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvCW = (modelMatrix * vec4(transformed, 1.0)).xyz;",
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vCW;\n" + CLOUD_MAP_GLSL,
      )
      .replace(
        "#include <lights_fragment_begin>",
        "#include <lights_fragment_begin>\n{ float cs = mix(0.15, 1.0, cloudOver(vCW)); reflectedLight.directDiffuse *= cs; reflectedLight.directSpecular *= cs; }",
      );
    BAKED[kind].forEach((add) => add(sh));
  };
  m.customProgramCacheKey = () => kind;
  if (glow) glowMats.push(m);
  return m;
};
