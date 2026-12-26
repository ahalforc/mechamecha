import { definePart, range, toggle } from '#engine';
import { PLATE, eye, flesh, horn } from '../_shape.ts';
import { jaw, maw, skull } from './_skull.ts';

export const beetleHead = definePart({
  id: 'head.beetle', kind: 'head', name: 'BATTERING VERGER',
  blurb: 'Opens doors, city walls and, on one occasion, a dam.',
  tags: ['carapace', 'charge'],
  stats: { mass: 9, hide: 30, fury: 24, senses: 6 },
  params: { size: range('Size', 0.8, 1.3, 1), prong: range('Prong', 0.4, 1.8, 1), mandibles: range('Mandibles', 0.6, 1.6, 1), eyes: range('Eyes a side', 1, 4, 3), fork: toggle('Forked prong', true) },
  build(b, p) {
    skull(b, p.size, () => {
      b.loft(PLATE, [[-1.6, 2.6, 1.8], [-0.4, 3.8, 2.4, 0, 0.1], [1.1, 3.3, 1.9, 0, 0], [2.1, 2.2, 1.2, 0, -0.1]], { axis: 'z', mat: 'secondary' });
      // Faceplate with a hard edge, wider than the skull.
      b.prism([[-2.3, 0.2], [-1.6, 1.5], [0, 2.0], [1.6, 1.5], [2.3, 0.2], [1.4, -0.5], [0, -0.1], [-1.4, -0.5]], 0.8, { at: [0, 0.7, 1.1], rot: [-32, 0, 0], mat: 'primary', bevel: 0.26 });
      b.prism([[-1.0, 0.2], [0, 1.3], [1.0, 0.2], [0, -0.5]], 0.6, { at: [0, 0.9, 1.75], rot: [-32, 0, 0], mat: 'tertiary', bevel: 0.2 });
      const l = p.prong;
      horn(b, [[0, 1.6, 0.9, 0.95], [0, 2.9 * Math.sqrt(l), 2.4, 0.72], [0, 3.6 * l, 4.2 * l, 0.5], [0, 4.9 * l, 5.6 * l, p.fork ? 0.4 : 0.05]], { mat: 'white', steps: 3 });
      if (p.fork) b.mirror(() => horn(b, [[0.05, 4.6 * l, 5.3 * l, 0.36], [0.9, 5.4 * l, 6.0 * l, 0.26], [1.3, 6.5 * l, 6.0 * l, 0.03]], { mat: 'white', seg: 6, steps: 2 }));
      b.mirror((side) => {
        for (let i = 0; i < p.eyes; i++) eye(b, 0.3 - i * 0.045, [1.5 + i * 0.12, 0.05 + i * 0.34, 1.4 - i * 0.55], { turn: 44 + i * 16, brow: 'primary', glint: 0.7 });
        const m = p.mandibles;
        b.joint(`mandible${side}`, { at: [1.1, -0.7, 1.4], axis: 'y', min: -20, max: 40, rest: 4, deploy: 26, sway: [3, 0.4, 0], hidden: true }, () => flesh(b, () => {
          horn(b, [[0, 0, -0.4, 0.55], [0.75 * m, -0.1, 1.0 * m, 0.5], [0.7 * m, -0.25, 2.2 * m, 0.34], [-0.45 * m, -0.4, 3.1 * m, 0.04]], { mat: 'tertiary', steps: 3, flat: 0.7 });
          for (const z of [1.1, 1.8]) horn(b, [[0.5 * m, -0.2, z * m, 0.22], [-0.05, -0.25, (z + 0.35) * m, 0.03]], { mat: 'white', seg: 5 });
        }));
        b.socket(`horn.${side}`, { at: [1.7, 1.0, -0.4], accepts: 'horn', default: 'horn.feeler', label: 'Horn' });
      });
      b.sphere(0.6, { at: [0, -0.55, 1.5], mat: 'dark' });
      maw(b, [0, -0.6, 2.2], { shot: 'pulse', size: 2.6, rate: 0.6, color: 'glow' });
      jaw(b, [0, -0.7, 0.2], () => flesh(b, () => {
        b.loft(PLATE, [[-0.4, 2.2, 0.9], [1.2, 1.9, 0.8, 0, -0.1], [2.1, 1.0, 0.5, 0, 0]], { axis: 'z', mat: 'tertiary' });
        for (const x of [-0.45, 0.45]) horn(b, [[x, 0.1, 1.7, 0.24], [x * 0.7, -0.4, 2.4, 0.16], [x * 0.3, -1.0, 2.4, 0.03]], { mat: 'white', seg: 6 });
      }), 22);
    });
  },
});
