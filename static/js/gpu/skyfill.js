// @ts-check
// The sky's fill light. Three r170 measures "up" against the direction you look
// in, so surfaces changed colour as you looked up or down, and it ignores a
// material's own normals, which left the lawn too dark.
import { HemisphereLightNode, mix, transformedNormalWorld } from "three";

export class SkyFillNode extends HemisphereLightNode {
  static get type() {
    return "SkyFillNode";
  }

  setup(/** @type {any} */ builder) {
    const up = transformedNormalWorld.dot(this.lightDirectionNode);
    // @types/three 0.170 does not list colorNode
    const sky = /** @type {{ colorNode?: any }} */ (this).colorNode;
    const share = up.mul(0.5).add(0.5);
    builder.context.irradiance.addAssign(mix(this.groundColorNode, sky, share));
  }
}
