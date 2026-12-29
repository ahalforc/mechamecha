import { definePart, nozzle, piston, range, toggle } from '#engine';
import { SHELL, slab } from '../_shape.ts';

export const boosterPack = definePart({
  id: 'pack.booster', kind: 'pack', name: 'SLIPSTREAM',
  blurb: 'Two ion boosters on swivel arms. What they do is legal on no road anywhere.',
  tags: ['feline', 'swift', 'hulk'],
  stats: { mass: 11, armor: 6, thrust: 40, mobility: 22, power: -14 },
  params: { size: range('Booster size', 0.75, 1.4, 1), rake: range('Rake', -10, 35, 14, 1), fins: range('Fins', 0.4, 1.7, 1), spine: toggle('Spine plate', true) },
  build(b, p) {
    const s = p.size, f = p.fins;
    b.loft(SHELL, [[-1.3, 1.5, 0.7, 0, 0.25], [0.2, 1.8, 0.95, 0, 0.35], [1.4, 1.2, 0.6, 0, 0.2]], { axis: 'z', mat: 'joint' });
    if (p.spine) b.prism([[-1.3, 0.5], [-0.8, 1.3], [0.9, 1.0], [1.5, 0.3]], 0.5, { axis: 'x', mat: 'primary', bevel: 0.14 });
    b.mirror((side) => {
      b.box([0.9, 0.36, 0.8], { at: [0.95, 0.65, 0], rot: [0, 0, 18], mat: 'frame', bevel: 0.1 });
      b.joint(`booster${side}`, { at: [1.55, 1.0, 0], axis: 'x', min: -40, max: 50, rest: p.rake, deploy: p.rake * 0.3, sway: [1.5, 0.2, side === 'L' ? 0 : 0.3], label: `Booster ${side === 'L' ? 'left' : 'right'}` }, () => b.group({ scale: s }, () => {
        b.loft(SHELL, [[2.0, 0.4, 0.5, 0.1, 0], [1.4, 1.15, 1.25, 0.1, 0], [-0.2, 1.6, 1.8, 0.1, 0], [-1.6, 1.35, 1.5, 0.1, 0], [-2.1, 1.05, 1.15, 0.1, 0]], { axis: 'z', mat: 'primary' });
        b.loft(SHELL, [[1.75, 0.75, 0.85, 0.1, 0], [1.55, 1.2, 1.3, 0.1, 0]], { axis: 'z', mat: 'dark' });
        b.loft(SHELL, [[0.55, 1.62, 1.8, 0.1, 0], [0.1, 1.7, 1.9, 0.1, 0]], { axis: 'z', mat: 'tertiary' });
        slab(b, [[0.6, 0.5], [-0.9, 1.0 + 1.0 * f], [-2.7, 1.5 + 1.2 * f], [-1.7, 0.5]], 0.1, 0.24, { mat: 'primary', inner: 'tertiary' });
        b.group({ rot: [0, 0, -76] }, () => slab(b, [[0.3, 0.6], [-1.2, 0.9 + 0.6 * f], [-2.6, 1.0 + 0.8 * f], [-1.7, 0.6]], 0.1, 0.2, { mat: 'secondary' }));
        nozzle(b, 0.56, 1.1, { at: [0.1, 0, -1.9], flame: 5, petals: 6 });
        b.mirror(() => piston(b, [0.7, -0.5, 1.0], [0.72, -0.6, -1.0], 0.09));
      }));
    });
  },
});
