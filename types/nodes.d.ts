// Shorthands for the node (TSL) code in static/js/gpu/.

/** Any TSL value: a node with the swizzles and operators (.x, .mul, .assign ...). */
type TSLNode = import("three").ShaderNodeObject<import("three").Node>;

/** What a TSL call accepts: a node, or a plain number or boolean. */
type TSLValue = import("three").NodeRepresentation;

/** The signature of a real WGSL function, as `setLayout` takes it. */
interface TSLLayout {
  name: string;
  type: string;
  inputs: { name: string; type: string }[];
}
