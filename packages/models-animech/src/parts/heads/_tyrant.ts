import type { PartBuilder } from '#engine';
import { horn } from '../_shape.ts';

/** Barrel of the big gun that some of them keep behind the tongue. */
export function throat(b: PartBuilder, z: number, size: number) {
  b.pipe(0.44, 0.27, 1.2, { axis: 'z', at: [0, -0.36, z - 0.5], seg: 14, mat: 'steel', panel: 0 });
  b.cyl(0.26, 0.2, { axis: 'z', at: [0, -0.36, z - 0.2], seg: 12, mat: 'energy', panel: 0 });
  b.flare({ at: [0, -0.36, z + 0.2], r: 1.1, color: 'energy' });
  b.muzzle({ at: [0, -0.36, z + 0.4], shot: 'beam', rate: 0.32, delay: 0.35, size });
}

/** Short spikes in a row over an eye or a cheek. */
export const studs = (b: PartBuilder, list: readonly (readonly [x: number, y: number, z: number])[], len: number) => { for (const [x, y, z] of list) horn(b, [[x, y, z, 0.17], [x * 1.1, y + len * 0.7, z - len * 0.5, 0.02]], { mat: 'white', seg: 6 }); };
