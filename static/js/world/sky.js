// @ts-check
// Sky, sea and distant land.
import * as THREE from "three";
import {
  PLATFORM_NORTH,
  PLATFORM_SOUTH,
  PLATFORM_WIDTH,
  U_DAY,
} from "../core/config.js";
import { CLOUD_GLSL, U_CLOUD } from "./clouds.js";
import { scene } from "../core/renderer.js";

// ---- outside: sky, ground haze and distant hills, so the windows look out on a horizon ----
const outer =
  "varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }";
export const skyMat = new THREE.ShaderMaterial({
  uniforms: {
    ...U_DAY,
    time: { value: 0 },
    steps: { value: 12 },
    cloudTime: U_CLOUD.cloudTime,
    cloudSteps: U_CLOUD.cloudSteps,
    sunDir: U_CLOUD.sunDir,
  },
  vertexShader: outer,
  fragmentShader: `varying vec3 vP; uniform float time, steps, night, dusk, moon, bodyUp;
    ${CLOUD_GLSL}
    void main() {
      vec3 dir = normalize(vP - cameraPosition);
      if (dir.y < 0.0) discard;
      vec3 day = mix(vec3(0.05, 0.2, 0.6), vec3(0.42, 0.63, 0.88), exp(-max(dir.y, 0.0) * 4.0));   // deep blue overhead, pale at the horizon
      vec3 col = mix(day, vec3(0.008, 0.012, 0.04), night);   // deep blue-black by night
      col = mix(col, vec3(1.0, 0.45, 0.22), dusk * exp(-dir.y * 3.5) * 0.8);   // orange along the horizon at sunrise and sunset
      vec3 cell = floor(dir * 220.0);
      float star = step(0.997, fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453));
      col += vec3(star * night * night * 0.8 * smoothstep(0.02, 0.2, dir.y));
      // the sun: a gold bloom with a white disc, drawn first so a cloud in front of it hides it
      float ang = acos(clamp(dot(dir, sunDir), -1.0, 1.0));
      vec3 halo = mix(vec3(1.0, 0.8, 0.5), vec3(0.25, 0.35, 0.6), moon);
      col = mix(col, halo, exp(-ang * 9.0) * mix(0.9, 0.5, moon) * bodyUp);
      col = mix(col, mix(vec3(1.0, 0.99, 0.94), vec3(0.72, 0.8, 0.95), moon), (1.0 - smoothstep(0.035, 0.05, ang)) * bodyUp);
      float cover = 0.0;
      if (steps > 0.5 && dir.y > 0.04) {
        float t0 = (35.0 - cameraPosition.y) / dir.y, dt = (60.0 / dir.y) / steps;   // clouds sit at fixed world heights, so walking about moves you under them
        float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));   // evenly spread, so the edges of the clouds are smooth, not speckled
        float T = 1.0, lit = 0.0;
        for (int i = 0; i < 12; i++) {
          if (float(i) >= steps || T < 0.02) break;
          vec3 p = cameraPosition + dir * (t0 + (float(i) + jit) * dt);
          float d = cl_dens(p);
          if (d > 0.01) {
            float shade = exp(-cl_dens(p + sunDir * 25.0) * 4.0);   // how much cloud sits between this puff and the sun
            float a = 1.0 - exp(-d * dt * 0.09);
            lit += T * a * (0.1 + 0.9 * shade) * (0.55 + 0.45 * clamp((p.y - 35.0) / 60.0, 0.0, 1.0));   // dim in the shade of the puff and near its flat underside
            T *= 1.0 - a;
          }
        }
        cover = 1.0 - T;
        vec3 cloud = mix(vec3(0.6, 0.62, 0.72), vec3(1.0), clamp(lit / max(cover, 0.001), 0.0, 1.0));
        cloud *= mix(vec3(1.0), vec3(0.05, 0.07, 0.13), night);
        cloud = mix(cloud, vec3(1.0, 0.92, 0.78), exp(-ang * 3.5) * 0.45 * (1.0 - 0.6 * cover) * (1.0 - moon) * bodyUp);   // clouds near the sun glow gold at their edges
        col = mix(col, cloud, cover * smoothstep(0.04, 0.2, dir.y));
      }
      // long rays fanning out across the whole sky, shining through gaps and thinning behind thick cloud
      vec3 sx = normalize(cross(vec3(0.0, 1.0, 0.0), sunDir)), sy = cross(sunDir, sx);
      float az = atan(dot(dir, sy), dot(dir, sx));
      float st = pow(0.5 + 0.5 * sin(az * 9.0 + 0.7 + time * 0.02), 2.0) * (0.55 + 0.45 * sin(az * 29.0 + 2.0 - time * 0.03)) * (0.45 + 0.55 * sin(az * 5.0 + 1.0 + time * 0.01));
      float shine = 1.0 * exp(-ang * 4.0) + 0.9 * exp(-ang * 0.7);   // strong near the sun, still reaching far across the sky
      col = mix(col, vec3(1.0, 0.8, 0.5), clamp(max(st, 0.0) * shine * 0.6 * smoothstep(0.0, 0.3, dir.y), 0.0, 0.92) * (1.0 - 0.65 * cover) * smoothstep(0.04, 0.075, ang) * (1.0 - moon) * bodyUp);   // none over the disc itself
      gl_FragColor = vec4(col, 1.0);
    }`,
  side: THREE.BackSide,
  depthWrite: false,
});
/** @type {THREE.Mesh<THREE.BufferGeometry, THREE.Material>} */
export const sky = new THREE.Mesh(
  new THREE.SphereGeometry(700, 32, 16),
  skyMat,
);
sky.frustumCulled = false;
sky.renderOrder = 10; // drawn after the walls, so the cloud shader only runs where sky shows
export const oceanMat = new THREE.ShaderMaterial({
  uniforms: {
    ...U_DAY,
    time: { value: 0 },
    cloudTime: U_CLOUD.cloudTime,
    cloudSteps: U_CLOUD.cloudSteps,
    sunDir: U_CLOUD.sunDir,
    rockC: {
      value: new THREE.Vector2(0, (PLATFORM_NORTH + PLATFORM_SOUTH) / 2),
    },
    rockHalf: {
      value: new THREE.Vector2(
        PLATFORM_WIDTH / 2,
        (PLATFORM_SOUTH - PLATFORM_NORTH) / 2,
      ),
    },
  },
  vertexShader: outer,
  fragmentShader: `varying vec3 vP; uniform float time, night, moon, bodyUp; uniform vec2 rockC, rockHalf;
    ${CLOUD_GLSL}
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
    float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 3; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }   // turning each octave breaks up any grid
    float height(vec2 p) {
      vec2 q = p + 8.0 * vec2(fbm(p * 0.02 + time * 0.01), fbm(p * 0.02 - time * 0.012 + 5.0));   // domain warp: the swell never tiles
      return fbm(q * 0.09 + vec2(time * 0.05, time * 0.03)) * 1.6 + fbm(q * 0.45 - vec2(time * 0.08, 0.0)) * 0.35;
    }
    void main() {
      vec3 V = cameraPosition - vP;
      float dist = length(V.xz);
      V = normalize(V);
      float still = 1.0 - smoothstep(60.0, 500.0, dist);   // far water goes glassy, no shimmer
      float e = 0.35, h0 = height(vP.xz);
      vec3 n = normalize(vec3(-(height(vP.xz + vec2(e, 0.0)) - h0) / e * 0.35 * still, 1.0, -(height(vP.xz + vec2(0.0, e)) - h0) / e * 0.35 * still));
      vec2 qd = abs(vP.xz - rockC) - rockHalf;
      float dr = length(max(qd, 0.0));                      // distance from the foot of the cliff
      float swell = fbm(vP.xz * 0.012 + 3.0);               // slow big patches, lighter and darker, so no two stretches look alike
      vec3 col = mix(vec3(0.002, 0.014, 0.085), vec3(0.006, 0.07, 0.24), smoothstep(0.25, 0.7, swell));
      col = mix(col, vec3(0.02, 0.26, 0.36), exp(-dr * 0.05) * 0.75);   // shallow, turquoise water under the cliff, deep navy further out
      float f = pow(1.0 - max(dot(n, V), 0.0), 5.0);
      col = mix(col, vec3(0.62, 0.76, 0.98), clamp(f * 0.8, 0.0, 1.0));   // sky at grazing angles, blue-tinted so the water stays deep
      col = mix(col, vec3(1.0), smoothstep(2.5, 0.0, dr) * (0.5 + 0.5 * noise(vP.xz * 0.8 + time * 0.3)) * 0.8);   // foam at the cliff foot
      float sunny = cloudT(vP);                             // 1 in sunlight, less under a cloud
      col *= mix(0.6, 1.0, sunny);                         // cloud shadows drift over the water
      col *= mix(vec3(1.0), vec3(0.08, 0.11, 0.22), night);
      col += mix(vec3(1.0, 0.96, 0.88), vec3(0.3, 0.4, 0.65), moon) * bodyUp * pow(max(dot(reflect(-V, n), sunDir), 0.0), 220.0) * 0.5 * sunny;   // sun glint
      col = mix(col, mix(vec3(0.42, 0.63, 0.88), vec3(0.008, 0.012, 0.04), night), smoothstep(150.0, 800.0, dist) * 0.65);   // haze toward the horizon
      gl_FragColor = vec4(col, 1.0);
    }`,
});
// A vertex right under the camera (the middle of a disc) can break the depth
// there, and the sea then covers everything. A grid with an odd number of cells
// has none, and still reaches 880 m.
/** @type {THREE.Mesh<THREE.BufferGeometry, THREE.Material>} */
export const land = new THREE.Mesh(
  new THREE.PlaneGeometry(1760, 1760, 33, 33),
  oceanMat,
);
land.rotation.x = -Math.PI / 2;
land.frustumCulled = false;
land.renderOrder = 9; // after the lawn, which hides most of it
scene.add(sky, land);
