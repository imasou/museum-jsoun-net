import * as THREE from "three";
import { ROOMS } from "./data.js";

const $ = (s) => document.querySelector(s);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const narrow = matchMedia("(max-width: 48rem) and (min-height: 30rem)");
const touch = matchMedia("(pointer: coarse)").matches;   // phones and tablets
// body: R collision radius, GR ground-probe radius (keep it < R), HB head height. The camera is wide (up to 150 deg), so its near plane reaches ~0.4 m above the eye (EYE)
const R = 0.4, GR = 0.25, HB = 2.1, EYE = 1.7, STEP = 0.45, GRAV = 22, JUMP = 7.0, TH = 0.75, MAXP = Math.PI / 2;
const HH = 5, HALF = 10, WT = 0.6, SP = 26;   // hall height, hall half-size (wall centre lines), wall thickness, spacing between halls
const NR = Math.max(1, ROOMS.length), PW = NR * SP + 40, PZ0 = -24, PZ1 = 70;   // the platform: x within +-PW/2, z from PZ0 to PZ1
const START = { x: 0, z: 62, y: 0, vx: 0, vz: 0, vy: 0, yaw: 0, pitch: 0 };
const SPEED = 6.5, ACCEL = 10, FRICTION = 8, AIRCAP = 0.9, ZOOMK = 0.8;   // movement is Source/gmod-style
const BG = 0xffffff;
const PALETTE = [0xc8ff00, 0xff2e88, 0x00d9ff, 0xff6a00, 0x7a3cff, 0xffd500, 0xff3b30, 0x00e08a];   // neon on purpose: items pop against the pastel rooms
const OCEAN_Y = -1;
// day and night: the sun goes once round in DAY_LEN seconds (noon to midnight 10 min, midnight to noon 10 min). It rises in the east (+x),
// stands in the south (+z) at noon and sets in the west. The moon is opposite it. SUNDIR points at whichever of the two is up.
const DAY_LEN = 1200, NOON_EL = (65 * Math.PI) / 180;
const SUNDIR = new THREE.Vector3(0, Math.sin(NOON_EL), Math.cos(NOON_EL));
const SHADOW_R = new THREE.Vector3(), SHADOW_U = new THREE.Vector3();
const U_DAY = { night: { value: 0 }, dusk: { value: 0 }, moon: { value: 0 }, bodyUp: { value: 1 } };
const U_RAYK = { value: 0.5 };   // strength of the light shafts
const SUN_RAY = new THREE.Color(1.0, 0.96, 0.86), MOON_RAY = new THREE.Color(0.22, 0.42, 1.0), U_RAYCOL = { value: SUN_RAY.clone() };
const glowMats = [];   // materials whose own glow has to dim at night

// settings (saved in this browser)
const cfg = { sens: 1, fov: 90, panini: 0.6, bright: 1, scale: 1, shadows: 2, rays: true, clouds: 2, grass: 2, auto: true };
if (touch) Object.assign(cfg, { scale: 0.75, shadows: 1, clouds: 1, grass: 1 });
try { Object.assign(cfg, JSON.parse(localStorage.getItem("palace-settings") || "{}")); } catch (e) {}

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $("#c"), antialias: true }); }
catch (e) { $("#hint").textContent = "webgl is not available in this browser"; throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(BG);   // no fog: depth comes from light, shadow and occlusion
const camera = new THREE.PerspectiveCamera(70, 1, 0.1, 900);
camera.rotation.order = "YXZ";

// ---- light ---------------------------------------------------------------------------
const hemi = new THREE.HemisphereLight(0xeceaff, 0xb9b6d6, 1.7);   // one cool fill, the same lavender family everywhere, a little darker underneath: shadows share one hue, walls/floor/ceiling still read apart
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2dc, 2.5);   // the sun by day, the moon by night
const SC = new THREE.Vector3(0, 1, (PZ0 + PZ1) / 2);
sun.target.position.copy(SC);
function fitShadow() {   // ONE shadow map over the whole platform, refitted as the sun moves: nothing has to follow you
  SHADOW_R.set(0, 1, 0).cross(SUNDIR).normalize();
  SHADOW_U.copy(SUNDIR).cross(SHADOW_R);
  let half = 0;
  const d = new THREE.Vector3();
  for (const sx of [-1, 1]) for (const z of [PZ0, PZ1]) for (const y of [-1, 7]) {   // the platform's corners, seen from the sun
    d.set((sx * PW) / 2, y, z).sub(SC);
    half = Math.max(half, Math.abs(d.dot(SHADOW_R)), Math.abs(d.dot(SHADOW_U)));
  }
  half += 2;
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 260 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.position.copy(SC).addScaledVector(SUNDIR, 110);   // far enough back that tall things anywhere up-sun still cast
}
fitShadow();
sun.shadow.bias = -0.0002;
sun.shadow.normalBias = 0.05;
scene.add(sun, sun.target);


