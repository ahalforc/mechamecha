import { PROFILE, bolts, definePart, hose, range, toggle, vent, type V2 } from '#engine';
import { gunLoop } from './_kit.ts';

export const railgun = definePart({
  id: 'weapon.railgun',
  kind: 'weapon',
  name: 'LONGITUDE',
  blurb: 'Taken off a cruiser and never given back. The rails part when it charges.',
  tags: ['bastion', 'vulture', 'gun'],
  stats: { mass: 13, firepower: 58, power: -30, heat: 18, mobility: -8 },
  params: {
    length: range('Rail length', 1.8, 5.2, 3.6),
    gap: range('Open gap', 0.05, 0.5, 0.24),
    plates: range('Shroud plates', 0, 5, 3),
    capacitors: range('Capacitors', 1, 4, 3),
    bipod: toggle('Bipod', true),
  },
  build(b, p) {
    const L = p.length, y0 = -0.12, z0 = 1.5;
    gunLoop(b, { drop: 0.4, z1: 0.42 });
    // Breech: a tall slab, stepped at the back.
    b.prism([[0.36, -0.58], [0.34, 0.1], [0.56, 0.4], [1.34, 0.42], [1.66, 0.2], [1.66, -0.44], [1.36, -0.62]], 0.5, { axis: 'x', mat: 'primary', bevel: 0.08 });
    b.prism([[0.6, 0.3], [0.7, 0.6], [1.16, 0.6], [1.36, 0.3]], 0.34, { axis: 'x', mat: 'secondary', bevel: 0.05 });
    b.mirror(() => {
      b.prism([[0.5, -0.44], [0.5, 0.02], [0.9, 0.18], [1.5, 0.12], [1.5, -0.3]], 0.1, { axis: 'x', at: [0.27, 0, 0], mat: 'secondary', bevel: 0.03 });
      vent(b, [0.5, 0.24], { at: [0.33, -0.12, 1.12], rot: [0, 90, 0], slats: 3, glow: 'energy' });
      bolts(b, [[-0.6, -0.36], [-0.62, -0.02]], 0.05, { at: [0.32, 0, 0], rot: [0, 90, 0], mat: 'steel' });
    });
    b.decal('stripes', [0.4, 0.2], { at: [0, 0.61, 0.94], rot: [-90, 0, 0], mat: 'hazard' });
    // Capacitor bank hanging under the forearm as a counterweight.
    b.row(p.capacitors, [0, 0, 0.36], () => {
      b.cyl(0.17, 0.52, { at: [0, -0.7, -0.62], rot: [16, 0, 0], mat: 'tertiary', seg: 10, bevel: 0.04, panel: 0 });
      b.cyl(0.185, 0.08, { at: [0, -0.62, -0.6], rot: [16, 0, 0], mat: 'gold', seg: 10, panel: 0 });
    });
    b.prism([[0.4, -0.38], [0.4, -0.62], [-1.0, -0.5], [-1.24, -0.36], [-1.0, -0.32]], 0.3, { axis: 'x', mat: 'frame', bevel: 0.05 });
    hose(b, [0.18, -0.7, -0.5], [0.27, -0.4, 0.62], [0.16, -0.16, 0], 0.045, 'hazard');

    b.joint('recoil', { at: [0, y0, z0], slide: 'z', min: -1, max: 0.1, rest: 0, recoil: -0.7, hidden: true }, () => {
      b.loft(PROFILE.plate, [[-0.1, 0.4, 0.62], [0.3, 0.46, 0.7], [0.5, 0.36, 0.56]], { axis: 'z', mat: 'frame' });
      // Hidden between the rails until they part.
      b.cyl(0.03, L * 0.86, { axis: 'z', at: [0, 0, 0.3 + L * 0.43], mat: 'glow', bias: -1.8, seg: 6, panel: 0 });
      for (const s of [1, -1] as const) b.group({ scale: [1, s, 1] }, () => {
        b.joint(s > 0 ? 'railUp' : 'railDown', { slide: 'y', min: 0, max: 0.6, rest: 0, deploy: p.gap, label: s > 0 ? 'Upper rail' : 'Lower rail' }, () => {
          const tail: V2[] = [[0.2, 0.004], [0.3, 0.2], [L * 0.8, 0.17], [L + 0.2 + (s > 0 ? 0.25 : 0), 0.004]];
          b.prism(tail, 0.26, { axis: 'x', mat: 'steel', bevel: 0.03, panel: 0 });
          b.prism([[0.24, 0.12], [0.34, 0.36], [L * 0.52, 0.3], [L * 0.6, 0.12]], 0.36, { axis: 'x', mat: 'primary', bevel: 0.05 });
          for (let i = 0; i < p.plates; i++) {
            const z = 0.5 + (L * 0.82 * (i + 0.35)) / Math.max(1, p.plates);
            b.prism([[z, 0.1], [z + 0.08, 0.42 - i * 0.03], [z + 0.34, 0.38 - i * 0.03], [z + 0.44, 0.1]], 0.44, { axis: 'x', mat: i % 2 ? 'hazard' : 'secondary', bevel: 0.04, panel: 0 });
          }
        });
      });
      b.mirror(() => b.arc([0.05, 0.12, 0.6], [0.05, -0.12, L * 0.92], { amp: 0.16 }));
      b.muzzle({ at: [0, 0, L + 0.6], shot: 'beam', rate: 0.5, size: 0.85 });
    });
    if (p.bipod) b.mirror((s) => {
      b.joint(`bipod${s}`, { at: [0.2, -0.5, 1.5], axis: [1, 0, 0.25], min: -100, max: 10, rest: -78, deploy: -78, label: `Bipod ${s}` }, () => {
        b.cyl(0.045, 0.9, { at: [0, -0.42, 0], mat: 'joint', seg: 6, panel: 0 });
        b.box([0.16, 0.08, 0.2], { at: [0, -0.88, 0], mat: 'dark', bevel: 0.02, panel: 0 });
      });
    });
  },
});
