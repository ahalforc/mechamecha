import { definePart, range, toggle } from '#engine';
import { FLESH, flesh, horn, lerp, scute } from '../_shape.ts';
import { neck, pair, spine, waist } from './_frame.ts';

export const abyssalBody = definePart({
  id: 'body.abyssal', kind: 'body', name: 'THE UNDERTOW',
  blurb: 'Walks on a skirt of arms, none of which agree where to go. The tide follows it inland.',
  tags: ['abyssal'],
  stats: { mass: 52, hide: 34, vigor: 90, fury: 22, speed: 10, dread: 30 },
  params: {
    height: range('Height', 0.8, 1.4, 1), arms: range('Skirt arms', 6, 10, 8), reach: range('Skirt reach', 0.7, 1.4, 1),
    neck: range('Neck length', 1.5, 6, 3), gills: toggle('Gills', true), lit: toggle('Lit spots', true),
  },
  build(b, p) {
    const h = p.height, R = p.reach;
    flesh(b, () => {
      b.loft(FLESH, [[-7.2, 4.4, 4.4, 0, 0], [-5.4, 7.4, 7.2, 0, 0], [-3.0, 6.0, 5.8, 0, 0], [0, 5.2, 5.0, 0, 0.1], [2.2, 5.4, 5.0, 0, 0.3]], { mat: 'secondary' });
      for (let i = 0; i < 5; i++) b.torus(3.3 - i * 0.16 + (i === 0 ? 0.5 : 0), 0.32, { at: [0, -5.2 + i * 1.3, 0.02 * i], axis: 'y', seg: 18, tube: 6, mat: i % 2 ? 'tertiary' : 'primary' });
      // Arms that carry it, curling outward on the ground.
      b.radial(p.arms, (i) => b.joint(`skirt${i}`, { at: [0, -6.0, 2.4], axis: 'x', min: -30, max: 30, sway: [5, 0.17, i * 0.23], hidden: true }, () => b.joint(`curl${i}`, { at: [0, -0.4, 2.0], axis: 'y', min: -40, max: 40, sway: [11, 0.13, i * 0.31], hidden: true }, () => {
        const l = R * (1 + (i % 3) * 0.16), turn = i % 2 ? 1 : -1;
        horn(b, [[0, 0.9, -2.2, 1.7], [0, 0, 0.4, 1.45], [turn * 0.5, -1.4, 2.8 * l, 1.05], [turn * 0.4, -1.75, 5.0 * l, 0.72], [-turn * 1.0, -1.5, 6.9 * l, 0.42], [-turn * 2.3, -0.5, 7.7 * l, 0.06]], { mat: i % 2 ? 'secondary' : 'primary', steps: 3, seg: 9 });
        for (let k = 0; k < 5; k++) b.sphere(0.34 - k * 0.04, { at: [turn * 0.5, -1.0 + k * 0.03 - 0.1, 0.9 + k * 1.05 * l], squash: [1, 0.5, 1], mat: p.lit && k % 2 === 0 ? 'glow' : 'tertiary', seg: 8, rows: 5, bias: -0.3 });
      })), { start: 180 / p.arms });
      b.socket('tail', { at: [0, -3.6, -2.6], accepts: 'tail', default: null, trails: true, label: 'Tail' });
      spine(b, 3, [[0.4, -2.5, -88]], 'dorsal.sail');

      waist(b, [0, 1.4, 0.1], () => {
        const top = 6.6 * h;
        b.loft(FLESH, [[-1.2, 5.0, 4.6], [top * 0.4, 6.0, 5.2, 0, 0.2], [top * 0.75, 6.8, 4.8, 0, 0.4], [top, 4.6, 3.8, 0, 0.8], [top + 1.1, 2.8, 2.8, 0, 1.1]], { mat: 'secondary' });
        // Pale belly, split down the middle.
        b.mirror(() => {
          for (let i = 0; i < 5; i++) b.prism([[0.1, -0.5], [1.7 - Math.abs(i - 3) * 0.12, -0.2], [1.8 - Math.abs(i - 3) * 0.12, 0.5], [0.1, 0.45]], 0.7, { at: [0, -0.2 + i * top * 0.19, 2.2 + Math.sin(i * 0.8) * 0.45], rot: [-4, 20, 0], mat: 'white', bevel: 0.18, bias: -0.5 });
          if (p.gills) for (let i = 0; i < 4; i++) horn(b, [[2.2, top * 0.92 - i * 0.7, 2.0, 0.12], [3.2, top * 0.86 - i * 0.7, 1.0, 0.3], [3.3, top * 0.8 - i * 0.7, -0.5, 0.1]], { mat: i % 2 ? 'glow' : 'hazard', steps: 3, seg: 6, bias: -0.5 });
          if (p.lit) for (let i = 0; i < 6; i++) b.sphere(0.26 - (i % 2) * 0.08, { at: [lerp(2.5, 3.25, Math.sin(i * 0.6)), i * top * 0.13, 1.2 - i * 0.12], mat: 'glow', seg: 8, rows: 5 });
          b.loft(FLESH, [[0, 3.0, 3.2], [1.4, 2.2, 2.4], [2.2, 1.0, 1.0]], { at: [2.4, top * 0.86, 0.6], rot: [0, 0, -62], mat: 'primary' });
        });
        for (let i = 0; i < 3; i++) scute(b, 3.8 - i * 0.3, 1.3, 0.7, { at: [0, top * 0.95 - i * 1.9, -1.4 - i * 0.35], rot: -58 - i * 12, mat: 'primary' });
        spine(b, 1, [[top + 0.2, -1.0, -50], [top * 0.45, -2.35, -86]], 'dorsal.sail');
        pair(b, 'wing', { at: [2.0, top * 0.82, -1.5], accepts: 'wing', default: null, label: 'Wing' });
        pair(b, 'arm', { at: [3.5, top * 0.84, 0.7], accepts: 'arm', default: 'arm.tentacle', label: 'Arm' });
        b.socket('core', { at: [0, top * 0.62, 2.95], rot: [-6, 0, 0], accepts: 'core', default: 'core.eye', label: 'Core' });
        neck(b, { at: [0, top + 0.5, 1.0], length: p.neck, r: 1.5, tip: 1.15, lean: 26, curl: 6, head: 'head.angler', draw: (i, r, _r, l) => {
          b.mirror(() => horn(b, [[r * 0.8, l * 0.3, -r * 0.4, 0.3], [r * 1.5, l * 0.7, -r * 1.1, 0.2], [r * 1.9, l * 0.6, -r * 2.0, 0.02]], { mat: i % 2 ? 'tertiary' : 'primary', seg: 5 }));
        } });
      });
    });
  },
});
