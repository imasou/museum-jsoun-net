// @ts-check
// The wide-angle remapping pass.
import * as THREE from "three";
import { IS_TOUCH } from "../core/config.js";

// ---- view: panini remap -------------------------------------
// The scene is drawn flat and wide into a target (with depth), then remapped in one pass that also
// does the focus zoom and slides the picture to the free half.
export const renderTarget = new THREE.WebGLRenderTarget(1, 1, {
  samples: IS_TOUCH ? 2 : 4,
});
export const post = new THREE.ShaderMaterial({
  uniforms: {
    tex: { value: renderTarget.texture },
    aspect: { value: 1 },
    d: { value: 0.6 },
    xe: { value: 1 },
    tm: { value: 1 },
    zoom: { value: 1 },
    shift: { value: new THREE.Vector2() },
    expo: { value: 1 },
  },
  vertexShader:
    "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
  fragmentShader: `
    uniform sampler2D tex; uniform float aspect, d, xe, tm, zoom, expo; uniform vec2 shift; varying vec2 vUv;
    // what is nearly white keeps its shape: the brightest part bends over slowly
    vec3 soft(vec3 c) { return mix(c, 1.0 - 0.35 * exp((0.65 - c) / 0.35), step(0.65, c)); }
    void main() {
      float A = d + 1.0;
      vec2 n = vUv * 2.0 - 1.0;
      float X = (n.x + shift.x) * xe / zoom;
      float Y = (n.y + shift.y) * xe / aspect / zoom;
      float phi = atan(X, A) + asin(clamp(X * d / sqrt(A * A + X * X), -1.0, 1.0));   // inverse panini
      float c = cos(phi);
      vec2 st = vec2(tan(phi), Y * (d + c) / A / c * aspect) / tm * 0.5 + 0.5;
      gl_FragColor = linearToOutputTexel(vec4(soft(texture2D(tex, st).rgb * expo), 1.0));
    }`,
  depthTest: false,
  depthWrite: false,
});
export const postScene = new THREE.Scene(),
  postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post);
quad.frustumCulled = false;
postScene.add(quad);
