import { definePart, range, toggle } from '#engine';
import { horn, scute } from '../_shape.ts';
import { armRig, rake } from './_rig.ts';

export const tentacleArm = definePart({
  id: 'arm.tentacle', kind: 'arm', name: 'MOORING LINE',
  blurb: 'Has strangled four lighthouses. Keeps going back to the third.',
  tags: ['abyssal', 'swipe'],
  stats: { mass: 6, hide: 4, fury: 24, speed: 6 },
  params: { length: range('Length', 0.7, 1.6, 1.1), girth: range('Girth', 0.7, 1.4, 1), curl: range('Curl', -20, 26, 10, 1), strands: range('Strands', 1, 3, 2), lit: toggle('Lit suckers', true) },
  build(b, p) {
    const n = 7, g = p.girth;
    const strand = (id: string, len: number, r: number, phase: number) => {
      const l = len / n;
      const link = (i: number) => b.joint(`${id}${i}`, { at: [0, i ? -l : 0, 0], axis: [0.8, 0, 0.6], min: -60, max: 60, rest: p.curl * (0.3 + (i / n) * 1.4), sway: [5 + i * 1.6, 0.17, phase - i * 0.08], hidden: true }, () => {
        const r0 = r * (1 - i / (n + 0.6)), r1 = r * (1 - (i + 1) / (n + 0.6));
        horn(b, [[0, r0 * 0.4, 0, r0 * 0.9], [0, -l * 0.4, 0, r0], [0, -l * 1.05, 0, r1]], { mat: i % 2 ? 'secondary' : 'primary', seg: 9 });
        for (const k of [0.25, 0.7]) b.sphere(r0 * 0.46, { at: [0, -l * k, r0 * 0.8], squash: [1, 1, 0.45], mat: p.lit && i % 2 === 0 ? 'glow' : 'tertiary', bias: -0.3, seg: 8, rows: 5 });
        if (i < n - 1) link(i + 1);
        else horn(b, [[0, -l, 0, r1], [0, -l - 1.0, 0.5, 0.03]], { mat: 'white', seg: 6 });
      });
      link(0);
    };
    armRig(b, {
      up: 3.0, spread: 24, swing: -24, elbow: -20,
      shoulder: () => { b.sphere(1.45 * g, { mat: 'primary' }); scute(b, 2.6, 1.2, 1.6, { at: [0.4, 0.9, 0], rot: 0, mat: 'tertiary' }); },
      upper: () => { horn(b, [[0, 0.3, 0, 1.2 * g], [0.15, -1.5, 0, 1.25 * g], [0, -3.2, 0, 1.0 * g]], { mat: 'secondary', seg: 10, steps: 2 }); for (let i = 0; i < 3; i++) b.sphere(0.5, { at: [0, -0.6 - i * 0.95, 1.05 * g], squash: [1, 1, 0.4], mat: 'tertiary', seg: 8, rows: 5 }); },
      fore: () => {
        b.sphere(1.05 * g, { mat: 'primary' });
        for (let k = 0; k < p.strands; k++) b.group({ rot: [k ? 16 * (k === 1 ? 1 : -1) : 0, k * 120, k ? 9 : 0] }, () => strand(`s${k}`, (8.4 - k * 1.8) * p.length, (0.95 - k * 0.18) * g, k * 0.3));
        rake(b, -3, 5);
      },
    });
  },
});
