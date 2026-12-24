// @ts-check
// Fire, smoke and sparks in node form (the GLSL is in world/fire.js).
import * as THREE from "three";
import { NOISE } from "../world/grain.js";
import { cloudTime, night } from "./uniforms.js";

const { float, mix, select, sin, cos, smoothstep, vec2, vec3, vec4 } = THREE;
/** @param {TSLNode} uvw */
const noise = (uvw) =>
  THREE.texture3D(NOISE.value, uvw, THREE.int(0)).r.sub(0.5);
const row = (/** @type {"x" | "y"} */ k) =>
  vec3(
    THREE.cameraViewMatrix[0][k],
    THREE.cameraViewMatrix[1][k],
    THREE.cameraViewMatrix[2][k],
  );
const fire = THREE.attribute("fire", "vec4"),
  kind = THREE.attribute("kind", "vec2");
const life = THREE.fract(
  cloudTime
    .mul(select(kind.x.lessThan(1.5), float(0.1), float(0.42)))
    .add(kind.y),
);

/** where a corner goes, by what it belongs to */
function place() {
  const p = THREE.modelWorldMatrix.mul(vec4(THREE.positionGeometry, 1)).xyz;
  const [right, up] = [row("x"), row("y")],
    [w, h] = [fire.z, fire.w];
  const flat = right
    .mul(fire.x)
    .add(up.mul(fire.y.mul(2).sub(1)))
    .mul(w);
  const flame = THREE.normalize(vec3(right.x, 0, right.z))
    .mul(fire.x.mul(w))
    .add(vec3(0, fire.y.mul(h), 0));
  const blown = life.mul(life).mul(h);
  const smoke = vec3(
    blown.mul(-0.34).add(w.mul(0.2).mul(sin(life.mul(9).add(kind.y.mul(40))))),
    life.mul(h),
    blown.mul(-0.11),
  ).add(flat.mul(life.mul(1.5).add(0.4)));
  const a = kind.y.mul(50).add(life.mul(5)),
    sway = h.mul(life).mul(0.16);
  const spark = vec3(
    sin(a).mul(sway),
    life.mul(h),
    cos(a.mul(1.3)).mul(sway),
  ).add(flat.mul(THREE.oneMinus(life)));
  const glow = THREE.normalize(THREE.cameraPosition.sub(p)).mul(0.12).add(flat);
  return p.add(
    select(
      kind.x.lessThan(0.5),
      flame,
      select(
        kind.x.lessThan(1.5),
        smoke,
        select(kind.x.lessThan(2.5), spark, glow),
      ),
    ),
  );
}

/** @param {TSLNode} x @param {TSLNode} y @param {TSLNode} seed @param {TSLNode} wild */
function flameColour(x, y, seed, wild) {
  const drift = cloudTime.mul(0.42);
  const n = noise(
    vec3(x.mul(0.07).add(seed.mul(7)), y.mul(0.13).sub(drift), seed.mul(3)),
  );
  const fine = noise(
    vec3(
      x.mul(0.2).add(seed.mul(5)),
      y.mul(0.26).sub(drift.mul(1.9)),
      seed.mul(9),
    ),
  );
  const side = x.add(n.mul(2).mul(y).mul(wild)).abs(),
    wide = THREE.sqrt(THREE.clamp(y.mul(3.2), 0, 1))
      .mul(THREE.pow(THREE.max(THREE.oneMinus(y), 0), 0.75))
      .mul(0.92);
  const heat = THREE.oneMinus(side.div(THREE.max(wide, 0.01))).add(
    fine.mul(1.5).mul(wild).mul(y.add(0.3)),
  );
  const hot = heat.mul(1.15).sub(y.mul(0.62));
  const warm = mix(
    vec3(0.85, 0.13, 0.02),
    vec3(1, 0.42, 0.06),
    smoothstep(-0.15, 0.25, hot),
  );
  const yellow = mix(warm, vec3(1, 0.74, 0.26), smoothstep(0.2, 0.6, hot)),
    c = mix(yellow, vec3(1, 0.95, 0.72), smoothstep(0.6, 0.95, hot));
  const a = smoothstep(0, 0.3, heat)
    .mul(THREE.oneMinus(smoothstep(0.86, 1, y)))
    .mul(smoothstep(0, 0.1, y))
    .mul(0.95);
  return vec4(c.mul(a).mul(1.25), a.mul(0.8));
}

/** each kind works out only its own colour, or every halo would cost as much
 * as a flame */
const colour = THREE.Fn(() => {
  const at = THREE.varying(fire.xy),
    of = THREE.varying(vec4(kind, life, fire.z));
  const spot = vec2(at.x, at.y.mul(2).sub(1)),
    d = THREE.length(spot),
    seed = of.y,
    left = THREE.oneMinus(of.z),
    out = vec4(0).toVar();
  THREE.If(of.x.greaterThan(2.5), () => {
    const near = THREE.max(THREE.oneMinus(d), 0),
      beat = sin(cloudTime.mul(7).add(seed.mul(40)))
        .mul(sin(cloudTime.mul(3.1).add(seed.mul(17))))
        .mul(0.08)
        .add(0.92);
    const halo = near
      .mul(near)
      .mul(beat)
      .mul(mix(0.12, 0.5, night));
    out.assign(vec4(vec3(1, 0.5, 0.17).mul(halo), 0));
  })
    .ElseIf(of.x.greaterThan(1.5), () => {
      const s = THREE.oneMinus(smoothstep(0.2, 1, d)).mul(left);
      out.assign(vec4(vec3(1, 0.55, 0.16).mul(s.mul(1.6)), s.mul(0.5)));
    })
    .ElseIf(of.x.greaterThan(0.5), () => {
      const n = noise(
        vec3(
          spot.mul(0.11).add(seed.mul(9)),
          seed.mul(5).add(cloudTime.mul(0.02)),
        ),
      );
      const thick = THREE.oneMinus(smoothstep(0.1, 1, d.add(n.mul(1.3))))
        .mul(smoothstep(0, 0.12, of.z))
        .mul(left)
        .mul(left)
        .mul(0.34);
      const grey = mix(vec3(0.74, 0.72, 0.7), vec3(0.1, 0.11, 0.15), night);
      out.assign(vec4(grey.mul(thick), thick));
    })
    .Else(() => {
      const wild = mix(0.3, 1, smoothstep(0.05, 0.25, of.w));
      out.assign(flameColour(at.x, at.y, seed, wild));
    });
  return out;
});

export function fireTwin() {
  const material = new THREE.NodeMaterial();
  material.vertexNode = THREE.cameraProjectionMatrix
    .mul(THREE.cameraViewMatrix)
    .mul(vec4(place(), 1));
  material.fragmentNode = colour();
  Object.assign(material, {
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  return material;
}
