import { PROFILE, definePart, lens, range, strip, toggle } from '#engine';
import { grip } from './_kit.ts';

export const beamRifle = definePart({
  id: 'weapon.beam-rifle',
  kind: 'weapon',
  name: 'CANTICLE',
  blurb: 'Coil-focused long rifle. The barrel telescopes out before it sings.',
  tags: ['seraph', 'beam', 'gun'],
  stats: { mass: 6, firepower: 42, power: -26, heat: 14 },
  params: {
    length: range('Barrel length', 1, 4, 2.3),
    coils: range('Coils', 2, 9, 6),
    fin: range('Top fin', 0, 1.8, 1),
    cell: toggle('Exposed power cell', true),
    fork: range('Muzzle fork', 0.3, 1.8, 1),
  },
  build(b, p) {
    const L = p.length, z1 = 1.7;
    // Fist sits inside the open rear frame.
    grip(b, -0.3, 0.4, { band: 'joint', n: 4 });
    b.prism([[0.36, 0.1], [0.5, -0.3], [0.1, -0.44], [-0.5, -0.36], [-1.3, -0.62], [-1.36, -0.42], [-0.54, -0.18], [-0.3, 0.08], [-0.2, -0.06], [-0.3, -0.28], [0.3, -0.28], [0.26, 0.02]], 0.15, { axis: 'x', mat: 'white', bevel: 0.03, panel: 0 });
    // Body: long wedge, dark belly, ceramic spine.
    b.loft(PROFILE.plate, [[0.36, 0.24, 0.42, 0, -0.08], [0.7, 0.36, 0.62, 0, -0.08], [1.2, 0.32, 0.5, 0, -0.02], [z1 + 0.6, 0.2, 0.26, 0, 0.02]], { axis: 'z', mat: 'secondary', circuit: 1 });
    b.prism([[0.42, 0.16], [0.02, 0.46], [0.36, 0.52], [1.2, 0.36], [z1 + 0.8, 0.2], [z1 + 0.7, 0.1], [1.1, 0.18]], 0.3, { axis: 'x', mat: 'primary', bevel: 0.05, circuit: 0.6 });
    if (p.fin > 0.05) b.blade([[0, -0.3, 0.42, 0.1], [0.18 * p.fin, -0.42, 0.24, 0.08], [0.62 * p.fin, -0.86, -0.62, 0.02]], { at: [0, 0.4, 0.74], rot: [0, -90, 0], mat: 'white', panel: 0 });
    b.mirror(() => {
      strip(b, [0.7, 0.05], { at: [0.175, -0.04, 1.0], rot: [0, 90, 0] });
      b.prism([[1.3, -0.2], [1.5, 0.02], [z1 + 0.7, 0.06], [z1 + 0.5, -0.1]], 0.05, { axis: 'x', at: [0.16, 0, 0], rot: [0, -4, 0], mat: 'white', bevel: 0.015, panel: 0 });
    });
    if (p.cell) {
      b.group({ at: [0, -0.52, 0.92], rot: [-6, 0, 0] }, () => {
        b.cyl(0.15, 0.6, { axis: 'z', mat: 'energy', seg: 10, panel: 0 });
        for (const z of [-0.34, 0, 0.34]) b.cyl(0.2, 0.1, { axis: 'z', at: [0, 0, z], mat: 'gold', seg: 10, bevel: 0.03, panel: 0 });
      });
    }

    b.joint('telescope', { slide: 'z', min: -1.4, max: 0.4, rest: -Math.min(1.2, L * 0.45), deploy: 0, label: 'Barrel' }, () => {
      b.joint('recoil', { slide: 'z', min: -0.6, max: 0.1, rest: 0, recoil: -0.4, hidden: true }, () => {
        const tip = z1 + 0.6 + L;
        b.cyl(0.07, L + 1.0, { axis: 'z', at: [0, 0.02, z1 + 0.1 + L / 2], mat: 'steel', seg: 8, panel: 0 });
        b.cyl(0.11, L * 0.6, { axis: 'z', at: [0, 0.02, z1 + 0.62 + L * 0.42], mat: 'glow', bias: -1, seg: 8, panel: 0 });
        for (let i = 0; i < p.coils; i++) {
          const t = p.coils > 1 ? i / (p.coils - 1) : 0.5;
          b.cyl(0.21 - t * 0.05, Math.min(0.13, L * 0.4 / p.coils), { axis: 'z', at: [0, 0.02, z1 + 0.62 + L * (0.12 + 0.6 * t)], mat: i % 2 ? 'gold' : 'steel', seg: 10, bevel: 0.03, panel: 0 });
        }
        lens(b, 0.14, { at: [0, 0.02, tip], color: 'energy' });
        // Fork that shapes the beam.
        for (const s of [1, -1] as const) b.group({ scale: [1, s, 1] }, () => {
          b.joint(s > 0 ? 'forkUp' : 'forkDown', { at: [0, 0.1, tip - 0.35], axis: 'x', min: -30, max: 10, rest: 3, deploy: -8, hidden: true }, () => {
            const f = p.fork;
            b.prism([[-0.3, -0.02], [-0.1, 0.14 + f * 0.05], [0.4, 0.16 + f * 0.05], [0.5 + f * 0.75, 0.05], [0.5 + f * 0.6, 0.0], [0.4, 0.02]], 0.14, { axis: 'x', mat: s > 0 ? 'primary' : 'secondary', bevel: 0.03, panel: 0 });
          });
        });
        b.muzzle({ at: [0, 0.02, tip + 0.2], shot: 'beam', rate: 0.8, size: 0.55 });
      });
    });
  },
});
