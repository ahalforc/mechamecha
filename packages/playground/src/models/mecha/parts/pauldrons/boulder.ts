import { choice, definePart, hatch, range, squircle, toggle } from '#engine';

export const boulderPauldron = definePart({
  id: 'pauldron.boulder',
  kind: 'pauldron',
  name: 'BOULDER',
  blurb: 'Cast in one piece, thick as a vault door. Shots leave dents, and the dents get painted over.',
  tags: ['goliath', 'bastion'],
  stats: { mass: 12, armor: 34, mobility: -6 },
  params: {
    size: range('Size', 0.7, 1.4, 1),
    round: range('Roundness', 2, 5, 2.9),
    drop: range('Drop', 0.6, 1.5, 1),
    marks: choice('Marks', ['stripes', 'number', 'none'], 'stripes'),
    dial: toggle('Lock dial', true),
    hooks: toggle('Lifting eyes', true),
  },
  build(b, p) {
    const q = squircle(p.round, 22), lo = -0.72 * p.drop;
    b.group({ scale: p.size }, () => {
      b.cyl(0.3, 0.5, { axis: 'x', at: [0.1, 0, 0], mat: 'joint', seg: 14, bevel: 0.04, panel: 0 });
      // The boulder: leans outward and sits a little higher in front.
      b.group({ at: [0.4, 0.2, 0.02], rot: [0, 0, -7] }, () => {
        b.loft(q, [[lo, 1.1, 1.24, 0.03, 0], [lo + 0.14, 1.36, 1.54, 0.03, 0], [lo * 0.3, 1.52, 1.76, 0.02, 0], [0.24, 1.46, 1.68, 0, 0], [0.54, 1.18, 1.38, -0.04, 0], [0.74, 0.76, 0.92, -0.08, 0], [0.82, 0.36, 0.46, -0.1, 0]], { mat: 'primary', crease: 50 });
        // Dark lip below, with the frame showing inside.
        b.loft(q, [[lo - 0.08, 0.96, 1.1, 0.03, 0], [lo + 0.06, 1.2, 1.36, 0.03, 0]], { mat: 'frame', crease: 50, panel: 0 });
        b.torus(0.62, 0.05, { at: [0.03, lo + 0.01, 0], scale: [0.92, 1, 1.05], mat: 'dark', seg: 24, tube: 4, panel: 0 });
        // Belt seam.
        b.loft(q, [[-0.03, 1.56, 1.8, 0.02, 0], [0.01, 1.56, 1.8, 0.02, 0]], { mat: 'secondary', crease: 50, panel: 0 });
        if (p.marks === 'stripes') for (const turn of [0, 180]) b.group({ rot: [0, turn, 0] }, () => {
          for (const x of [-0.04, 0.16]) b.box([0.1, 0.42, 0.16], { at: [x, 0.42, 0.66], rot: [-34, 0, -16], mat: 'hazard', bevel: 0.01, panel: 0 });
        });
        if (p.marks === 'number') b.decal('number', [0.5, 0.5], { at: [0.78, 0.1, 0], rot: [0, 90, 0], mat: 'white' });
        if (p.dial) b.group({ at: [0.12, 0.08, 0.87], rot: [-6, 6, 0] }, () => {
          b.cyl(0.15, 0.08, { axis: 'z', mat: 'white', seg: 18, bevel: 0.025, panel: 0 });
          b.cyl(0.1, 0.11, { axis: 'z', mat: 'joint', seg: 14, panel: 0 });
          b.box([0.03, 0.26, 0.03], { at: [0.05, 0.06, 0.06], rot: [0, 0, -34], mat: 'dark', bevel: 0.005, panel: 0 });
        });
        hatch(b, [0.4, 0.34], { at: [0.79, -0.2, 0.1], rot: [0, 90, 0], mat: 'primary' });
        b.box([0.18, 0.06, 0.04], { at: [0.5, 0.18, 0.83], rot: [0, 18, 0], mat: 'dark', bevel: 0.01, panel: 0 });
        if (p.hooks) for (const z of [-0.3, 0.3]) b.torus(0.09, 0.028, { axis: 'x', at: [-0.06, 0.8, z], mat: 'joint', seg: 12, tube: 5, panel: 0 });
      });
    });
  },
});
