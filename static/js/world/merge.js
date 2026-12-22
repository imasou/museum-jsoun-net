// @ts-check
// Many small still solids drawn as one: each mesh costs a draw call (two with
// shadows), so whatever never moves is baked into one mesh per material.
import * as THREE from "three";

/**
 * One mesh holding every given mesh where it stands. With `tint`, each keeps
 * its own material's colour as vertex colours, so they can share `material`.
 * @param {THREE.Mesh[]} meshes standing in the space the result is added to
 * @param {THREE.Material} material
 * @param {boolean} [tint]
 */
export function merge(meshes, material, tint = false) {
  let vertices = 0,
    corners = 0;
  for (const { geometry: g } of meshes) {
    vertices += g.attributes.position.count;
    corners += (g.index ?? g.attributes.position).count;
  }
  const position = new Float32Array(vertices * 3),
    normal = new Float32Array(vertices * 3),
    color = tint ? new Float32Array(vertices * 3) : null,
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
      for (let i = 0; i < n; i++) m.color.toArray(color, (v + i) * 3);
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
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  const out = new THREE.Mesh(geo, material);
  out.castShadow = out.receiveShadow = true;
  return out;
}

/**
 * The meshes sorted by the material they use.
 * @param {THREE.Mesh[]} meshes
 */
export function byMaterial(meshes) {
  /** @type {Map<THREE.Material, THREE.Mesh[]>} */
  const groups = new Map();
  for (const mesh of meshes) {
    const m = /** @type {THREE.Material} */ (mesh.material);
    const group = groups.get(m);
    if (group) group.push(mesh);
    else groups.set(m, [mesh]);
  }
  return groups;
}
