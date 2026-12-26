import { definePart, range, squircle } from '#engine';

export const antennae = definePart({
  id: 'mind.antennae', kind: 'mind', name: 'ANTENNAE', blurb: 'Tastes the air for orders. The air is full of them.',
  tags: ['insect', 'machine'], stats: { guard: 6, mass: 2, power: -8 },
  params: { length: range('Length', 1, 4, 2.4, 0.1), sweep: range('Sweep', 0, 60, 30), beads: range('Beads', 2, 9, 5) },
  build(b, p) {
    b.loft(squircle(2.6, 12), [[-0.1, 0.8, 0.9], [0.3, 0.66, 0.7], [0.5, 0.3, 0.36]], { mat: 'secondary', crease: 30 });
    b.box([0.5, 0.1, 0.1], { at: [0, 0.22, 0.4], mat: 'glow', bevel: 0.02, panel: 0 });
    b.mirror((side) => b.joint(`feel${side}`, { at: [0.2, 0.36, 0.1], axis: 'x', min: -50, max: 70, rest: p.sweep, sway: [6, 0.4, side === 'L' ? 0 : 0.35], label: `Antenna ${side}` }, () => {
      const at = (t: number) => [t * p.length * 0.44, Math.sin(t * 1.7) * p.length * 0.9, t * t * p.length * 0.3] as const;
      b.tube([0, 0.25, 0.5, 0.75, 1].map(at), 0.045, { mat: 'joint', seg: 5, panel: 0 });
      for (let i = 1; i <= p.beads; i++) b.sphere(0.07 + (i / p.beads) * 0.05, { at: at(i / p.beads), seg: 7, rows: 5, mat: i === p.beads ? 'glow' : 'gold', panel: 0 });
      b.flare({ at: at(1), r: 0.3, blink: 1.2 });
    }));
  },
});
