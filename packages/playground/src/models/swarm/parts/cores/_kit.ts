import type { PartBuilder, SocketOpt, V3 } from '#engine';

type Place = { at: V3; rot?: V3; default?: string | null };
export interface Fittings { mind: Place; drive: Place; emitter: Place; halo?: Place; fab: Place; vane: Place; flights?: readonly [string, string, string]; r?: number }

/**
 * Every core offers the same sockets, so that a swarm can move to another one. `fab` and `vane` are placed on the +X side.
 * The three flights circle the heart on rings that cross each other. `r` pushes them out for a big core.
 */
export function fittings(b: PartBuilder, o: Fittings) {
  const put = (id: string, kind: string, p: Place, label: string, or: string | null, more: Partial<SocketOpt> = {}) =>
    b.socket(id, { at: p.at, ...(p.rot ? { rot: p.rot } : {}), accepts: kind, label, default: p.default === undefined ? or : p.default, ...more });
  put('mind', 'mind', o.mind, 'Mind', 'mind.antennae');
  put('drive', 'drive', o.drive, 'Drive', 'drive.ion');
  put('emitter', 'emitter', o.emitter, 'Formation emitter', 'emitter.spear');
  put('halo', 'halo', o.halo ?? { at: [0, 0, 0] }, 'Halo', 'halo.gyro');
  b.mirror((side) => {
    put(`fab.${side}`, 'fab', o.fab, `Fabricator ${side}`, 'fab.hive');
    put(`vane.${side}`, 'vane', o.vane, `Vane ${side}`, 'vane.blade');
  });
  const s = o.r ?? 1, kinds = o.flights ?? ['drone.stinger', 'drone.lancer', 'drone.stinger'];
  for (const [i, rot] of ([[0, 0, 0], [0, 40, 58], [0, -40, -58]] as const).entries()) b.socket(`flight${i + 1}`, { at: [0, 0, 0], rot, scale: s, accepts: 'drone', label: `Flight ${i + 1}`, default: kinds[i]!, group: 'flights' });
}

/** What everything is after: a small sun behind glass. */
export function heart(b: PartBuilder, r: number, at: V3 = [0, 0, 0]) {
  b.sphere(r * 0.72, { at, seg: 14, rows: 9, mat: 'energy', panel: 0 });
  b.orb({ at, r, color: 'energy', swirl: 1.4 });
  b.flare({ at, r: r * 1.9, color: 'glow', blink: 0.5 });
}
