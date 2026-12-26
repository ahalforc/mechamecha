import type { PartBuilder } from '#engine';

/** The arm that an emitter hangs from, and the light at its tip that calls the swarm. */
export function mount(b: PartBuilder, h = 0.6) {
  b.cyl(0.34, 0.3, { r2: 0.42, seg: 12, at: [0, 0, 0], mat: 'joint', panel: 0 });
  b.cyl(0.2, h, { seg: 10, at: [0, -h / 2, 0], mat: 'steel', panel: 0 });
}
