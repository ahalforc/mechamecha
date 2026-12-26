import { definePart, range, toggle } from '#engine';
import { horn, flesh } from '../_shape.ts';
import { armRig, rake } from './_rig.ts';

export const sickleArm = definePart({
  id: 'arm.sickle', kind: 'arm', name: 'LAST HARVEST',
  blurb: 'Folded, it looks like prayer.',
  tags: ['umbral', 'carapace', 'swipe'],
  stats: { mass: 4, hide: 4, fury: 38, speed: 6 },
  params: { length: range('Length', 0.8, 1.5, 1.1), blade: range('Blade', 0.7, 1.6, 1.1), barbs: range('Barbs', 0, 7, 5), lit: toggle('Lit edge', true) },
  build(b, p) {
    const l = p.length, k = p.blade;
    armRig(b, {
      up: 4.4 * l, spread: 26, swing: -36, elbow: -92,
      shoulder: () => { b.sphere(0.95, { mat: 'tertiary' }); b.blade([[0, -0.9, 0.9, 0.5], [2.2, -0.5, 0.6, 0.3], [3.4, -0.05, 0.05, 0.04]], { at: [0.7, 0.2, 0], rot: [-12, 90, -34], mat: 'primary' }); },
      upper: () => { horn(b, [[0, 0.2, 0, 0.6], [0.15, -1.6 * l, 0.1, 0.72], [0, -3.4 * l, 0, 0.5], [0, -4.4 * l, 0, 0.72]], { mat: 'white', steps: 2 }); b.tube([[0.4, -0.5, 0.5], [0.55, -2 * l, 0.62], [0.4, -4 * l, 0.5]], 0.13, { mat: 'glow', seg: 5 }); },
      fore: () => {
        b.sphere(0.82, { mat: 'tertiary' });
        // The long bone, then the scythe it carries.
        horn(b, [[0, 0.8, -0.3, 0.3], [0, 0, 0, 0.62], [0, -2.2 * l, 0.1, 0.46], [0, -3.6 * l, 0.1, 0.66]], { mat: 'white', steps: 2 });
        b.joint('scythe', { at: [0, -3.6 * l, 0.1], axis: 'x', min: -70, max: 80, rest: 58, deploy: -14, label: 'Blade fold' }, () => flesh(b, () => {
          b.sphere(0.66, { mat: 'secondary' });
          const pts = (o: number, w: number): [number, number, number, number][] => [[0, 0.7, -0.4 + o, 0.5 * w], [0, -1.6 * k, 0.5 + o, 0.9 * w], [0, -4.4 * k, 0.5 + o, 0.72 * w], [0, -6.8 * k, -0.9 + o, 0.04]];
          horn(b, pts(0, 1), { mat: 'steel', steps: 3, flat: 0.22, seg: 6, crease: 20 });
          if (p.lit) horn(b, pts(0.52, 0.42), { mat: 'energy', steps: 3, flat: 0.3, seg: 6 });
          for (let i = 0; i < p.barbs; i++) { const t = (i + 0.6) / (p.barbs + 0.6); horn(b, [[0, -5.6 * k * t, -0.35 + Math.sin(t * 3) * 0.2, 0.26], [0, -5.6 * k * t - 0.2, -1.3 + Math.sin(t * 3) * 0.2, 0.03]], { mat: 'white', seg: 5 }); }
          rake(b, -0.5, 6.2 * k);
        }));
      },
    });
  },
});