// ---- the cloud field, shared by everything that has to agree about it: the sky draws the clouds, and the ground, the sea and the light shafts
// ask the same function how much cloud sits between a point and the sun. Positions are world positions, so a cloud overhead really shades what is under it.
const U_CLOUD = { cloudTime: { value: 0 }, cloudSteps: { value: 5 }, sunDir: { value: SUNDIR } };
const shareCloud = (mat) => { Object.assign(mat.uniforms, U_CLOUD); return mat; };   // clones copy uniforms; point them back at the shared ones
const CLOUD_GLSL = `uniform float cloudTime, cloudSteps; uniform vec3 sunDir;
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
const std = (c, rough, glow = 0, emissive = 0xffffff) => {
  const m = new THREE.MeshStandardMaterial({ color: c, roughness: rough, emissive, emissiveIntensity: glow });
  m.shadowSide = THREE.FrontSide;   // the shadow map holds the faces that face the sun (not the far side of each solid), so a shadow starts exactly at the object's foot
  m.onBeforeCompile = (sh) => {   // the sun's light on this surface is cut by whatever cloud sits between it and the sun (the sky light is not)
    Object.assign(sh.uniforms, U_CLOUD);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vCW;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvCW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vCW;\n" + CLOUD_GLSL)
      .replace("#include <lights_fragment_begin>", "#include <lights_fragment_begin>\n{ float cs = mix(0.15, 1.0, cloudT(vCW)); reflectedLight.directDiffuse *= cs; reflectedLight.directSpecular *= cs; }");
  };
  if (glow) glowMats.push(m);
  return m;
};
// matte, like a clean unfinished model: plaster-white surfaces, depth comes from shadow and occlusion
const GLOW = 0.25;   // the same everywhere: a shadow is the same grey on a wall, a floor or a table
const GROUND = 0x86c26a;   // meadow green; it glows its own green (not white), so shade keeps the hue
const groundMat = std(GROUND, 1, GLOW, GROUND), cliffMat = std(0xd8cdbb, 1, GLOW);
const wallMat = std(0xffffff, 1, GLOW), floorMat = std(0xffffff, 1, GLOW), blockMat = std(0xffffff, 1, GLOW), pageMat = std(0xffffff, 1, GLOW), woodMat = std(0xffffff, 1, GLOW);
const box = (w, h, d, m, x = 0, y = 0, z = 0) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  b.castShadow = b.receiveShadow = true;
  return b;
};

// ---- light shafts: a soft prism for each sunlit window or doorway, drawn only where the sun's shadow map says light arrives ----
const shaftMat = shareCloud(new THREE.ShaderMaterial({
  uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.lights, { col: { value: new THREE.Color(1.0, 0.96, 0.86) }, k: { value: 0.5 }, lo: { value: new THREE.Vector3(-1e5, -1e5, -1e5) }, hi: { value: new THREE.Vector3(1e5, 1e5, 1e5) } }]),
  lights: true,   // so the sun's shadow map is available: a beam is drawn only where that map says the sun really arrives
  vertexShader: `#include <common>
    #include <shadowmap_pars_vertex>
    attribute float along, fade; varying float vF; varying float vA; varying vec3 vN; varying vec3 vV; varying vec3 vW;
    void main() {
      vA = along; vF = fade; vec4 worldPosition = modelMatrix * vec4(position, 1.0);
      vN = normalize(mat3(modelMatrix) * normal); vW = worldPosition.xyz; vV = normalize(cameraPosition - worldPosition.xyz);
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
        vDirectionalShadowCoord[ 0 ] = directionalShadowMatrix[ 0 ] * worldPosition;
      #endif
      gl_Position = projectionMatrix * viewMatrix * worldPosition;
    }`,
  fragmentShader: `#include <common>
    #include <packing>
    #include <shadowmap_pars_fragment>
    ${CLOUD_GLSL}
    uniform vec3 col; uniform float k; uniform vec3 lo, hi; varying float vF; varying float vA; varying vec3 vN; varying vec3 vV; varying vec3 vW;
    void main() {
      if (any(lessThan(vW, lo)) || any(greaterThan(vW, hi))) discard;   // a beam only exists inside its own room
      float lit = 1.0;
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
        lit = getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowIntensity, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] );
      #endif
      float f = pow(abs(dot(normalize(vN), normalize(vV))), 1.2);
      float near = smoothstep(1.5, 6.0, distance(cameraPosition, vW));   // faces right next to the eye vanish
      gl_FragColor = vec4(col, f * (1.0 - vA) * smoothstep(0.0, 0.15, vA) * near * lit * cloudT(vW) * k * vF);
    }`,
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
}));
shaftMat.uniforms.k = U_RAYK;
shaftMat.uniforms.col = U_RAYCOL;
const rays = new THREE.Group();
scene.add(rays);
// an opening in a wall: corner (ox, oy, oz), running (ux, uz) along the wall, h tall, (nx, nz) pointing into the room.
// The prism is swept away from the sun until its top edge reaches the floor, and re-swept as the sun moves.
const beams = [], sweep = new THREE.Vector3();
function beam(ox, oy, oz, ux, uz, h, nx, nz, mat = shaftMat) {
  const geo = new THREE.BoxGeometry(1, 1, 1), pos = geo.attributes.position, along = new Float32Array(pos.count);
  const unit = pos.array.slice();   // the unit box, kept to sweep from
  for (let i = 0; i < pos.count; i++) along[i] = unit[i * 3 + 2] + 0.5;
  geo.setAttribute("along", new THREE.BufferAttribute(along, 1));
  geo.setAttribute("fade", new THREE.BufferAttribute(new Float32Array(pos.count), 1));
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  m.receiveShadow = true;
  rays.add(m);
  beams.push({ m, unit, ox, oy, oz, ux, uz, h, nx, nz });
}
const INSET = 0.12;   // the prism sits this far inside its opening: faces lying exactly on the shadow's edge flicker as the sun moves
function sweepBeams() {
  sweep.copy(SUNDIR).negate();
  for (const b of beams) {
    const facing = THREE.MathUtils.smoothstep(sweep.x * b.nx + sweep.z * b.nz, 0.05, 0.35);   // eases in, so a shaft never pops or lies along its wall
    b.m.visible = facing > 0;   // only openings the light actually enters
    if (!b.m.visible) continue;
    const width = Math.hypot(b.ux, b.uz), fade = b.m.geometry.attributes.fade;
    fade.array.fill(facing);
    fade.needsUpdate = true;
    const len = ((b.oy + b.h) / SUNDIR.y) * 1.02, pos = b.m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = INSET / width + (b.unit[i * 3] + 0.5) * (1 - (2 * INSET) / width), v = INSET / b.h + (b.unit[i * 3 + 1] + 0.5) * (1 - (2 * INSET) / b.h), t = b.unit[i * 3 + 2] + 0.5;   // across, up, along the beam
      pos.setXYZ(i, b.ox + b.ux * u + sweep.x * t * len, b.oy + v * b.h + sweep.y * t * len, b.oz + b.uz * u + sweep.z * t * len);
    }
    pos.needsUpdate = true;
    b.m.geometry.computeVertexNormals();
  }
}

// ---- compass: a strip of headings along the top; north is -z (toward the halls from the start), the the sun sets in the west ------------------------------
const compassEl = $("#compass"), compassTrack = $("#compass-track"), compassDeg = $("#compass-deg"), CPX = 3;   // 3 px per degree
{
  const NAMES = { 0: "N", 45: "NE", 90: "E", 135: "SE", 180: "S", 225: "SW", 270: "W", 315: "NW" };
  let html = "";
  for (let d = -360; d < 720; d += 15) {   // three turns, so the strip wraps without a seam
    const k = ((d % 360) + 360) % 360, x = (d + 360) * CPX;
    html += `<i class="${k % 45 === 0 ? "major" : ""}" style="left:${x}px"></i>`;
    if (NAMES[k]) html += `<b class="${NAMES[k].length === 1 ? "cardinal" : ""}" style="left:${x}px">${NAMES[k]}</b>`;
  }
  compassTrack.innerHTML = html;
}
const compassDir = new THREE.Vector3();
let lastBearing = -999;
function updateCompass() {
  camera.getWorldDirection(compassDir);
  const b = (((Math.atan2(compassDir.x, -compassDir.z) * 180) / Math.PI) % 360 + 360) % 360;   // clockwise from north
  if (Math.abs(b - lastBearing) < 0.1) return;
  lastBearing = b;
  compassTrack.style.transform = `translateX(${compassEl.clientWidth / 2 - (b + 360) * CPX}px)`;
  compassDeg.textContent = String(Math.round(b) % 360).padStart(3, "0") + "°";
}

// ---- outside: sky, ground haze and distant hills, so the windows look out on a horizon ----
const outer = "varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }";
const skyMat = new THREE.ShaderMaterial({
  uniforms: { ...U_DAY, time: { value: 0 }, steps: { value: 12 }, cloudTime: U_CLOUD.cloudTime, cloudSteps: U_CLOUD.cloudSteps, sunDir: U_CLOUD.sunDir },
  vertexShader: outer,
  fragmentShader: `varying vec3 vP; uniform float time, steps, night, dusk, moon, bodyUp;
    ${CLOUD_GLSL}
    void main() {
      vec3 dir = normalize(vP - cameraPosition);
      if (dir.y < 0.0) discard;
      vec3 col = mix(vec3(1.0), vec3(0.008, 0.012, 0.04), night);   // pure white by day, deep blue-black by night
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
        float jit = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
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
      col = mix(col, vec3(1.0, 0.8, 0.5), clamp(max(st, 0.0) * shine * 1.7 * smoothstep(0.0, 0.3, dir.y), 0.0, 0.92) * (1.0 - 0.65 * cover) * smoothstep(0.04, 0.075, ang) * (1.0 - moon) * bodyUp);   // none over the disc itself
      gl_FragColor = vec4(col, 1.0);
    }`,
  side: THREE.BackSide, depthWrite: false,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 16), skyMat);
sky.frustumCulled = false;
sky.renderOrder = 10;   // drawn after the walls, so the cloud shader only runs where sky shows
const oceanMat = new THREE.ShaderMaterial({
  uniforms: { ...U_DAY, time: { value: 0 }, cloudTime: U_CLOUD.cloudTime, cloudSteps: U_CLOUD.cloudSteps, sunDir: U_CLOUD.sunDir, rockC: { value: new THREE.Vector2(0, (PZ0 + PZ1) / 2) }, rockHalf: { value: new THREE.Vector2(PW / 2, (PZ1 - PZ0) / 2) } },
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
      col = mix(col, mix(vec3(1.0), vec3(0.008, 0.012, 0.04), night), smoothstep(150.0, 800.0, dist) * 0.65);   // haze toward the horizon
      gl_FragColor = vec4(col, 1.0);
    }`,
});
const land = new THREE.Mesh(new THREE.CircleGeometry(880, 48), oceanMat);
land.rotation.x = -Math.PI / 2;
land.frustumCulled = false;
scene.add(sky, land);

// ---- books and pages -----------------------------------------------------------------
function makeObj(kind, color) {   // lies flat: the group's origin sits on the surface it rests on
  const cover = std(new THREE.Color(color), 0.45);
  const g = new THREE.Group(), o = new THREE.Group();
  let lift = 0.08;
  if (kind === "open") {
    const l = box(0.5, 0.02, 0.7, pageMat, -0.26, 0.04, 0), r = box(0.5, 0.02, 0.7, pageMat, 0.26, 0.04, 0);
    l.rotation.z = 0.08; r.rotation.z = -0.08;
    g.add(box(1.1, 0.03, 0.76, cover, 0, 0.015, 0), l, r);
    lift = 0;
  } else if (kind === "page") {
    g.add(box(0.62, 0.86, 0.01, pageMat), box(0.4, 0.04, 0.012, cover, 0, 0.25, 0), box(0.4, 0.04, 0.012, cover, 0, 0.1, 0));
    g.rotation.x = -Math.PI / 2;
    lift = 0.006;
  } else if (kind === "stack") {
    for (let i = 0; i < 3; i++) {
      const b = box(0.8 - i * 0.06, 0.14, 0.55, i % 2 ? cover : pageMat, 0, (i - 1) * 0.15, 0);
      b.rotation.y = i * 0.35;
      g.add(b);
    }
    lift = 0.22;
  } else {
    g.add(box(0.56, 0.76, 0.02, cover, 0, 0, 0.07), box(0.56, 0.76, 0.02, cover, 0, 0, -0.07),
          box(0.52, 0.72, 0.12, pageMat, 0.02, 0, 0), box(0.03, 0.76, 0.16, cover, -0.27, 0, 0));
    g.rotation.x = -Math.PI / 2;
  }
  g.position.y = lift;
  o.add(g);
  return o;
}

