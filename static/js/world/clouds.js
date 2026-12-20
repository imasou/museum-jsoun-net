// @ts-check
// The cloud field shared by sky, ground, sea and shafts.
import { SUNDIR, glowMats } from "../core/config.js";
import * as THREE from "three";

// ---- the cloud field, shared by everything that has to agree about it: the sky draws the clouds, and the ground, the sea and the light shafts
// ask the same function how much cloud sits between a point and the sun. Positions are world positions, so a cloud overhead really shades what is under it.
export const U_CLOUD = {
  cloudTime: { value: 0 },
  cloudSteps: { value: 5 },
  sunDir: { value: SUNDIR },
};
export const shareCloud = (/** @type {{ uniforms: any; }} */ mat) => {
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
export const std = (
  /** @type {number} */ c,
  /** @type {number} */ rough,
  glow = 0,
  emissive = 0xffffff,
) => {
  const m = new THREE.MeshStandardMaterial({
    color: c,
    roughness: rough,
    emissive,
    emissiveIntensity: glow,
  });
  m.shadowSide = THREE.FrontSide; // the shadow map holds the faces that face the sun (not the far side of each solid), so a shadow starts exactly at the object's foot
  m.onBeforeCompile = (
    /** @type {{ uniforms: any; vertexShader: string; fragmentShader: string; }} */ sh,
  ) => {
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
        "#include <common>\nvarying vec3 vCW;\n" + CLOUD_GLSL,
      )
      .replace(
        "#include <lights_fragment_begin>",
        "#include <lights_fragment_begin>\n{ float cs = mix(0.15, 1.0, cloudT(vCW)); reflectedLight.directDiffuse *= cs; reflectedLight.directSpecular *= cs; }",
      );
  };
  if (glow) glowMats.push(m);
  return m;
};
