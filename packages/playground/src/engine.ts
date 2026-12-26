/**
 * What "#engine" means in this package: everything a part file can ask for, without the editor. The full index in
 * `engine/index.ts` would bring the editor along, and its stylesheet would fight with the one in `ui/`.
 */
export { PartBuilder, DECALS, seeded, type Decal, type Opt, type Placement, type Style, type JointOpt, type SocketOpt } from './engine/model/builder.ts';
export type { Solid, V2, V3 } from './engine/model/mesh.ts';
export { inset, ngon, rect, squircle, symmetric, type Axis, type Station } from './engine/model/solids.ts';
export { SLOTS, type Slot } from './engine/model/slots.ts';
export * from './engine/model/details.ts';
export { choice, definePart, range, toggle } from './engine/assembly/types.ts';
export type { Blueprint, BlueprintNode, JointDef, Livery, ParamSchema, ParamValue, PartDef, Pose, SocketDef, Stats, Swing } from './engine/assembly/types.ts';
export { PartRegistry, resolveParams, restBox } from './engine/assembly/registry.ts';
export * from './engine/assembly/blueprint.ts';
export { renderProblems } from './engine/render/problems.ts';
export { AXIAL_VERT, BILLBOARD_VERT, FX_QUAD, fxKinds, registerFx, type FxFrame, type FxHost, type FxInstance } from './engine/render/fx.ts';
export { DEFAULT_LOOK, PATTERNS, type Look } from './engine/render/pipeline.ts';
export { BACKGROUNDS } from './engine/render/shaders.ts';
export { DEFAULT_COLORS } from './engine/render/palette.ts';
export { EMBLEMS } from './engine/render/textures.ts';
