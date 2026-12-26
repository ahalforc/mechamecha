/** Public surface of the engine. Part files import from "#engine" and nothing deeper. */
export { PartBuilder, DECALS, seeded, type Decal, type Opt, type Placement, type Style, type JointOpt, type SocketOpt } from './model/builder.ts';
export type { Solid, V2, V3 } from './model/mesh.ts';
export { inset, ngon, rect, squircle, symmetric, type Axis, type Station } from './model/solids.ts';
export { SLOTS, type Slot } from './model/slots.ts';
export * from './model/details.ts';
export { choice, definePart, range, toggle } from './assembly/types.ts';
export type { Blueprint, BlueprintNode, JointDef, Livery, ParamSchema, ParamValue, PartDef, Pose, SocketDef, Stats, Swing } from './assembly/types.ts';
export { PartRegistry, resolveParams, restBox } from './assembly/registry.ts';
export * from './assembly/blueprint.ts';
export { renderProblems } from './render/problems.ts';
export { AXIAL_VERT, BILLBOARD_VERT, FX_QUAD, fxKinds, registerFx, type FxFrame, type FxHost, type FxInstance } from './render/fx.ts';
export { DEFAULT_LOOK, PATTERNS, type Look } from './render/pipeline.ts';
export { BACKGROUNDS } from './render/shaders.ts';
export { DEFAULT_COLORS } from './render/palette.ts';
export { EMBLEMS } from './render/textures.ts';
export type { View } from './stage/camera.ts';
export { startLab } from './ui/boot.ts';
export type { Lab, LabConfig } from './ui/lab.ts';