// ---- the playground ------------------------------------------------------------------
// One flat platform in the sea. Each ROOMS entry is a plain hall (walls, windows, flat roof) in a row along the
// north edge. South of the halls is a test course (jump blocks, stairs, pillars, corners, a low tunnel) for movement.
const solids = [];   // boxes { x0, z0, x1, z1, y0, y1 } and circles { cx, cz, r, y0, y1 }: they stop you, and their tops are floors
const loci = [];
const N = NR, hallX = (i) => (i - (N - 1) / 2) * SP;
const baseAt = (x, z) => (Math.abs(x) <= PW / 2 && z >= PZ0 && z <= PZ1 ? 0 : -Infinity);

function solid(x0, z0, x1, z1, y0, y1) { const o = { x0, z0, x1, z1, y0, y1, on: true }; solids.push(o); return o; }
function block(x0, z0, x1, z1, y0, y1, mat = wallMat) {
  scene.add(box(x1 - x0, y1 - y0, z1 - z0, mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
  return solid(x0, z0, x1, z1, y0, y1);
}
// a wall along x (axis "x", z = f) or along z, thickness t, with openings [{ a, b, y0, y1 }] measured along it
function wall(axis, f, a0, a1, y0, y1, t, ops = []) {
  const put = (s0, s1, ya, yb) => {
    if (s1 - s0 < 0.01 || yb - ya < 0.01) return;
    s0 -= 0.01; s1 += 0.01;   // pieces overlap a hair, so no light or shadow gets through the seams
    if (axis === "x") block(s0, f - t / 2, s1, f + t / 2, ya, yb); else block(f - t / 2, s0, f + t / 2, s1, ya, yb);
  };
  let cur = a0;
  [...ops].sort((p, q) => p.a - q.a).forEach((o) => {
    put(cur, o.a, y0, y1);
    put(o.a, o.b, y0, o.y0);   // under the opening
    put(o.a, o.b, o.y1, y1);   // over it
    cur = o.b;
  });
  put(cur, a1, y0, y1);
}

scene.add(box(PW, 16, PZ1 - PZ0, [cliffMat, cliffMat, groundMat, cliffMat, cliffMat, cliffMat], 0, -8, (PZ0 + PZ1) / 2));   // the platform: green on top (y = 0), pale stone down the sides

// -- the halls
const win = (c) => ({ a: c - 1.2, b: c + 1.2, y0: 1.0, y1: 3.7 });
const doorway = (c) => ({ a: c - 1.6, b: c + 1.6, y0: 0, y1: 3.8 });
const WI = HALF - WT / 2;   // distance from a hall's centre to its inner wall faces
for (let i = 0; i < N; i++) {
  const hx = hallX(i), room = ROOMS[i];
  wall("z", hx - HALF, -HALF - WT / 2, HALF + WT / 2, 0, HH, WT, [win(-6), win(0), win(6)]);   // west
  wall("z", hx + HALF, -HALF - WT / 2, HALF + WT / 2, 0, HH, WT, [win(-6), win(0), win(6)]);   // east
  wall("x", -HALF, hx - HALF + WT / 2, hx + HALF - WT / 2, 0, HH, WT, [win(hx - 5.5), win(hx + 5.5)]);   // north
  wall("x", HALF, hx - HALF + WT / 2, hx + HALF - WT / 2, 0, HH, WT, [win(hx - 6.5), doorway(hx), win(hx + 6.5)]);   // south, with the door
  block(hx - HALF - WT / 2, -HALF - WT / 2, hx + HALF + WT / 2, HALF + WT / 2, HH, HH + 0.4, floorMat);   // roof
  scene.add(box(2 * HALF + WT, 0.02, 2 * HALF + WT, floorMat, hx, 0, 0));   // a white floor, 1 cm proud of the lawn (visual only; you still stand on y = 0)

  // sun or moon through whichever openings face it, only inside this hall
  const sm = shareCloud(shaftMat.clone());
  sm.uniforms.k = U_RAYK;
  sm.uniforms.col = U_RAYCOL;
  sm.uniforms.lo.value.set(hx - WI, 0, -WI);
  sm.uniforms.hi.value.set(hx + WI, HH, WI);
  for (const c of [-6, 0, 6]) {
    beam(hx - WI, 1.0, c - 1.2, 0, 2.4, 2.7, 1, 0, sm);   // west windows
    beam(hx + WI, 1.0, c - 1.2, 0, 2.4, 2.7, -1, 0, sm);   // east windows
  }
  for (const c of [hx - 5.5, hx + 5.5]) beam(c - 1.2, 1.0, -WI, 2.4, 0, 2.7, 0, 1, sm);   // north windows
  for (const c of [hx - 6.5, hx + 6.5]) beam(c - 1.2, 1.0, WI, 2.4, 0, 2.7, 0, -1, sm);   // south windows
  beam(hx - 1.6, 0, WI, 3.2, 0, 3.8, 0, -1, sm);   // the doorway

  if (!room) continue;
  (room.blocks || []).forEach((b) => {   // optional extra steps and platforms, measured from the hall centre
    block(hx + b.x - b.w / 2, b.z - b.d / 2, hx + b.x + b.w / 2, b.z + b.d / 2, 0, b.h, blockMat);
  });
  room.loci.forEach((l, k) => {
    // two clockwise arcs around the hall that skip the south door (angle 0 = south, 180 = north)
    const s = ((k + 0.5) / room.loci.length) * 240;
    const a = ((s <= 120 ? 40 + s : 80 + s) * Math.PI) / 180;
    const px = hx - Math.sin(a) * 5.6, pz = Math.cos(a) * 5.6;
    const dx = hx - px, dz = -pz, len = Math.hypot(dx, dz);
    const sx = px + (dx / len) * 2.6, sz = pz + (dz / len) * 2.6, yaw = Math.atan2(sx - px, sz - pz);
    const g = new THREE.Group();   // a small table with the thing resting on it
    g.position.set(px, 0, pz);
    g.add(box(0.95, 0.05, 0.95, woodMat, 0, TH - 0.025, 0));
    for (const [lx, lz] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) g.add(box(0.07, TH - 0.05, 0.07, woodMat, lx, (TH - 0.05) / 2, lz));
    const obj = makeObj(l.shape, l.color ?? PALETTE[loci.length % PALETTE.length]);
    obj.position.y = TH;
    obj.rotation.y = yaw + (((k * 37 + i * 17) % 11) - 5) * 0.05;   // the item faces the viewer, a little askew
    g.add(obj);
    scene.add(g);
    solid(px - 0.5, pz - 0.5, px + 0.5, pz + 0.5, 0, TH);
    const rec = { ...l, room: room.name, roomIndex: i, k: k + 1, of: room.loci.length, px, pz, sx, sz, yaw, g, lvl: 0,
                  vx: px + ((sx - px) / 2.6) * 1.9, vz: pz + ((sz - pz) / 2.6) * 1.9, vy: TH + 1.45, vp: -Math.atan2(1.35, 1.9) };
    g.userData.locus = rec;
    loci.push(rec);
  });
}
loci.forEach((l, i) => { l.i = i; });

// -- the test course, south of the halls. Add or move anything here.
const slab = (x, z, w, d, h, y0 = 0) => block(x - w / 2, z - d / 2, x + w / 2, z + d / 2, y0, y0 + h, blockMat);
// jump blocks: 0.2 and 0.45 are walked up, the rest need a jump
[0.2, 0.45, 0.7, 1.0, 1.5, 2.2].forEach((h, k) => slab(-10 + k * 4, 50, 2, 2, h));
// a straight flight of stairs (16 steps, 0.2 up, 0.4 along) to a platform, then a flight down the far side
// each flight is ONE mesh (a stepped profile pulled along x), so there are no seams between steps for light to leak through; the per-step boxes are only for collision
function flight(x0, x1, zStart, tops, run) {   // tops[k] is the height of step k, which runs from zStart - k*run to zStart - (k+1)*run
  const u0 = -zStart, shape = new THREE.Shape();   // profile in (u = -z, height); it sinks 5 cm below the floor so nothing is coplanar with it
  shape.moveTo(u0, -0.05);
  tops.forEach((t, k) => { shape.lineTo(u0 + k * run, t); shape.lineTo(u0 + (k + 1) * run, t); });
  shape.lineTo(u0 + tops.length * run, -0.05);
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: x1 - x0, bevelEnabled: false }), blockMat);
  m.rotation.y = Math.PI / 2;
  m.position.set(x0, 0, 0);
  m.castShadow = m.receiveShadow = true;
  scene.add(m);
  tops.forEach((t, k) => solid(x0, zStart - (k + 1) * run, x1, zStart - k * run, 0, t));
}
flight(-31.2, -28.8, 44, Array.from({ length: 16 }, (_, k) => (k + 1) * 0.2), 0.4);
flight(-31.2, -28.8, 31, Array.from({ length: 15 }, (_, k) => 3.0 - k * 0.2), 0.4);   // 15 steps, 3.0 down to 0.2 (a 16th, 0.0 high, would sit exactly in the lawn's plane and flicker)
slab(-30, 34.3, 6, 6.6, 3.2);
// corners, a 1 m gap, a row of pillars, a three-sided alcove
slab(24, 40, 6, 0.6, 3); slab(21.3, 42.5, 0.6, 5, 3);
slab(30, 36, 4, 0.6, 3); slab(35, 36, 4, 0.6, 3);
for (let k = 0; k < 9; k++) slab(22 + k * 1.5, 30, 0.5, 0.5, 3);
slab(25.7, 23, 0.6, 4, 3); slab(28.3, 23, 0.6, 4, 3); slab(27, 21, 3.2, 0.6, 3);
// a low tunnel: 2.3 m clear (your head is 2.1 m: the eye sits 0.4 m below it, so the camera never touches the roof)
slab(12.4, 24, 0.4, 8, 2.3); slab(15.6, 24, 0.4, 8, 2.3); block(12.2, 20, 15.8, 28, 2.25, 2.7, blockMat);   // the roof sinks 5 cm into the walls, so no seam lets light through

