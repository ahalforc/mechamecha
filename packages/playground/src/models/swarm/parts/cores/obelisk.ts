import { definePart, range, strip } from '#engine';
import { fittings, heart } from './_kit.ts';

export const obelisk = definePart({
  id: 'core.obelisk',
  kind: 'core',
  name: 'OBELISK',
  blurb: 'Four slabs that never touch. The thing between them does the thinking.',
  tags: ['relic', 'machine'],
  stats: { armor: 84, mass: 52, output: 200 },
  params: { height: range('Height', 4, 9, 6.2, 0.1), width: range('Width', 0.8, 1.6, 1.15), open: range('Gap', 0.2, 1.2, 0.5) },
  build(b, p) {
    const h = p.height, w = p.width, g = p.open;
    b.joint('open', { slide: 'z', min: 0, max: 90, rest: 0, label: 'Open', hidden: true }, () => {});
    b.radial(4, (i) => b.joint(`slab${i}`, { slide: 'y', min: -1, max: 1, rest: 0, sway: [0.16, 0.08, i / 4], hidden: true }, () => b.group({ at: [0, 0, w * 0.5 + g] }, () => {
      b.box([w * 1.24, h, w * 0.6], { taper: [0.62, 0.7], shift: [0, -0.1], mat: i % 2 ? 'secondary' : 'primary', bevel: 0.12 });
      b.box([w * 0.8, h * 0.7, 0.12], { at: [0, -h * 0.04, w * 0.27], taper: [0.7, 1], mat: 'tertiary', bevel: 0.04 });
      for (let k = 0; k < 6; k++) strip(b, [w * (0.62 - k * 0.05), 0.07], { at: [0, -h * 0.3 + k * h * 0.1, w * 0.36], mat: k % 3 ? 'gold' : 'glow' });
      b.box([w * 0.5, h * 0.3, 0.1], { at: [0, 0, -w * 0.32], mat: 'glow', bevel: 0, panel: 0 });
    })));
    b.box([w * 0.7, h * 0.72, w * 0.7], { mat: 'dark', bevel: 0.05, taper: [0.7, 0.7], panel: 0 });
    for (const y of [-0.34, 0.34]) b.torus(w * 0.9 + g, 0.08, { axis: 'y', at: [0, h * y, 0], seg: 4, tube: 4, mat: 'gold', panel: 0 });
    heart(b, w * 0.86);
    b.motes({ r: w * 2.2, n: 18, rise: 0.5 });
    fittings(b, { mind: { at: [0, h * 0.5, 0], default: 'mind.crown' }, drive: { at: [0, -h * 0.1, -w - g - 0.2], default: 'drive.ring' }, emitter: { at: [0, -h * 0.5, 0], default: 'emitter.hammer' }, halo: { at: [0, 0, 0], default: 'halo.plates' }, fab: { at: [w + g + 0.1, -0.4, 0], default: 'fab.printer' }, vane: { at: [w * 0.9 + g, h * 0.24, 0], default: 'vane.blade' }, flights: ['drone.mirror', 'drone.lancer', 'drone.lancer'], r: 1.05 });
  },
});
