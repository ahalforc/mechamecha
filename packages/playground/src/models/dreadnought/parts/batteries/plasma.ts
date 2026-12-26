import { definePart, ngon, range, squircle, strip } from '#engine';
import { trunnion, turntable } from './_mount.ts';

export const plasma = definePart({
  id: 'battery.plasma',
  kind: 'battery',
  name: 'STAR ANGLER',
  blurb: 'Claws cup a droplet of sun, then let go of it.',
  tags: ['alien'],
  stats: { mass: 14, firepower: 52, power: -28, heat: 20 },
  params: {
    claws: range('Claws', 3, 7, 4),
    reach: range('Claw reach', 0.8, 2.4, 1.4),
    orb: range('Droplet', 0.6, 1.6, 1),
    hook: range('Hook', 0.2, 1, 0.65),
  },
  build(b, p) {
    const O = 0.27 * p.orb, R = O * 1.25 + 0.16, C = p.reach;
    turntable(b, 0.74, () => {
      // Swollen shell with ribs, like a seed pod.
      b.loft(squircle(2.4, 14), [[-1.05, 0.3, 0.22, 0, 0.6], [-0.75, 0.95, 0.62, 0, 0.6], [-0.2, 1.36, 0.8, 0, 0.62], [0.25, 1.1, 0.72, 0, 0.62], [0.46, 0.76, 0.56, 0, 0.62]], { axis: 'z', mat: 'primary', crease: 60, panel: 0.8 });
      for (let i = 0; i < 4; i++) {
        const z = -0.72 + i * 0.26, k = [0.98, 1.3, 1.48, 1.34][i]!;
        b.loft(squircle(2.4, 14), [[z, k * 0.9, 0.72 * k * 0.66, 0, 0.62], [z + 0.05, k, k * 0.62, 0, 0.64], [z + 0.1, k * 0.9, 0.72 * k * 0.66, 0, 0.62]], { axis: 'z', mat: 'secondary', crease: 60, panel: 0 });
      }
      b.mirror(() => strip(b, [0.34, 0.06], { at: [0.62, 0.7, -0.02], rot: [0, 82, 14] }));
      trunnion(b, [0, 0.64, 0.42], { min: -66, max: 8, rest: -8, deploy: -14 }, () => {
        b.lathe([[0.2, -0.2], [0.36, -0.1], [0.4, 0.1], [0.3, 0.26], [0.16, 0.24]], { axis: 'z', seg: 14, mat: 'joint', crease: 50, panel: 0 });
        b.torus(0.2, 0.045, { axis: 'z', at: [0, 0, 0.26], mat: 'gold', seg: 14, tube: 4, panel: 0 });
        b.cyl(0.08, 0.1, { axis: 'z', at: [0, 0, 0.27], mat: 'energy', seg: 8, panel: 0 });
        b.radial(p.claws, (i) => {
          b.joint(`claw${i}`, { at: [0, 0.26, 0.06], axis: 'x', min: -40, max: 20, rest: 4, deploy: -13, recoil: -16, hidden: true }, () => {
            const h = p.hook;
            b.loft(ngon(6), [[-0.14, 0.2, 0.12, 0, 0], [C * 0.2, 0.24, 0.2, 0, R * 0.55], [C * 0.5, 0.2, 0.17, 0, R * 0.72], [C * 0.78, 0.13, 0.12, 0, R * (0.72 - h * 0.32)], [C, 0.02, 0.02, 0, R * (0.55 - h)]], { axis: 'z', mat: 'white', crease: 30, panel: 0 });
            b.loft(ngon(6), [[-0.02, 0.12, 0.08, 0, 0.1], [C * 0.2, 0.13, 0.08, 0, R * 0.55 + 0.1], [C * 0.52, 0.09, 0.05, 0, R * 0.72 + 0.08]], { axis: 'z', mat: 'primary', panel: 0 });
          });
        }, { axis: 'z', start: p.claws % 2 ? 0 : 45 });
        b.orb({ at: [0, 0, 0.3 + C * 0.42], r: O });
        b.sphere(O * 0.42, { at: [0, 0, 0.3 + C * 0.42], mat: 'energy', seg: 10, rows: 6, panel: 0 });
        b.arc([0, 0, 0.28], [0, 0, 0.3 + C * 0.3], { amp: 0.16 });
        b.muzzle({ at: [0, 0, 0.35 + C * 1.05], shot: 'pulse', rate: 1.1, size: 0.75 * p.orb });
      });
    });
  },
});