// ---- grass and wind -------------------------------------------------------------------
// Every blade is placed on the GPU from a fixed seed, wrapped around you, so the lawn is always under your feet and costs nothing to move. A mask keeps
// blades out from under halls, blocks and stairs (and right up to their feet). Wind rolls broad gusts downwind (the same way the clouds drift); blades lean
// and flutter with them, brighten as they bend, and stay flattened behind you for a few seconds. Pale motes drift downwind through the air.
const WIND = new THREE.Vector2(-0.95, -0.32);   // the way the wind blows (and the clouds go)
const MPX = 8, MW = Math.ceil(PW * MPX), MD = Math.ceil((PZ1 - PZ0) * MPX);   // grass mask: 8 pixels per metre, so grass meets the edge of every object
const maskData = new Uint8Array(MW * MD).fill(255);
const clearRect = (x0, z0, x1, z1, m = 0) => {   // zero every mask pixel whose centre lies inside the rectangle grown by m
  const i0 = Math.max(0, Math.floor((x0 - m + PW / 2) * MPX) - 1), i1 = Math.min(MW - 1, Math.ceil((x1 + m + PW / 2) * MPX) + 1);
  const j0 = Math.max(0, Math.floor((z0 - m - PZ0) * MPX) - 1), j1 = Math.min(MD - 1, Math.ceil((z1 + m - PZ0) * MPX) + 1);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const cx = (i + 0.5) / MPX - PW / 2, cz = (j + 0.5) / MPX + PZ0;
    if (cx >= x0 - m && cx <= x1 + m && cz >= z0 - m && cz <= z1 + m) maskData[j * MW + i] = 0;
  }
};
for (let i = 0; i < N; i++) clearRect(hallX(i) - HALF - WT / 2, -HALF - WT / 2, hallX(i) + HALF + WT / 2, HALF + WT / 2);   // under each hall
solids.forEach((o) => { if (o.cx === undefined && o.y0 < 0.1 && o.y1 > 0.1) clearRect(o.x0, o.z0, o.x1, o.z1); });   // under blocks, stairs, pillars, walls: grass grows right up to their feet
clearRect(-PW / 2 - 1, PZ0 - 1, PW / 2 + 1, PZ0 + 0.1); clearRect(-PW / 2 - 1, PZ1 - 0.1, PW / 2 + 1, PZ1 + 1);   // a thin bare rim at the edge
clearRect(-PW / 2 - 1, PZ0 - 1, -PW / 2 + 0.1, PZ1 + 1); clearRect(PW / 2 - 0.1, PZ0 - 1, PW / 2 + 1, PZ1 + 1);
const maskTex = new THREE.DataTexture(maskData, MW, MD, THREE.RedFormat, THREE.UnsignedByteType);
maskTex.magFilter = maskTex.minFilter = THREE.LinearFilter;
maskTex.needsUpdate = true;
const GRASS_MASK_GLSL = `uniform sampler2D grassMask;
  float grassOk(vec2 xz) {   // 1 where grass may grow, 0 under objects, with a crisp edge
    vec2 uv = vec2((xz.x + ${(PW / 2).toFixed(2)}) / ${PW.toFixed(2)}, (xz.y - ${PZ0.toFixed(2)}) / ${(PZ1 - PZ0).toFixed(2)});
    return (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) ? smoothstep(0.35, 0.65, texture2D(grassMask, uv).r) : 0.0;
  }`;
const U_GRASS = { grassMask: { value: maskTex } };

// the trail: a 64 m torus of "how flattened is the grass here, and which way was it pushed", written each frame from where you stand and
// recovering over about 9 seconds. It is world-anchored (it wraps), so it never has to scroll.
const TRAIL_PX = 256;
const trailRT = [0, 1].map(() => new THREE.WebGLRenderTarget(TRAIL_PX, TRAIL_PX, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false }));
const U_TRAIL = { grassTrail: { value: trailRT[0].texture } };
const trailMat = new THREE.ShaderMaterial({
  uniforms: { prev: { value: null }, a: { value: new THREE.Vector2() }, b: { value: new THREE.Vector2() }, dt: { value: 0 }, on: { value: 0 } },
  vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
  fragmentShader: `uniform sampler2D prev; uniform vec2 a, b; uniform float dt, on; varying vec2 vUv;
    void main() {
      vec2 w = b + mod(vUv * 64.0 - b + 32.0, 64.0) - 32.0;   // this texel's world position, the copy nearest you
      vec2 ab = b - a;
      float h = clamp(dot(w - a, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);
      vec2 diff = w - (a + ab * h);   // from the path you just walked (a to b)
      float dd = length(diff);
      float s = on * (1.0 - smoothstep(0.3, 0.9, dd));
      vec4 pv = texture2D(prev, vUv);
      float amt = max(pv.b - dt / 9.0, 0.0);   // blades stand back up over about 9 s
      vec2 pxy = pv.b > 1e-4 ? pv.rg * (amt / pv.b) : vec2(0.0);
      if (s > amt) { amt = s; pxy = diff / max(dd, 0.05) * s; }   // fresh trampling wins; blades are pushed away from the path
      gl_FragColor = vec4(pxy, amt, 1.0);
    }`,
  depthTest: false, depthWrite: false,
});
const trailScene = new THREE.Scene(), trailCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
trailScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), trailMat));
trailRT.forEach((r) => { renderer.setRenderTarget(r); renderer.clear(); });
renderer.setRenderTarget(null);
let trailI = 0, trailLast = null;
function updateTrail(dt, on) {
  const read = trailRT[trailI], write = trailRT[1 - trailI];
  trailMat.uniforms.prev.value = read.texture;
  trailMat.uniforms.b.value.set(p.x, p.z);
  trailMat.uniforms.a.value.copy(trailLast && Math.hypot(trailLast.x - p.x, trailLast.y - p.z) < 5 ? trailLast : trailMat.uniforms.b.value);
  trailMat.uniforms.dt.value = dt;
  trailMat.uniforms.on.value = on ? 1 : 0;
  renderer.setRenderTarget(write);
  renderer.render(trailScene, trailCam);
  renderer.setRenderTarget(null);
  U_TRAIL.grassTrail.value = write.texture;
  trailI = 1 - trailI;
  trailLast = (trailLast ?? new THREE.Vector2()).set(p.x, p.z);
}

