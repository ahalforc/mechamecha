import { antenna, definePart, range, toggle } from '#engine';
import { neck } from '../_rig.ts';
import { ports, rail, slab } from '../_shapes.ts';

export const citadelBridge = definePart({
  id: 'bridge.citadel',
  kind: 'bridge',
  name: 'CONNING TOWER',
  blurb: 'Taken off a cruiser. The old name is still on the bell.',
  tags: ['citadel'],
  stats: { mass: 6, armor: 12, sensors: 26 },
  params: { decks: range('Decks', 1, 4, 2, 1), mast: range('Mast', 0, 1.6, 1), radar: toggle('Radar', true) },
  build(b, p) {
    neck(b, 1, () => {
      b.cyl(0.44, 0.14, { at: [0, 0.05, 0], mat: 'joint', seg: 18, panel: 0 });
      let y = 0.1;
      for (let i = 0; i < p.decks; i++) {
        const s = 1 - i * 0.14;
        slab(b, [0.84 * s, 0.3, 0.8 * s], { at: [0, y + 0.15, 0], mat: i % 2 ? 'white' : 'primary', cut: 0.05, top: 0.94, low: 0.96 });
        ports(b, 0.62 * s, 6, { at: [0, y + 0.17, 0.4 * s] });
        b.mirror(() => ports(b, 0.5 * s, 4, { at: [0.42 * s, y + 0.17, 0], rot: [0, 90, 0] }));
        b.box([0.98 * s, 0.035, 0.94 * s], { at: [0, y + 0.31, 0], mat: 'secondary', bevel: 0.01, panel: 0 });
        const e = 0.47 * s, z = 0.45 * s;
        rail(b, [[-e, y + 0.32, -z], [-e, y + 0.32, z], [e, y + 0.32, z], [e, y + 0.32, -z]], { h: 0.09 });
        y += 0.32;
      }
      // Wings of the bridge, where the officers of the watch stand.
      b.mirror(() => { b.box([0.34, 0.03, 0.26], { at: [0.56, 0.36, 0.2], mat: 'secondary', bevel: 0.01, panel: 0 }); b.cyl(0.06, 0.1, { axis: 'z', at: [0.64, 0.46, 0.3], mat: 'white', seg: 10, panel: 0 }); b.cyl(0.05, 0.02, { axis: 'z', at: [0.64, 0.46, 0.36], mat: 'light', seg: 10, panel: 0 }); });
      if (p.mast > 0.05) {
        const h = 0.8 * p.mast;
        b.cyl(0.04, h, { r2: 0.02, at: [0, y + h / 2, -0.12], mat: 'steel', seg: 6, panel: 0 });
        for (const [k, w] of [[0.45, 0.5], [0.75, 0.32]] as const) b.box([w, 0.025, 0.025], { at: [0, y + h * k, -0.12], mat: 'steel', bevel: 0, panel: 0 });
        b.box([0.05, 0.05, 0.05], { at: [0, y + h, -0.12], mat: 'glow', bevel: 0, panel: 0 });
      }
      if (p.radar) b.joint('radar', { at: [0, y + 0.1, 0.16], axis: 'y', spin: 60, hidden: true }, () => { b.box([0.5, 0.12, 0.04], { at: [0, 0.06, 0], mat: 'white', bevel: 0.01, panel: 0 }); b.cyl(0.03, 0.14, { mat: 'joint', seg: 6, panel: 0 }); });
      antenna(b, 0.6, 0.014, { at: [-0.3, y, -0.24], rot: [-6, 0, 8] });
    });
  },
});
