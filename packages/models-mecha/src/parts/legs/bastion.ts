import { PROFILE, bolts, choice, definePart, hub, piston, range, toggle, vent } from '#engine';

export const bastionLeg = definePart({
  id: 'leg.bastion',
  kind: 'leg',
  name: 'PILLAR',
  blurb: 'Bridge supports that learned to walk. Slowly, and with paperwork.',
  tags: ['bastion'],
  stats: { mass: 14, armor: 30, mobility: 4 },
  params: {
    length: range('Length', 0.8, 1.3, 0.96),
    bulk: range('Bulk', 0.8, 1.4, 1.05),
    foot: range('Foot size', 0.8, 1.6, 1.12),
    shield: choice('Shin plate', ['ram', 'slab', 'reactive'], 'ram'),
    spade: toggle('Recoil spade', true),
  },
  build(b, p) {
    const up = 2.05 * p.length, low = 2.35 * p.length, k = p.bulk, f = p.foot * k;
    b.joint('hipPitch', { axis: 'x', min: -120, max: 60, label: 'Hip swing' }, () => {
      b.joint('hipRoll', { axis: 'z', min: -20, max: 60, rest: 5, label: 'Hip spread' }, () => {
        b.joint('hipTwist', { axis: 'y', min: -45, max: 60, rest: 6, label: 'Hip turnout' }, () => {
          b.sphere(0.34 * k, { mat: 'joint', panel: 0 });
          // Thigh: box girder with a slab bolted to the outside.
          b.loft(PROFILE.plate, [[-0.02, 0.6 * k, 0.72 * k, 0.04, 0], [-0.36, 0.86 * k, 0.98 * k, 0.05, 0.02], [-up + 0.5, 0.78 * k, 0.9 * k, 0.02, 0.02], [-up + 0.2, 0.56 * k, 0.62 * k]], { mat: 'primary' });
          b.prism([[-0.44, -0.12], [0.4, -0.12], [0.56, -0.44], [0.5, -up + 0.62], [0.2, -up + 0.34], [-0.36, -up + 0.4], [-0.54, -0.5]], 0.18, { axis: 'x', at: [0.45 * k, 0, 0], mat: 'secondary', bevel: 0.05 });
          bolts(b, [[-0.34, -0.3], [0.34, -0.3], [-0.34, -up + 0.66], [0.34, -up + 0.66]], 0.05, { at: [0.55 * k, 0, 0], rot: [0, 90, 0] });
          b.prism([[-0.28 * k, -0.24], [0.28 * k, -0.24], [0.34 * k, -0.5], [0.22 * k, -up + 0.52], [-0.22 * k, -up + 0.52], [-0.34 * k, -0.5]], 0.14, { at: [0.03, 0, 0.5 * k], mat: 'primary', bevel: 0.04, bias: 0.4 });
          b.mirror(() => piston(b, [0.2 * k, -0.3, -0.5 * k], [0.18 * k, -up + 0.14, -0.4 * k], 0.075));

          b.joint('knee', { at: [0, -up, 0], axis: 'x', min: -5, max: 145, rest: 14, label: 'Knee' }, () => {
            hub(b, 0.33 * k, 0.86 * k, { cap: 'tertiary' });
            b.box([0.52 * k, 0.5, 0.5 * k], { at: [0, -0.24, 0], mat: 'frame', bevel: 0.04, panel: 0 });
            // Knee block.
            b.prism([[0.16, 0.36], [0.48, 0.28], [0.62, 0.0], [0.56, -0.34], [0.2, -0.42]], 0.66 * k, { axis: 'x', mat: 'primary', bevel: 0.09 });
            b.box([0.5 * k, 0.13, 0.06], { at: [0, -0.02, 0.59], rot: [-4, 0, 0], mat: 'hazard', bevel: 0.01, panel: 0 });
            b.decal('stripes', [0.5 * k, 0.13], { at: [0, -0.02, 0.625], rot: [-4, 0, 0], mat: 'dark' });
            b.socket('knee', { at: [0, 0.05, 0.6], accepts: 'knee', label: 'Knee mount' });

            // Shin: widens all the way down.
            b.loft(PROFILE.plate, [[-0.34, 0.74 * k, 0.8 * k, 0, 0], [-0.66, 0.98 * k, 1.04 * k, 0.02, -0.06], [-low + 0.52, 1.16 * k, 1.28 * k, 0.04, -0.06], [-low + 0.2, 1.06 * k, 1.12 * k, 0.04, -0.04]], { mat: 'primary' });
            b.loft(PROFILE.plate, [[-low + 0.56, 1.24 * k, 1.36 * k, 0.04, -0.06], [-low + 0.36, 1.28 * k, 1.4 * k, 0.04, -0.06], [-low + 0.16, 1.2 * k, 1.28 * k, 0.04, -0.04]], { mat: 'secondary' });
            const z = 0.52 * k;
            if (p.shield === 'ram') {
              b.prism([[z - 0.1, -0.5], [z + 0.12, -0.56], [z + 0.36, -low + 0.76], [z + 0.3, -low + 0.3], [z - 0.06, -low + 0.24]], 0.56 * k, { axis: 'x', mat: 'white', bevel: 0.1 });
              b.prism([[z + 0.02, -0.62], [z + 0.2, -0.76], [z + 0.44, -low + 0.74], [z + 0.34, -low + 0.42], [z + 0.1, -low + 0.6]], 0.16 * k, { axis: 'x', mat: 'tertiary', bevel: 0.04, panel: 0 });
            } else if (p.shield === 'slab') {
              b.prism([[-0.46 * k, -0.5], [0.46 * k, -0.5], [0.62 * k, -0.9], [0.62 * k, -low + 0.3], [-0.62 * k, -low + 0.3], [-0.62 * k, -0.9]], 0.18, { at: [0.02, 0, z + 0.14], mat: 'white', bevel: 0.05 });
              vent(b, [0.5 * k, 0.12], { at: [0.02, -1.0, z + 0.24], slats: 2 });
              b.decal('number', [0.46, 0.46], { at: [0.02, -low + 0.74, z + 0.235], mat: 'dark' });
            } else {
              const rows = 4, h = (low - 0.9) / rows;
              for (let y = 0; y < rows; y++) b.mirror((s) => b.box([0.42 * k, h * 0.84, 0.2], { at: [0.24 * k, -0.66 - (y + 0.5) * h, z + 0.14 + y * 0.02], rot: [-9, 7, 0], mat: (y + (s === 'L' ? 0 : 1)) % 3 ? 'tertiary' : 'white', bevel: 0.03, panel: 0 }));
            }
            // Outer flank: tow hook, vent, stencil.
            b.group({ at: [0.58 * k, -low * 0.56, -0.1], rot: [0, 90, 0] }, () => {
              vent(b, [0.5 * k, 0.46], { slats: 4, depth: 0.08, mat: 'joint' });
              b.box([0.6 * k, 0.08, 0.12], { at: [0, 0.28, 0.01], mat: 'tertiary', bevel: 0.02, panel: 0 });
            });
            b.box([0.62 * k, 0.8, 0.24], { at: [0.02, -low * 0.55, -0.66 * k], mat: 'frame', bevel: 0.05 });
            b.mirror(() => { b.pipe(0.13 * k, 0.09 * k, 0.36, { at: [0.18 * k, -low * 0.55 + 0.4, -0.78 * k], rot: [-26, 0, 0], mat: 'steel', seg: 10, panel: 0 }); });
            b.socket('calf', { at: [0, -0.95, -0.7 * k], accepts: 'calf', label: 'Calf mount' });

            b.joint('ankle', { at: [0, -low, 0.0], axis: 'x', min: -50, max: 50, rest: -14, label: 'Ankle' }, () => {
              b.cyl(0.28 * k, 0.72 * k, { axis: 'x', mat: 'joint', bevel: 0.04, seg: 12, panel: 0 });
              b.mirror(() => piston(b, [0.3 * k, 0.24, 0.42 * k], [0.32 * k, -0.2, 0.62 * f], 0.06));
              // Foot: heel, instep, split toe slabs, dark sole.
              b.loft(PROFILE.plate, [[-0.62 * f, 0.72 * f, 0.34, 0, -0.26], [-0.3 * f, 0.94 * f, 0.48, 0, -0.22], [0.24 * f, 0.9 * f, 0.5, 0, -0.2], [0.62 * f, 0.72 * f, 0.36, 0, -0.27]], { axis: 'z', mat: 'primary' });
              b.mirror(() => b.prism([[0.5 * f, -0.06], [0.84 * f, -0.12], [1.18 * f, -0.3], [1.2 * f, -0.46], [0.5 * f, -0.46]], 0.38 * f, { axis: 'x', at: [0.225 * f, 0, 0], rot: [0, 5, 0], mat: 'secondary', bevel: 0.06 }));
              b.box([0.98 * f, 0.1, 1.5 * f], { at: [0, -0.48, 0.12 * f], mat: 'dark', bevel: 0.03, panel: 0 });
              b.box([0.98 * f, 0.1, 0.12], { at: [0, -0.2, 0.52 * f], rot: [-24, 0, 0], mat: 'tertiary', bevel: 0.02, panel: 0 });
              if (p.spade) b.joint('spade', { at: [0, -0.2, -0.6 * f], axis: 'x', min: -70, max: 20, rest: -46, deploy: 0, label: 'Recoil spade' }, () => {
                b.prism([[0.04, 0.12], [-0.12, 0.12], [-0.42, -0.16], [-0.5, -0.33], [-0.26, -0.25], [0.02, -0.08]], 0.3, { axis: 'x', mat: 'steel', bevel: 0.03, panel: 0 });
                b.cyl(0.08, 0.44, { axis: 'x', mat: 'joint', seg: 8, panel: 0 });
              });
            });
          });
        });
      });
    });
  },
});
