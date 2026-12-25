import { PROFILE, definePart, hub, piston, range, strip, toggle } from '#engine';

export const bladeTail = definePart({
  id: 'tail.blade',
  kind: 'tail',
  name: 'COUNTERWEIGHT',
  blurb: 'Balance blade. Splits along the spine when the mood turns.',
  tags: ['oni', 'seraph', 'blade'],
  stats: { mass: 4, firepower: 14, mobility: 10 },
  params: {
    length: range('Length', 1.6, 5, 3.4),
    width: range('Width', 0.6, 1.7, 1),
    droop: range('Droop', -60, 60, 28, 1),
    planes: toggle('Tail planes', true),
    lit: toggle('Charged spine', true),
  },
  build(b, p) {
    const L = p.length, w = 0.34 * p.width;
    b.box([0.56, 0.44, 0.34], { at: [0, 0, -0.04], mat: 'frame', bevel: 0.08 });
    b.joint('tailYaw', { at: [0, -0.02, -0.18], axis: 'y', min: -70, max: 70, sway: [5, 0.16, 0], label: 'Tail swing' }, () => {
      b.joint('tailPitch', { axis: 'x', min: -70, max: 80, rest: -p.droop, deploy: 26, sway: [1.6, 0.21, 0.3], label: 'Tail lift' }, () => {
        hub(b, 0.24, 0.6, { cap: 'gold' });
        b.loft(PROFILE.plate, [[0.02, 0.4, 0.4], [-0.3, 0.6, 0.52], [-0.86, 0.5, 0.46], [-1.06, 0.3, 0.3]], { axis: 'z', mat: 'primary' });
        b.prism([[-0.16, 0.2], [-0.42, 0.44], [-1.2, 0.72], [-1.06, 0.4], [-0.96, 0.16]], 0.14, { axis: 'x', mat: 'secondary', bevel: 0.04 });
        piston(b, [0, -0.26, 0.04], [0, -0.2, -0.8], 0.06);
        if (p.planes) b.mirror((s) => b.joint(`plane${s}`, { at: [0.24, 0.04, -0.5], axis: 'z', min: -50, max: 60, rest: -14, deploy: 16, sway: [2, 0.3, 0.1], hidden: true }, () => {
          b.prism([[0, 0.2], [0.34, 0.06], [1.12, -0.66], [1.02, -0.82], [0.4, -0.52], [0, -0.42]], 0.09, { axis: 'y', mat: 'tertiary', bevel: 0.03 });
          b.prism([[0.14, 0.06], [0.36, -0.02], [0.84, -0.48], [0.4, -0.36], [0.14, -0.28]], 0.13, { axis: 'y', mat: 'white', bevel: 0.02, panel: 0 });
        }));
        // Two half blades that hinge apart around a glowing core.
        for (const s of [1, -1]) b.joint(s > 0 ? 'edgeTop' : 'edgeLow', { at: [0, 0.05 * s, -0.96], axis: 'x', min: -40, max: 40, rest: 0, deploy: 9 * s, label: s > 0 ? 'Upper edge' : 'Lower edge' }, () => {
          b.group({ rot: [-90, 0, 0] }, () => b.group({ rot: [0, 90, 0], scale: [-s, 1, 1] }, () => {
            // Edge faces away from the spine; the lower half is shorter.
            const e = s > 0 ? L : L * 0.82;
            b.blade([[0, 0.02, w * 0.9, 0.13], [0.3, 0.0, w * 1.5, 0.15], [e * 0.36, 0.0, w * 1.12, 0.12], [e * 0.76, 0.0, w * 0.94, 0.09], [e, 0.0, 0.012, 0.01]], { mat: 'steel', panel: 0, ridge: 0.2, flat: 0.24, bias: 0.3 });
            b.prism([[0.0, -0.06], [w * 1.36, 0.06], [w * 1.5, 0.36], [w * 0.7, 0.7], [0.02, 0.86]], 0.2, { mat: 'secondary', bevel: 0.04, panel: 0 });
          }));
        });
        if (p.lit) {
          strip(b, [0.07, L * 0.62], { at: [0, 0, -1.1 - L * 0.34], rot: [90, 0, 0] });
          b.beam({ at: [0, 0, -1.2], rot: [0, 180, 0], r: 0.05, len: L * 0.7, color: 'glow', deployed: true });
        }
      });
    });
  },
});