// the lawn, in three rings so it reaches the horizon: a dense ring of detailed blades around you, then thinner rings of simpler blades. Blade size depends
// only on distance (so a ring's blades match its neighbour's where they overlap), and rings blend by thinning out blade by blade, not by shrinking, so there is
// no visible edge to a ring.
const GROUND_LIN = (() => { const c = new THREE.Color(GROUND); return `${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)}`; })();   // the lawn colour in the shader's linear space
const GRASS_RINGS = [   // tile: wrap size (m); inn/out: where the ring fades in and out (m from you); n: blade counts at low/high; trail: reads the trail and edge push
  { tile: 60, inn: [0, 0], out: [10, 28], n: [45000, 110000], verts: 7, trail: 1 },
  { tile: 160, inn: [10, 28], out: [48, 76], n: [50000, 120000], verts: 3, trail: 0 },
  { tile: 250, inn: [48, 76], out: [100, 124], n: [30000, 70000], verts: 3, trail: 0 },
];
function makeBlade(verts) {   // 7 vertices (a tapering blade with a pointed tip) or 3 (a plain triangle), 1 unit tall; the shader sizes it
  const base = new THREE.Color(0x56a243), tip = new THREE.Color(0xb9df78);
  const lv = verts === 7 ? [[0, 0.5], [0.4, 0.42], [0.75, 0.3]] : [[0, 0.5]], pos = [], col = [];
  lv.forEach(([t, hw]) => { const c = base.clone().lerp(tip, t); pos.push(-hw, t, 0, hw, t, 0); col.push(c.r, c.g, c.b, c.r, c.g, c.b); });
  pos.push(0, 1, 0); col.push(tip.r, tip.g, tip.b);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(verts === 7 ? [0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5, 4, 6, 5] : [0, 2, 1]);
  return g;
}
const grass = new THREE.Group();
const grassRings = GRASS_RINGS.map((r, k) => {
  const blade = makeBlade(r.verts), geo = new THREE.InstancedBufferGeometry();
  geo.index = blade.index;
  geo.setAttribute("position", blade.attributes.position);
  geo.setAttribute("color", blade.attributes.color);
  let a = 0x9e3779b9 + k * 7919;   // fixed seeds: the same lawn every visit
  const rnd = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const seed = new Float32Array(r.n[1] * 4);
  for (let i = 0; i < seed.length; i++) seed[i] = rnd();
  geo.setAttribute("seed", new THREE.InstancedBufferAttribute(seed, 4));
  geo.instanceCount = r.n[1];
  const mat = std(0xffffff, 1, GLOW, GROUND);
  mat.vertexColors = true;
  mat.side = THREE.DoubleSide;
  const lighting = mat.onBeforeCompile;   // the cloud-shadow hook from std()
  const ringUniforms = { gTile: { value: r.tile }, gIn: { value: new THREE.Vector2(...r.inn) }, gOut: { value: new THREE.Vector2(...r.out) }, gTrail: { value: r.trail } };
  mat.onBeforeCompile = (sh) => {   // identical text for every ring (the rings differ only in uniforms), so the program is shared
    lighting(sh);
    Object.assign(sh.uniforms, U_GRASS, U_TRAIL, ringUniforms);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>
        attribute vec4 seed; uniform float cloudTime, gTile, gTrail; uniform vec2 gIn, gOut; uniform sampler2D grassTrail;
        ${GRASS_MASK_GLSL}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        {
          vec2 cam = cameraPosition.xz;
          vec2 off = mod(seed.xy * gTile - cam + 0.5 * gTile, gTile) - 0.5 * gTile;   // this blade's spot, wrapped around you
          vec2 root = cam + off;
          float dist = length(off);
          float f = (gOut.y > gOut.x ? 1.0 - smoothstep(gOut.x, gOut.y, dist) : 1.0) * (gIn.y > gIn.x ? smoothstep(gIn.x, gIn.y, dist) : 1.0);   // how much of this ring is here
          float r = fract(seed.x * 17.3 + seed.y * 131.7 + seed.w * 7.1);   // this blade's own threshold: rings blend by thinning out, blade by blade
          float live = clamp((f * 1.2 - r) * 5.0, 0.0, 1.0) * grassOk(root);   // and none under objects: grass runs right up to their feet
          float wS = 1.0 + dist * 0.1, hS = 1.0 + dist / 70.0;   // blades get wider and taller with distance, the same for every ring, so coverage holds up
          vec2 ep = vec2(0.0);   // near an object, blades fan away from it instead of poking through it
          if (gTrail > 0.5) ep = vec2(grassOk(root + vec2(0.3, 0.0)) - grassOk(root - vec2(0.3, 0.0)), grassOk(root + vec2(0.0, 0.3)) - grassOk(root - vec2(0.0, 0.3)));
          vec4 tv = gTrail > 0.5 ? texture2D(grassTrail, root / 64.0) : vec4(0.0);   // trampled? (xy: pushed away from your path, z: how flat)
          float t = position.y;
          float H0 = (0.3 + 0.45 * seed.z) * hS * live;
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
          p.xz += across * position.x * (0.075 + 0.04 * seed.w) * wS * live;
          p.xz += (wd * (lean + flutter) * H + tv.xy * H0 * 0.7 + ep * H0 * 0.9) * bend;
          p.y = t * H - (lean + length(tv.xy) * 0.6) * bend * H * 0.3;
          transformed = p;
          vColor = mix(vColor, vec3(${GROUND_LIN}), smoothstep(20.0, 110.0, dist) * 0.65);   // far blades melt into the lawn colour
          vColor *= 1.0 + 0.5 * (gust - 0.35) * t;   // blades brighten as a gust bends them: the wind shows as light rolling over the lawn
        }`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n  normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);   // blades are lit like the ground, whichever face you see");
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  grass.add(mesh);
  return { geo, n: r.n };
});
scene.add(grass);

// pale motes on the wind: they show its direction and speed, and give the air some depth
const MOTES = 600;
const moteGeo = new THREE.BufferGeometry();
moteGeo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(MOTES * 3), 3));
moteGeo.setAttribute("seed", new THREE.Float32BufferAttribute(Array.from({ length: MOTES * 3 }, () => Math.random()), 3));
const motes = new THREE.Points(moteGeo, new THREE.ShaderMaterial({
  uniforms: { cloudTime: U_CLOUD.cloudTime, ...U_GRASS },
  vertexShader: `attribute vec3 seed; uniform float cloudTime; varying float vA;
    ${GRASS_MASK_GLSL}
    void main() {
      vec3 box = vec3(64.0, 8.0, 64.0);
      vec2 drift = vec2(${WIND.x.toFixed(2)}, ${WIND.y.toFixed(2)}) * 4.5 * cloudTime;
      vec2 off = mod(seed.xz * box.xz + drift - cameraPosition.xz + 0.5 * box.xz, box.xz) - 0.5 * box.xz;
      vec3 wp = vec3(cameraPosition.x + off.x, 0.3 + seed.y * box.y + 0.35 * sin(cloudTime * 1.3 + seed.x * 40.0), cameraPosition.z + off.y);
      float edge = max(abs(off.x), abs(off.y)) / (0.5 * box.x);
      vA = (1.0 - smoothstep(0.55, 0.95, edge)) * (wp.y > 5.0 ? 1.0 : grassOk(wp.xz)) * 0.8;
      vec4 mv = viewMatrix * vec4(wp, 1.0);
      gl_PointSize = clamp(34.0 / max(-mv.z, 0.5), 1.5, 5.0);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `varying float vA;
    void main() { float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(1.0, 0.96, 0.8, (1.0 - smoothstep(0.15, 0.5, d)) * vA); }`,
  transparent: true, depthWrite: false,
}));
motes.frustumCulled = false;
scene.add(motes);

// ---- player --------------------------------------------------------------------------
const p = { ...START };
const trail = [];   // recent spots you stood on freely, for unstuck
let trailT = 0;
let wasG = false, tw = null, cur = null, grace = 0, wantLock = false, scripted = false, zoom = 1, stepOff = 0, ip = { x: 0, y: EYE, z: 0, yaw: 0, pitch: 0 };

// an invisible capsule that only casts the player's shadow
const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.4, 1.0, 6, 16), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
body.castShadow = true;
scene.add(body);

