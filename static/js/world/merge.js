// @ts-check
// Many small still solids drawn as one: each mesh costs a draw call (two with
// shadows), so whatever never moves is baked into one mesh per material.
import * as THREE from "three";

/**
 * One mesh holding every given mesh where it stands. With `light`, each keeps
 * its own material's colour as vertex colours, so they can share `material`,
 * and gets the lamplight that falls on it.
 * @param {THREE.Mesh[]} meshes standing in the space the result is added to
 * @param {THREE.Material} material
 * @param {import("./lamps.js").LampLight | null} [light]
 */
export function merge(meshes, material, light = null) {
  let vertices = 0,
    corners = 0;
  for (const { geometry: g } of meshes) {
    vertices += g.attributes.position.count;
    corners += (g.index ?? g.attributes.position).count;
  }
  const position = new Float32Array(vertices * 3),
    normal = new Float32Array(vertices * 3),
    color = light ? new Float32Array(vertices * 3) : null,
    lamp = new Float32Array(light ? vertices : 0),
    index = new Uint32Array(corners);
  let v = 0,
    c = 0;
  for (const mesh of meshes) {
    const g = mesh.geometry;
    mesh.updateWorldMatrix(true, false);
    g.applyMatrix4(mesh.matrixWorld); // each solid has a geometry of its own
    const n = g.attributes.position.count;
    position.set(g.attributes.position.array, v * 3);
    normal.set(g.attributes.normal.array, v * 3);
    if (color) {
      const m = /** @type {THREE.MeshStandardMaterial} */ (mesh.material);
      if (g.attributes.color) color.set(g.attributes.color.array, v * 3);
      else for (let i = 0; i < n; i++) m.color.toArray(color, (v + i) * 3);
    }
    for (let i = v; light && i < v + n; i++) {
      const k = i * 3;
      lamp[i] = light(
        position[k],
        position[k + 1],
        position[k + 2],
        normal[k],
        normal[k + 1],
        normal[k + 2],
      );
    }
    const count = g.index?.count ?? n;
    for (let i = 0; i < count; i++)
      index[c + i] = v + (g.index ? g.index.getX(i) : i);
    v += n;
    c += count;
    g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(position, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  if (color) geo.setAttribute("color", new THREE.BufferAttribute(color, 3));
  if (light) geo.setAttribute("lamp", new THREE.BufferAttribute(lamp, 1));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  const out = new THREE.Mesh(geo, material);
  out.castShadow = out.receiveShadow = true;
  return out;
}
