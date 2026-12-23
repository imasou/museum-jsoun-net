// @ts-check
// The wide-angle pass in node form (the GLSL is in view/panini.js): the scene is
// drawn flat and wide, then remapped in one pass that also does the focus zoom
// and slides the picture over to the free half.
import {
  Fn,
  PostProcessing,
  UnsignedByteType,
  asin,
  atan2,
  clamp,
  cos,
  pass,
  sqrt,
  tan,
  uniform,
  uv,
  vec2,
  vec4,
} from "three";
import { IS_TOUCH } from "../core/config.js";
import { camera, gpuRenderer, scene } from "../core/renderer.js";
import { post, renderTarget } from "../view/panini.js";

// only loaded with ?webgpu, where the renderer is the WebGPURenderer
const renderer = /** @type {import("three").WebGPURenderer} */ (gpuRenderer);

const aspect = uniform(1);
const d = uniform(0.6);
const xe = uniform(1);
const tm = uniform(1);
const zoom = uniform(1);
const shift = uniform(post.uniforms.shift.value);
const expo = uniform(1);

const scenePass = pass(scene, camera, {
  samples: IS_TOUCH ? 2 : 4,
  type: UnsignedByteType, // as in WebGL; the default, half floats, is twice the memory to fill
});
const colour =
  /** @type {import("three").ShaderNodeObject<import("three").TextureNode>} */ (
    /** @type {unknown} */ (scenePass.getTextureNode())
  );
// draw at the size the quality settings chose (render scale, zoom), as the WebGL
// path does, not at the canvas size the pass would pick by itself
scenePass.setSize = function () {
  this.renderTarget.setSize(renderTarget.width, renderTarget.height);
};

const remap = Fn(() => {
  const a = d.add(1);
  const n = uv().mul(2).sub(1);
  const x = n.x.add(shift.x).mul(xe).div(zoom);
  const y = n.y.add(shift.y).mul(xe).div(aspect).div(zoom);
  const side = x.mul(d).div(sqrt(a.mul(a).add(x.mul(x))));
  const phi = atan2(x, a).add(asin(clamp(side, -1, 1)));
  const c = cos(phi);
  const down = y.mul(d.add(c)).div(a).div(c).mul(aspect);
  const st = vec2(tan(phi), down).div(tm).mul(0.5).add(0.5);
  return vec4(colour.uv(st).rgb.mul(expo), 1);
});

const postProcessing = new PostProcessing(renderer);
postProcessing.outputNode = remap();

export function drawWide() {
  const u = post.uniforms;
  aspect.value = u.aspect.value;
  d.value = u.d.value;
  xe.value = u.xe.value;
  tm.value = u.tm.value;
  zoom.value = u.zoom.value;
  expo.value = u.expo.value;
  postProcessing.render();
}