function blocked(x, z) {   // would a capsule at (x, z) overlap anything that is in the way at its body height?
  const lo = p.y + STEP, hi = p.y + HB - 0.01;
  for (const o of solids) {
    if (o.on === false || o.y1 <= lo || o.y0 >= hi) continue;
    if (o.cx !== undefined) { if (Math.hypot(x - o.cx, z - o.cz) < o.r + R) return true; continue; }
    const dx = Math.max(o.x0 - x, 0, x - o.x1), dz = Math.max(o.z0 - z, 0, z - o.z1);
    if (dx * dx + dz * dz < R * R) return true;
  }
  return false;
}
const free = (x, z) => !blocked(x, z);
function unembed() {   // if the move left you inside a wall or corner, push out the shortest way; returns how far you were pushed (so the caller can slide)
  let tx = 0, tz = 0;
  for (let n = 0; n < 4; n++) {
    let moved = false;
    const lo = p.y + STEP, hi = p.y + HB - 0.01;
    for (const o of solids) {
      if (o.on === false || o.y1 <= lo || o.y0 >= hi) continue;
      let nx = 0, nz = 0;
      if (o.cx !== undefined) {
        const dx = p.x - o.cx, dz = p.z - o.cz, d = Math.hypot(dx, dz), m = o.r + R;
        if (d >= m) continue;
        if (d > 1e-4) { nx = (dx / d) * (m - d); nz = (dz / d) * (m - d); } else nz = m;
      } else {
        const cx = Math.min(Math.max(p.x, o.x0), o.x1), cz = Math.min(Math.max(p.z, o.z0), o.z1);
        const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
        if (d2 >= R * R) continue;
        if (d2 > 1e-8) { const d = Math.sqrt(d2); nx = (dx / d) * (R - d); nz = (dz / d) * (R - d); }
        else {   // the centre is inside the box: leave by the nearest face
          const l = p.x - o.x0, r = o.x1 - p.x, t = p.z - o.z0, b = o.z1 - p.z, m = Math.min(l, r, t, b);
          if (m === l) nx = -(l + R); else if (m === r) nx = r + R; else if (m === t) nz = -(t + R); else nz = b + R;
        }
      }
      p.x += nx; p.z += nz; tx += nx; tz += nz; moved = true;
    }
    if (!moved) break;
  }
  return tx || tz ? [tx, tz] : null;
}
function ceilingAt(y) {   // the lowest underside above a head at feet height y that your circle is under
  let c = Infinity;
  for (const o of solids) {
    if (o.on === false || o.y0 < y + HB - 0.05 || o.y0 >= c) continue;
    const near = o.cx !== undefined ? Math.hypot(p.x - o.cx, p.z - o.cz) < o.r + R : (() => { const dx = Math.max(o.x0 - p.x, 0, p.x - o.x1), dz = Math.max(o.z0 - p.z, 0, p.z - o.z1); return dx * dx + dz * dz < R * R; })();
    if (near) c = o.y0;
  }
  return c;
}
function groundAt(x, z, y) {   // the highest thing you could stand on: anything whose top is within a step of your feet and under your feet's circle
  let h = baseAt(x, z);
  const reach = y + STEP + 0.01;
  for (const o of solids) {
    if (o.on === false || o.y1 > reach || o.y1 <= h) continue;
    let near;
    if (o.cx !== undefined) near = Math.hypot(x - o.cx, z - o.cz) < o.r + GR;
    else { const dx = Math.max(o.x0 - x, 0, x - o.x1), dz = Math.max(o.z0 - z, 0, z - o.z1); near = dx * dx + dz * dz < GR * GR; }
    if (near) h = o.y1;
  }
  return h;
}
const roomOf = () => { for (let i = 0; i < N; i++) if (Math.abs(p.x - hallX(i)) < WI - 0.3 && Math.abs(p.z) < WI - 0.3 && p.y < HH) return i; return -1; };
const wrap = (a) => ((((a + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;

function look(dx, dy) {
  if (card.classList.contains("on") && performance.now() > grace) close();   // looking away puts it down
  const s = (0.0022 * cfg.sens * (cfg.fov / 90)) / zoom;
  p.yaw -= dx * s;
  p.pitch = Math.max(-MAXP, Math.min(MAXP, p.pitch - dy * s));
  tw = null;
}

const keys = {};
const keyOf = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
addEventListener("keydown", (e) => {
  const k = keyOf(e);
  keys[k] = true;
  if (wantLock && !locked() && k !== "c" && !card.classList.contains("on") && !settingsOpen()) lockIn();
  if (k === "Tab") { e.preventDefault(); $("#keys").hidden = false; }
  else if (k === "e") { const t = target(); if (t) open(t, false); }
  else if (k === "x") close();
  else if (k === "c") unlock();
  else if (k === "u") unstuck();
  else if (k === "n") nav(1);
  else if (k === "p") nav(-1);
  if (k.startsWith("Arrow") || k === " " || k === "Alt" || k === "PageUp" || k === "PageDown" || k === "End") e.preventDefault();
});
addEventListener("keyup", (e) => {
  const k = keyOf(e);
  delete keys[k];
  if (k === "Tab") $("#keys").hidden = true;
  if (k === "c" && wantLock) lockIn();
});
function unstuck() {   // step back along where you walked; nothing left to go back to means the landing
  let i = trail.length - 1;
  while (i >= 0 && Math.hypot(trail[i].x - p.x, trail[i].z - p.z) < 3 && Math.abs(trail[i].y - p.y) < 2) i--;
  const to = i >= 0 ? trail[i] : START;
  trail.length = Math.max(0, i);
  Object.assign(p, { x: to.x, y: to.y, z: to.z, vx: 0, vy: 0, vz: 0 });
  tw = null; stepOff = 0;
}
$("#unstuck").onclick = unstuck;
addEventListener("blur", () => { for (const k in keys) delete keys[k]; $("#keys").hidden = true; dropStick(); drag = null; });

// mouse: click to focus (pointer lock), then move to look
const canvas = $("#c");
const locked = () => document.pointerLockElement === canvas;
const unlock = () => { if (locked()) { scripted = true; document.exitPointerLock(); } };   // we let go on purpose: take it back later
const lockIn = () => { if (!locked()) { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } };
canvas.addEventListener("click", (e) => {
  if (e.pointerType === "touch") return;
  if (!locked()) { if (settingsOpen()) return; canvas.requestPointerLock(); return; }
  const t = target();
  if (t) open(t, false);
});
document.addEventListener("mousemove", (e) => { if (locked()) look(e.movementX, e.movementY); });
document.addEventListener("pointerlockchange", () => {
  document.body.classList.toggle("locked", locked());
  if (locked()) wantLock = true; else if (!scripted) wantLock = false;   // esc means leave it alone
  scripted = false;
});

// touch: drag to look, tap an object
const ray = new THREE.Raycaster();
// the left side of the screen is a walking stick that appears under your thumb, anywhere else looks around; both at once work
const stick = { id: null, x: 0, y: 0, dx: 0, dy: 0 }, stickEl = $("#stick"), knob = stickEl.firstElementChild, REACH = 50;
let drag = null;
function dropStick() { stick.id = null; stick.dx = stick.dy = 0; stickEl.hidden = true; }
canvas.addEventListener("pointerdown", (e) => {
  if (e.pointerType !== "touch") return;
  canvas.setPointerCapture(e.pointerId);
  if (stick.id === null && e.clientX < innerWidth * 0.4) {
    Object.assign(stick, { id: e.pointerId, x: e.clientX, y: e.clientY });
    Object.assign(stickEl.style, { left: `${e.clientX}px`, top: `${e.clientY}px` });
    knob.style.transform = "";
    stickEl.hidden = false;
  } else if (!drag) drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY };
});
canvas.addEventListener("pointermove", (e) => {
  if (e.pointerId === stick.id) {
    let x = (e.clientX - stick.x) / REACH, y = (e.clientY - stick.y) / REACH;
    const l = Math.max(1, Math.hypot(x, y));
    x /= l; y /= l;
    knob.style.transform = `translate(${x * REACH}px, ${y * REACH}px)`;
    const dead = Math.hypot(x, y) < 0.15;
    stick.dx = dead ? 0 : x; stick.dy = dead ? 0 : y;
  } else if (drag && e.pointerId === drag.id) {
    look(e.clientX - drag.lx, e.clientY - drag.ly);
    drag.lx = e.clientX; drag.ly = e.clientY;
  }
});
canvas.addEventListener("pointercancel", (e) => { if (e.pointerId === stick.id) dropStick(); else if (drag && e.pointerId === drag.id) drag = null; });
canvas.addEventListener("pointerup", (e) => {
  if (e.pointerId === stick.id) { dropStick(); return; }
  if (!drag || e.pointerId !== drag.id) return;
  const moved = Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6;
  drag = null;
  if (moved) return;
  ray.setFromCamera(toSource((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), camera);
  const hit = ray.intersectObjects(loci.map((l) => l.g), true)[0];
  let o = hit && hit.object;
  while (o && !o.userData.locus) o = o.parent;
  if (o && o.userData.locus.roomIndex === roomOf()) open(o.userData.locus, true);
});

const jumpBtn = $("#jump"), openBtn = $("#open");
jumpBtn.addEventListener("pointerdown", (e) => { jumpBtn.setPointerCapture(e.pointerId); keys[" "] = true; });
for (const n of ["pointerup", "pointercancel"]) jumpBtn.addEventListener(n, () => delete keys[" "]);
openBtn.onclick = () => { const t = target(); if (t) open(t, false); };
// landscape: where the browser allows it, the first tap goes full screen and locks the turn; elsewhere the page asks you to rotate
if (touch) {
  document.body.classList.add("touch");
  addEventListener("click", async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      await screen.orientation.lock("landscape");
    } catch (e) {}   // iPhones allow neither
  });
}

// screen position -> where that point sits in the flat render (mirrors the shader below)
function toSource(nx, ny) {
  const u = post.uniforms, d = u.d.value, A = d + 1;
  const X = ((nx + u.shift.value.x) * u.xe.value) / u.zoom.value, Y = ((ny + u.shift.value.y) * u.xe.value) / u.aspect.value / u.zoom.value;
  const phi = Math.atan2(X, A) + Math.asin(Math.max(-1, Math.min(1, (X * d) / Math.hypot(A, X))));
  const c = Math.cos(phi);
  return new THREE.Vector2(Math.tan(phi) / u.tm.value, (((Y * (d + c)) / A / c) * u.aspect.value) / u.tm.value);
}

// the locus you are facing, if close enough
function target() {
  const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
  let best = null, score = 0.85;
  for (const l of loci) {
    const dx = l.px - p.x, dz = l.pz - p.z, d = Math.hypot(dx, dz);
    if (d > 6 || roomOf() !== l.roomIndex) continue;
    const c = (dx * fx + dz * fz) / d;
    if (c > score) { score = c; best = l; }
  }
  return best;
}

// ---- card, travel --------------------------------------------------------------------
const card = $("#card"), fade = $("#fade"), panel = $("#settings");
const settingsOpen = () => !panel.hidden;
function go(l) {
  if (l.roomIndex !== roomOf() || calm) {
    fade.classList.add("on");
    setTimeout(() => { Object.assign(p, { x: l.sx, z: l.sz, y: l.lvl, yaw: l.yaw, pitch: 0, vx: 0, vz: 0, vy: 0 }); tw = null; fade.classList.remove("on"); }, 230);
    return;
  }
  tw = { t: 0, x: p.x, z: p.z, yaw: p.yaw, pitch: p.pitch, dy: wrap(l.yaw - p.yaw), tp: 0, b: l };
}
function open(l, travel) {
  const was = card.classList.contains("on");
  cur = l;
  $("#c-meta").textContent = `${l.room} · ${l.k}/${l.of}`;
  $("#c-title").textContent = l.title;
  $("#c-image").textContent = l.image;
  $("#c-recall").textContent = l.recall;
  card.classList.add("on");
  grace = performance.now() + 500;
  unlock();   // free the cursor so the card's buttons can be clicked
  if (!was) Object.assign(ip, { x: p.x, y: p.y + EYE + stepOff, z: p.z, yaw: p.yaw, pitch: p.pitch });
  if (travel && l.roomIndex !== roomOf()) go(l);
}
function close() { card.classList.remove("on"); if (wantLock) lockIn(); }
function nav(d) { open(loci[(cur ? cur.i + d + loci.length : d > 0 ? 0 : loci.length - 1) % loci.length], true); }
$("#next").onclick = () => nav(1);
$("#prev").onclick = () => nav(-1);
$("#close").onclick = close;
$("#open-settings").onclick = () => { unlock(); panel.hidden = false; };
$("#close-settings").onclick = () => { panel.hidden = true; if (wantLock) lockIn(); };

// ---- view: panini remap -------------------------------------
// The scene is drawn flat and wide into a target (with depth), then remapped in one pass that also
// does the focus zoom and slides the picture to the free half.
const rt = new THREE.WebGLRenderTarget(1, 1, { samples: touch ? 2 : 4 });
const post = new THREE.ShaderMaterial({
  uniforms: { tex: { value: rt.texture }, aspect: { value: 1 }, d: { value: 0.6 }, xe: { value: 1 }, tm: { value: 1 },
              zoom: { value: 1 }, shift: { value: new THREE.Vector2() }, expo: { value: 1 } },
  vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
  fragmentShader: `
    uniform sampler2D tex; uniform float aspect, d, xe, tm, zoom, expo; uniform vec2 shift; varying vec2 vUv;
    void main() {
      float A = d + 1.0;
      vec2 n = vUv * 2.0 - 1.0;
      float X = (n.x + shift.x) * xe / zoom;
      float Y = (n.y + shift.y) * xe / aspect / zoom;
      float phi = atan(X, A) + asin(clamp(X * d / sqrt(A * A + X * X), -1.0, 1.0));   // inverse panini
      float c = cos(phi);
      vec2 st = vec2(tan(phi), Y * (d + c) / A / c * aspect) / tm * 0.5 + 0.5;
      gl_FragColor = linearToOutputTexel(vec4(texture2D(tex, st).rgb * expo, 1.0));
    }`,
  depthTest: false, depthWrite: false,
});
const postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post);
quad.frustumCulled = false;
postScene.add(quad);

// automatic graphics: while frames are slow, give up one thing at a time (never saved; touching a setting starts again)
const STEPS = [{ scale: 0.85 }, { scale: 0.7, shadows: 1 }, { clouds: 1, grass: 1 }, { scale: 0.6, rays: false }, { clouds: 0, grass: 0 }, { scale: 0.5, shadows: 0 }];
let tier = 0, q = { ...cfg };
function quality() {
  q = { ...cfg };
  for (const step of STEPS.slice(0, tier)) for (const [k, v] of Object.entries(step)) q[k] = typeof v === "boolean" ? q[k] && v : Math.min(q[k], v);
}
let slowT = 0, slowN = 0, settle = 5000;
function watchSpeed(ms) {
  if (!q.auto || document.hidden || ms > 1500) return;   // a stall or a background tab says nothing about speed
  if (settle > 0) { settle -= ms; return; }
  slowT += ms; slowN++;
  if (slowT < 3000) return;
  if (slowT / slowN > 28 && tier < STEPS.length) { tier++; applySettings(); }   // under about 36 frames a second
  slowT = slowN = 0;
}
function resize() {
  const dpr = renderer.getPixelRatio(), asp = innerWidth / innerHeight, d = cfg.panini, u = post.uniforms;
  renderer.setSize(innerWidth, innerHeight, false);
  rt.setSize(Math.max(2, Math.floor(innerWidth * dpr * q.scale)), Math.max(2, Math.floor(innerHeight * dpr * q.scale)));
  // xe: the field of view at the centre of the screen. tm: how wide the flat render must be to cover the edges
  const xe = Math.tan((cfg.fov * Math.PI) / 360), k = xe / (d + 1);
  const tm = Math.tan(Math.atan(k) + Math.asin(Math.min(1, (k * d) / Math.sqrt(1 + k * k))));
  u.aspect.value = asp; u.d.value = d; u.xe.value = xe; u.tm.value = tm;
  camera.aspect = asp;
  camera.fov = Math.min(150, (2 * Math.atan(tm / asp) * 180) / Math.PI);
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);

// ---- settings ------------------------------------------------------------------------
function applySettings() {
  quality();
  settle = 1500; slowT = slowN = 0;   // let the change take before judging it
  sun.castShadow = q.shadows > 0;
  const size = q.shadows === 1 ? 2048 : 4096;
  if (sun.shadow.mapSize.x !== size) {
    sun.shadow.mapSize.set(size, size);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }
  rays.visible = q.rays;
  skyMat.uniforms.steps.value = [0, 6, 12][q.clouds] ?? 12;
  U_CLOUD.cloudSteps.value = [0, 3, 5][q.clouds] ?? 5;   // samples for cloud shadows (0 = no clouds, no cloud shadows)
  grass.visible = q.grass > 0;
  grassRings.forEach((r) => { r.geo.instanceCount = r.n[Math.max(q.grass - 1, 0)] ?? r.n[1]; });
  motes.visible = q.grass > 0;
  moteGeo.setDrawRange(0, [0, 250, 600][q.grass] ?? 600);
  post.uniforms.expo.value = cfg.bright;
  resize();
}
const OPTS = [   // key, label, then min / max / step for a slider, a list for a menu, or nothing for a switch
  ["auto", "lower graphics when slow"],
  ["sens", "look sensitivity", 0.2, 3, 0.05],
  ["fov", "field of view", 70, 110, 1],
  ["panini", "panini strength", 0, 1, 0.05],
  ["bright", "brightness", 0.7, 1.5, 0.05],
  ["scale", "render scale", 0.5, 1, 0.05],
  ["shadows", "shadows", ["off", "low", "high"]],
  ["rays", "light shafts"],
  ["clouds", "clouds", ["off", "low", "high"]],
  ["grass", "grass and wind", ["off", "low", "high"]],
];
OPTS.forEach(([key, label, a, b, step]) => {
  const row = document.createElement("label"), name = document.createElement("span"), out = document.createElement("output");
  const input = document.createElement(Array.isArray(a) ? "select" : "input");
  name.textContent = label;
  if (Array.isArray(a)) { a.forEach((t, i) => input.add(new Option(t, i))); input.value = cfg[key]; }
  else if (a === undefined) { input.type = "checkbox"; input.checked = cfg[key]; }
  else { Object.assign(input, { type: "range", min: a, max: b, step }); input.value = cfg[key]; }
  const read = () => {
    cfg[key] = input.type === "checkbox" ? input.checked : parseFloat(input.value);
    out.textContent = input.type === "range" ? cfg[key] : "";
  };
  input.oninput = input.onchange = () => {
    read();
    try { localStorage.setItem("palace-settings", JSON.stringify(cfg)); } catch (e) {}
    tier = 0;
    applySettings();
  };
  read();
  row.append(name);
  if (input.type === "range") row.append(out);
  row.append(input);
  $("#opts").append(row);
});
applySettings();

// ---- day and night -------------------------------------------------------------------
const ramp = THREE.MathUtils.smoothstep;
const DAY_SKY = new THREE.Color(0xeceaff), DAY_GND = new THREE.Color(0xb9b6d6), NIGHT_SKY = new THREE.Color(0x6878b8), NIGHT_GND = new THREE.Color(0x30385c);
const NOON_SUN = new THREE.Color(0xfff2dc), LOW_SUN = new THREE.Color(0xff9a4a), MOONLIGHT = new THREE.Color(0xaac4ff);
function setTime(sec) {
  const a = Math.PI / 2 + (sec / DAY_LEN) * Math.PI * 2;   // 0 = sunrise, PI/2 = noon, PI = sunset
  const el = Math.sin(a) * Math.sin(NOON_EL);   // height of the sun, -1 to 1
  const isMoon = el < 0, side = isMoon ? -1 : 1;
  // never lower than 0.12, so shadows and beams stay finite; the light has faded out before it gets there
  const y = Math.max(Math.abs(el), 0.12), flat = Math.sqrt(1 - y * y), h = Math.hypot(Math.cos(a), Math.sin(a) * Math.cos(NOON_EL));
  SUNDIR.set((Math.cos(a) * side * flat) / h, y, (Math.sin(a) * Math.cos(NOON_EL) * side * flat) / h);
  const night = 1 - ramp(el, -0.2, 0.3), up = ramp(Math.abs(el), 0, 0.18);   // up: fades the light out at the horizon, so sun and moon swap unseen
  U_DAY.night.value = night;
  U_DAY.dusk.value = Math.exp(-((el / 0.18) ** 2));
  U_DAY.moon.value = isMoon ? 1 : 0;
  U_DAY.bodyUp.value = up;
  sun.intensity = (isMoon ? 0.6 : 2.5) * up;
  if (isMoon) sun.color.copy(MOONLIGHT); else sun.color.copy(LOW_SUN).lerp(NOON_SUN, ramp(el, 0.05, 0.5));
  hemi.intensity = THREE.MathUtils.lerp(1.7, 0.8, night);
  hemi.color.copy(DAY_SKY).lerp(NIGHT_SKY, night);
  hemi.groundColor.copy(DAY_GND).lerp(NIGHT_GND, night);
  glowMats.forEach((m) => { m.emissiveIntensity = GLOW * (1 - 0.92 * night); });
  U_RAYK.value = (isMoon ? 0.3 : 0.5) * up;
  U_RAYCOL.value.copy(isMoon ? MOON_RAY : SUN_RAY);
  scene.background.setRGB(1, 1, 1).lerp(new THREE.Color(0.008, 0.012, 0.04), night);
  document.body.classList.toggle("night", night > 0.5);
  fitShadow();
  sweepBeams();
}

// ---- loop ----------------------------------------------------------------------------
let last = 0, shown = "", focus = 0;
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  if (last) watchSpeed(now - last);
  last = now;
  const reading = card.classList.contains("on");
  const f = (keys.w || keys.ArrowUp ? 1 : 0) - (keys.s || keys.ArrowDown ? 1 : 0) - stick.dy;
  const arrows = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);   // arcade layer, alongside wasd + mouse
  const s = (keys.d ? 1 : 0) - (keys.a ? 1 : 0) + (keys["."] ? 1 : 0) - (keys[","] ? 1 : 0) + (keys.Alt ? arrows : 0) + stick.dx;
  const turn = keys.Alt ? 0 : -arrows;
  const tilt = (keys.PageUp ? 1 : 0) - (keys.PageDown ? 1 : 0);
  if (f || s || turn || tilt) tw = null;
  if (tilt) p.pitch = Math.max(-MAXP, Math.min(MAXP, p.pitch + tilt * 1.6 * dt));
  if (keys.End) p.pitch *= Math.exp(-10 * dt);
  const ground = groundAt(p.x, p.z, p.y);
  const grounded = p.y <= ground + 0.01;
  if (keys[" "] && grounded) p.vy = JUMP;
  if (tw) {
    tw.t = Math.min(1, tw.t + dt / 0.9);
    const e = tw.t * tw.t * (3 - 2 * tw.t);
    p.x = tw.x + (tw.b.sx - tw.x) * e;
    p.z = tw.z + (tw.b.sz - tw.z) * e;
    p.yaw = tw.yaw + tw.dy * e;
    p.pitch = tw.pitch + (tw.tp - tw.pitch) * e;
    p.vx = p.vz = 0;
    if (tw.t === 1) tw = null;
  } else {
    p.yaw += turn * 2.6 * dt;
    let wx = -Math.sin(p.yaw) * f + Math.cos(p.yaw) * s, wz = -Math.cos(p.yaw) * f - Math.sin(p.yaw) * s;
    const wl = Math.hypot(wx, wz) || 1;
    wx /= wl; wz /= wl;
    const gait = stick.id === null ? 1 : Math.min(1, Math.hypot(f, s));   // a half-pushed stick walks slower
    const onGround = grounded && p.vy <= 0;
    if (onGround) {   // ground friction
      const sp = Math.hypot(p.vx, p.vz);
      if (sp) { const k = Math.max(sp - Math.max(sp, 1.5) * FRICTION * dt, 0) / sp; p.vx *= k; p.vz *= k; }
    }
    const add = Math.min(Math.max((onGround ? SPEED * gait : AIRCAP) - (p.vx * wx + p.vz * wz), 0), ACCEL * SPEED * dt);
    p.vx += wx * add; p.vz += wz * add;
  }
  // move in small sub-steps: slide along whatever you touch (losing only the speed that went into it), step up and down, bump your head
  const sub = tw ? 1 : Math.min(8, Math.max(1, Math.ceil((Math.hypot(p.vx, p.vz) * dt) / 0.15)));
  for (let si = 0; si < sub; si++) {
    const h = dt / sub;
    if (!tw) {
      p.x += p.vx * h; p.z += p.vz * h;
      const q = unembed();
      if (q) {
        const l = Math.hypot(q[0], q[1]), nx = q[0] / l, nz = q[1] / l, vn = p.vx * nx + p.vz * nz;
        if (vn < 0) { p.vx -= vn * nx; p.vz -= vn * nz; }
      }
    }
    const g2 = groundAt(p.x, p.z, p.y);   // the floor under the new spot
    if (wasG && p.vy <= 0 && p.y > g2 && p.y - g2 <= STEP) { stepOff += p.y - g2; p.y = g2; }   // down a step or kerb: stay on the floor instead of dropping
    const rise = g2 - p.y;
    if (rise > 0.02 && p.vy <= 0) stepOff -= rise;   // stepped up: let the eye catch up smoothly
    p.vy -= GRAV * h;
    const yPrev = p.y;
    p.y = Math.max(g2, p.y + p.vy * h);
    if (p.vy > 0) { const c = ceilingAt(yPrev); if (p.y + HB > c) { p.y = c - HB; p.vy = 0; } }   // head against a ceiling: stop rising, stay put
    if (p.y === g2) p.vy = 0;
    wasG = p.y <= g2 + 0.01 && p.vy <= 0;
  }
  stepOff *= Math.exp(-10 * dt);
  if (p.y < -6) Object.assign(p, START);   // fell in the sea: back to the landing
  trailT += dt;
  if (trailT > 0.25 && !tw && grounded && free(p.x, p.z)) {   // remember free standing spots, at least 1.5 m apart
    trailT = 0;
    const l = trail[trail.length - 1];
    if (!l || Math.hypot(l.x - p.x, l.z - p.z) > 1.5 || Math.abs(l.y - p.y) > 1) { trail.push({ x: p.x, y: p.y, z: p.z }); if (trail.length > 24) trail.shift(); }
  }

  if (reading && performance.now() > grace && (f || s || turn || tilt || keys[" "])) close();   // move away to put it down
  focus += ((reading ? 1 : 0) - focus) * (1 - Math.exp(-8 * dt));
  zoom = 1 + ZOOMK * focus;   // zoom in and slide the picture so the object sits in the free half
  post.uniforms.zoom.value = zoom;
  post.uniforms.shift.value.set(narrow.matches ? 0 : 0.5 * focus, narrow.matches ? -0.58 * focus : 0);
  document.body.classList.toggle("reading", reading);

  const kk = 1 - Math.exp(-7 * dt);
  if (cur) {   // ease the inspect view toward the open item
    ip.x += (cur.vx - ip.x) * kk; ip.y += (cur.vy - ip.y) * kk; ip.z += (cur.vz - ip.z) * kk;
    ip.yaw += wrap(cur.yaw - ip.yaw) * kk; ip.pitch += (cur.vp - ip.pitch) * kk;
  }
  const fb = focus * focus * (3 - 2 * focus), ey = p.y + EYE + stepOff;   // blend from where you stand to the inspect view
  camera.position.set(p.x + (ip.x - p.x) * fb, ey + (ip.y - ey) * fb, p.z + (ip.z - p.z) * fb);
  camera.rotation.set(p.pitch + (ip.pitch - p.pitch) * fb, p.yaw + wrap(ip.yaw - p.yaw) * fb, 0);
  body.position.set(p.x, p.y + 0.9, p.z);
  setTime(now / 1000);
  sky.position.copy(camera.position);
  skyMat.uniforms.time.value = calm ? 0 : now / 1000;
  oceanMat.uniforms.time.value = calm ? 0 : now / 1000;
  U_CLOUD.cloudTime.value = calm ? 0 : now / 1000;
  land.position.set(p.x, OCEAN_Y, p.z);

  const t = target();
  const msg = reading ? "" : t ? (touch ? t.title : `e · ${t.title}`) : locked() || touch ? "" : "click to focus";
  if (openBtn.hidden === Boolean(t && !reading)) openBtn.hidden = !(t && !reading);
  if (msg !== shown) { shown = msg; $("#hint").textContent = msg; }
  updateCompass();
  if (q.grass > 0) updateTrail(dt, wasG && !tw);
  renderer.setRenderTarget(rt);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderer.render(postScene, postCam);
});
