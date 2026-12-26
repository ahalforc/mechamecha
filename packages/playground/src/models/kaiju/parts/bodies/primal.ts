import { definePart, range, toggle } from '#engine';
import { FLESH, PLATE, fissure, flesh, horn, scute } from '../_shape.ts';
import { neck, pair, spine, waist } from './_frame.ts';

export const primalBody = definePart({
  id: 'body.primal', kind: 'body', name: 'BROTHER STONE',
  blurb: 'All shoulder. It learned to stand by leaning on a mountain, and the mountain moved.',
  tags: ['primal'],
  stats: { mass: 66, hide: 50, vigor: 84, fury: 34, dread: 12 },
  params: {
    shoulders: range('Shoulders', 0.85, 1.35, 1.05), gut: range('Gut', 0.8, 1.35, 1), hunch: range('Hunch', 0, 40, 22, 1),
    mane: range('Mane', 0, 1.8, 1), slabs: toggle('Chest slabs', true), lit: toggle('Lit fissures', true),
  },
  build(b, p) {
    const s = p.shoulders, g = p.gut;
    flesh(b, () => {
      b.loft(FLESH, [[-2.4, 3.6, 3.4, 0, -0.2], [-1.0, 5.2, 4.8, 0, 0], [0.9, 5.8 * g, 5.4 * g, 0, 0.2], [2.4, 5.8, 5.0, 0, 0.3]], { mat: 'secondary' });
      b.mirror(() => b.prism([[0.2, 0.6], [2.4, 0.9], [2.7, -0.6], [1.2, -2.0], [0.2, -1.6]], 0.8, { at: [0, -0.5, 2.0], rot: [12, 18, 0], mat: 'primary', bevel: 0.2 }));
      pair(b, 'leg', { at: [2.1, -0.9, -0.2], accepts: 'leg', default: { part: 'leg.pillar', params: { length: 0.8 } }, optional: false, label: 'Leg' });
      b.socket('tail', { at: [0, -0.8, -2.0], accepts: 'tail', default: null, trails: true, label: 'Tail' });
      spine(b, 3, [[0.9, -2.5, -80]], null);

      waist(b, [0, 1.3, 0.1], () => b.group({ rot: [p.hunch, 0, 0] }, () => {
        b.loft(FLESH, [[-1.0, 5.2, 4.6], [1.0, 6.4, 5.8 * g, 0, 0.3], [3.8, 9.4 * s, 6.4, 0, 0.3], [6.2, 10.2 * s, 5.8, 0, 0.2], [7.8, 6.4 * s, 4.2, 0, 0.3], [8.6, 3.4, 2.8, 0, 0.5]], { mat: 'secondary' });
        if (p.slabs) b.mirror(() => {
          b.prism([[0.2, -1.6], [2.6, -1.9], [4.0 * s, -0.2], [3.7 * s, 1.5], [0.25, 1.3]], 1.4, { at: [0, 5.0, 2.7], rot: [-6, 15, 0], mat: 'primary', bevel: 0.34 });
          for (let i = 0; i < 3; i++) b.box([1.9 - i * 0.2, 0.95, 0.8], { at: [1.1 - i * 0.08, 2.5 - i * 1.12, 2.95 * g - i * 0.2], rot: [4 + i * 6, 14, 0], mat: 'tertiary', bevel: 0.24 });
        });
        if (p.lit) b.mirror(() => fissure(b, [[0.2, 6.3, 3.1], [1.5, 6.6, 2.9], [2.6, 6.3, 2.9], [3.9 * s, 6.9, 1.9]], 0.13));
        // A hump of muscle under overlapping slate.
        b.loft(PLATE, [[2.0, 4.4, 1.6, 0, -2.5], [4.4, 6.6 * s, 2.6, 0, -2.4], [7.0, 6.0 * s, 2.6, 0, -1.7], [8.4, 3.6, 1.6, 0, -0.9]], { mat: 'primary' });
        for (let i = 0; i < 4; i++) scute(b, (6.4 - i * 0.7) * s, 1.5, 0.9, { at: [0, 7.6 - i * 1.7, -2.6 - Math.sin((i + 0.6) * 0.9) * 0.9], rot: -30 - i * 14, mat: i % 2 ? 'tertiary' : 'primary' });
        if (p.mane > 0.05) for (let i = 0; i < 11; i++) {
          const a = (i / 10 - 0.5) * 2.5, x = Math.sin(a) * 2.5, z = -Math.cos(a) * 1.7 + 0.6, l = p.mane * (1.9 + (i % 3) * 0.6);
          horn(b, [[x, 7.7, z, 0.5], [x * 1.4, 8.3 + l * 0.4, z * 1.5 - 0.3, 0.42], [x * 1.65, 8.2 + l * 0.7, z * 1.6 - l * 0.7, 0.04]], { mat: i % 2 ? 'white' : 'trim', seg: 6, steps: 2 });
        }
        spine(b, 1, [[7.6, -2.5, -46], [4.3, -4.1, -78]], null);
        pair(b, 'wing', { at: [2.6 * s, 6.6, -2.6], accepts: 'wing', default: null, label: 'Wing' });
        pair(b, 'arm', { at: [5.0 * s, 6.0, 0.6], rot: [-p.hunch, 0, 0], accepts: 'arm', default: 'arm.fist', optional: false, label: 'Arm' });
        b.socket('core', { at: [0, 4.0, 3.45], rot: [-4, 0, 0], accepts: 'core', default: 'core.geode', label: 'Core' });
        neck(b, { at: [0, 7.6, 0.9], length: 1.6, r: 1.9, tip: 1.5, lean: 38, tilt: p.hunch, head: 'head.ape', draw: () => {} });
      }));
    });
  },
});
