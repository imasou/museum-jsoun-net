// "three" is one specifier for two builds: index.html maps it to the WebGL build,
// or with ?webgpu to the WebGPU build (core + WebGPURenderer + TSL nodes). The
// code checks against both, so a TSL name used on the WebGL page is not caught
// here; it is only imported from js/gpu/, which loads only with ?webgpu.
export * from "three/src/Three.js";
export * from "three/src/Three.WebGPU.js";
