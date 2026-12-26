import { definePart, hose, range, toggle, type PartBuilder } from '#engine';
import { edge, sample, type Cut } from '../weapons/_kit.ts';
import { saddle } from './_saddle.ts';

export const grapple = definePart({
  id: 'forearm.grapple',
  kind: 'forearm',
  name: 'REMORA',
  blurb: 'Salvage claw on a winch. Fire to throw it, and it always comes back.',
  tags: ['vulture'],
  stats: { mass: 3, firepower: 10, mobility: 10, strength: 6 },
  params: {
    claw: range('Claw size', 0.6, 1.8, 1),
    fingers: range('Fingers', 3, 5, 3),
    throwing: range('Throw', 0.6, 3.6, 2.2),
    open: range('Open angle', 10, 70, 38, 1),
    winch: toggle('Side winch', true),
  },
  build(b, p) {
    const k = p.claw;
    saddle(b, () => {
      // Launcher tube held by an open frame.
      b.pipe(0.2, 0.15, 0.95, { axis: 'z', at: [0.27, 0, 0.02], mat: 'tertiary', seg: 10 });
      b.cyl(0.235, 0.1, { axis: 'z', at: [0.27, 0, 0.44], mat: 'hazard', seg: 10, bevel: 0.02, panel: 0 });
      b.cyl(0.225, 0.16, { axis: 'z', at: [0.27, 0, -0.44], mat: 'joint', seg: 10, bevel: 0.03, panel: 0 });
      b.prism([[-0.3, 0.12], [-0.2, 0.3], [0.2, 0.26], [0.3, 0.12]], 0.2, { axis: 'x', at: [0.27, 0, 0], mat: 'primary', bevel: 0.04 });
      if (p.winch) {
        b.group({ at: [0.32, -0.3, -0.3] }, () => {
          b.cyl(0.24, 0.12, { axis: 'x', at: [0.12, 0, 0], mat: 'secondary', seg: 12, bevel: 0.03, panel: 0 });
          b.cyl(0.24, 0.05, { axis: 'x', at: [-0.12, 0, 0], mat: 'secondary', seg: 12, panel: 0 });
          b.cyl(0.18, 0.22, { axis: 'x', mat: 'gold', seg: 10, panel: 0 });
          b.joint('winch', { axis: 'x', fireSpin: 700, hidden: true }, () => b.box([0.36, 0.08, 0.34], { mat: 'steel', bevel: 0.02, panel: 0 }));
        });
        hose(b, [0.3, -0.4, -0.45], [0.27, 0.0, -0.52], [0, 0.0, -0.28], 0.04, 'gold');
      }
      // Cable pays out in three nested stages that all start inside the tube.
      const stage = (i: number, last: (b: PartBuilder) => void) => {
        if (i === 3) return last(b);
        const s = p.throwing / 3;
        b.joint(`cable${i}`, { slide: 'z', min: 0, max: 4, rest: 0, recoil: s, hidden: true }, () => {
          b.cyl(0.045, Math.min(0.9, s + 0.1), { axis: 'z', at: [0, 0, -Math.min(0.9, s + 0.1) / 2], mat: i % 2 ? 'joint' : 'steel', seg: 5, panel: 0 });
          stage(i + 1, last);
        });
      };
      b.group({ at: [0.27, 0, 0.5] }, () => stage(0, () => {
        b.cyl(0.14 * k, 0.26 * k, { axis: 'z', at: [0, 0, 0.14 * k], mat: 'joint', seg: 9, bevel: 0.03, panel: 0 });
        b.sphere(0.09 * k, { at: [0, 0, 0.3 * k], mat: 'glow', seg: 8, rows: 5, panel: 0 });
        b.radial(p.fingers, (i) => {
          b.joint(`talon${i}`, { at: [0, 0.12 * k, 0.16 * k], axis: 'x', min: -90, max: 30, rest: 4, deploy: -p.open, hidden: true }, () => {
            const path = sample(6, (t): Cut => [k * (0.95 * t), k * (0.3 * Math.sin(t * 3.0) + 0.02), k * (0.09 * (1 - t) + 0.004), k * (0.07 * (1 - t) + 0.004), k * (0.17 * (1 - t) + 0.01)]);
            edge(b, path, { mat: i % 2 ? 'primary' : 'steel', bias: 0.3, spine: 0.6, flat: 0.4 });
            b.cyl(0.075 * k, 0.24 * k, { axis: 'x', mat: 'gold', seg: 8, bevel: 0.02, panel: 0 });
          });
        }, { axis: 'z' });
      }));
      b.muzzle({ at: [0.27, 0, 0.7], shot: 'pulse', rate: 0.9, size: 0.35, color: 'glow' });
    }, { len: 0.9 });
  },
});
