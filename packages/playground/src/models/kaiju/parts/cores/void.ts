import { definePart, range, toggle } from '#engine';
import { flesh } from '../_shape.ts';

export const voidCore = definePart({
  id: 'core.void', kind: 'core', name: 'ABSENCE',
  blurb: 'A hole with a rim of light. Things fall toward it at a speed that depends on who is asking.',
  tags: ['umbral', 'abyssal', 'nova'],
  stats: { vigor: 28, fury: 20, dread: 26 },
  params: { size: range('Size', 0.7, 1.4, 1), disc: range('Disc', 0.6, 1.6, 1), tilt: range('Tilt', 0, 85, 62, 1), dust: toggle('Falling dust', true) },
  build(b, p) {
    flesh(b, () => {
      b.sphere(1.15, { mat: 'dark', bias: -3, seg: 16, rows: 10 });
      b.halo({ at: [0, 0, 0.3], r: 1.45, w: 0.3, color: 'energy', speed: 0.5 });
      b.joint('precess', { axis: 'z', spin: 10, rest: 22, hidden: true }, () => b.group({ rot: [p.tilt, 0, 0] }, () => b.joint('swirl', { axis: 'z', spin: 130, hidden: true }, () => {
        for (const [a, arc, k] of [[0, 130, 0], [150, 90, 1], [258, 82, 0]] as const) b.torus(2.0 + p.disc * 0.3, 0, { axis: 'z', arc, start: a, band: [0.8 * p.disc, 0.12], seg: 24, mat: k ? 'energy' : 'glow' });
      })));
      if (p.dust) b.motes({ r: 3.4, n: 24, color: 'energy', rise: -0.4, size: 2 });
    }, p.size);
  },
});
