import { definePart, hose, piston, range } from '#engine';
import { fittings, heart } from './_kit.ts';

export const lantern = definePart({
  id: 'core.lantern',
  kind: 'core',
  name: 'LANTERN',
  blurb: 'They took the walls off to save weight, then flew it into a war.',
  tags: ['machine', 'relic'],
  stats: { armor: 36, mass: 22, output: 230 },
  params: { height: range('Height', 3, 6.5, 4.4, 0.1), width: range('Width', 1.2, 2.6, 1.8), bars: range('Bars', 4, 14, 8) },
  build(b, p) {
    const h = p.height / 2, w = p.width;
    b.lathe([[w * 0.3, h + 0.9], [w * 0.7, h + 0.5], [w * 1.02, h + 0.1], [w * 1.02, h - 0.2], [w * 0.7, h - 0.36], [0.02, h - 0.36]], { seg: 20, mat: 'primary', crease: 30 });
    b.lathe([[0.02, -h + 0.36], [w * 0.7, -h + 0.36], [w * 1.02, -h + 0.2], [w * 1.02, -h - 0.1], [w * 0.62, -h - 0.6], [w * 0.2, -h - 1.3]], { seg: 20, mat: 'secondary', crease: 30 });
    for (const y of [h - 0.05, -h + 0.05]) b.torus(w * 1.05, 0.09, { axis: 'y', at: [0, y, 0], seg: 24, tube: 5, mat: 'gold', panel: 0 });
    // The cage, bent outward, and a ring that keeps it from giving way.
    b.radial(p.bars, () => b.tube([[0, -h, w * 0.92], [0, -h * 0.4, w * 1.16], [0, h * 0.4, w * 1.16], [0, h, w * 0.92]], 0.07, { mat: 'steel', seg: 5, panel: 0 }));
    b.torus(w * 1.2, 0.06, { axis: 'y', seg: 28, tube: 4, mat: 'trim', panel: 0 });
    b.joint('coil', { axis: 'y', min: -180, max: 180, spin: 46, label: 'Coil' }, () => { for (const y of [-0.5, 0, 0.5]) b.torus(w * (0.86 - Math.abs(y) * 0.24), 0.07, { axis: 'y', at: [0, y * h, 0], seg: 20, tube: 4, arc: 290, start: y * 200, mat: 'glow', panel: 0 }); });
    heart(b, w * 0.72);
    b.arc([0, h - 0.4, 0], [0, w * 0.5, 0], { amp: 0.2 }); b.arc([0, -h + 0.4, 0], [0, -w * 0.5, 0], { amp: 0.2 });
    b.box([w * 0.7, h * 1.7, 0.6], { at: [0, 0, -w * 1.2], mat: 'frame', bevel: 0.1 });
    b.box([w * 0.42, h * 1.2, 0.5], { at: [0, 0, -w * 1.2 - 0.4], mat: 'tertiary', bevel: 0.1 });
    b.mirror(() => { piston(b, [w * 0.3, h * 0.7, -w * 1.2], [w * 0.66, h + 0.1, -w * 0.5], 0.08); hose(b, [w * 0.3, -h * 0.5, -w * 1.3], [w * 0.7, -h, -w * 0.4], [0.3, -0.1, -0.3], 0.07); b.box([0.5, 0.7, 0.9], { at: [w * 1.16, 0, -0.1], mat: 'primary', bevel: 0.12 }); });
    b.decal('emblem', [0.9, 0.9], { at: [0, h * 0.3, -w * 1.2 - 0.67], rot: [0, 180, 0] });
    fittings(b, { mind: { at: [0, h + 0.8, 0], default: 'mind.crown' }, drive: { at: [0, 0, -w * 1.2 - 0.6], default: 'drive.ring' }, emitter: { at: [0, -h - 1.2, 0], default: 'emitter.nova' }, halo: { at: [0, 0, 0], default: null }, fab: { at: [w * 1.36, 0, -0.1], default: 'fab.printer' }, vane: { at: [w * 0.5, h * 0.6, -w * 1.2], default: 'vane.sail' }, flights: ['drone.arc', 'drone.mirror', 'drone.arc'] });
  },
});
