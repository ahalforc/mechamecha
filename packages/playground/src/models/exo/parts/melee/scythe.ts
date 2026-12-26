import { definePart, range, toggle } from '#engine';
import { type Cut, edge, grip, horn, sample } from './_kit.ts';

export const scythe = definePart({
  id: 'melee.scythe', kind: 'melee', name: 'GLEANER', blurb: 'Borrowed from somebody who has all the time in the world to come and ask for it back.',
  tags: ['moroi', 'warden', 'blade'], stats: { mass: 2, firepower: 40, mobility: 2 },
  params: { haft: range('Haft', 2, 4.4, 3.1), reach: range('Blade reach', 1.2, 3.4, 2.4), hook: range('Hook', 0, 1.2, 0.6), lit: toggle('Lit edge', true) },
  build(b, p) {
    const H = p.haft, R = p.reach;
    horn(b, sample(9, (t) => { const z = -1.2 + (H + 1.2) * t; return [0, Math.abs(z) < 0.5 ? 0 : 0.1 * Math.sin(z * 1.1), z, 0.058] as const; }), { mat: 'dark' });
    grip(b, -0.44, 0.44, { mat: 'frame', band: 'gold', r: 0.066 });
    for (const t of [0.4, 0.62, 0.84]) b.cyl(0.095, 0.1, { axis: 'z', at: [0, 0.1 * Math.sin(H * t * 1.1), H * t], mat: 'gold', seg: 10, bevel: 0.03, panel: 0 });
    b.joint('headRoll', { axis: 'z', min: -90, max: 90, rest: 0, label: 'Head roll' }, () => {
      b.prism([[H - 0.3, 0.12], [H - 0.06, 0.32], [H + 0.3, 0.4], [H + 0.2, 0.06], [H + 0.22, -0.14], [H - 0.24, -0.12]], 0.2, { axis: 'x', mat: 'primary', bevel: 0.05, panel: 0 });
      b.sphere(0.1, { at: [0, 0.05, H + 0.02], squash: [1.3, 1, 1], mat: 'energy', seg: 9, rows: 6, panel: 0 });
      b.joint('bladeHinge', { at: [0, 0, H + 0.02], axis: 'x', min: -20, max: 100, rest: 10, deploy: -4, label: 'Blade hinge' }, () => {
        b.muzzle({ rot: [90, 0, 0], shot: 'slash', len: R, rate: 2.6, color: p.lit ? 'glow' : 'energy', style: 'scythe' });
        const path = (t: number): readonly [number, number] => [Math.sin(t * 2.1) * 0.34 - t * t * (0.45 + p.hook), -0.06 - (R * Math.sin(t * 1.45)) / Math.sin(1.45)];
        edge(b, sample(12, (t, i): Cut => { const [z, y] = path(t), k = Math.sqrt(Math.max(0, 1 - t * t)); return i === 12 ? [z, y, 0.005, 0.02, 0.01] : [z, y, 0.27 * k + 0.02, 0.07 * k + 0.02, 0.1 * k + 0.02]; }), { mat: 'steel', bias: 0.3, ridge: 0.8, flat: 0.1, spine: 0.5 });
        if (p.lit) edge(b, sample(11, (t): Cut => { const [z, y] = path(t * 0.94), k = Math.sqrt(Math.max(0, 1 - t * t * 0.88)), e = 0.27 * k + 0.02; return [z, y, e + 0.008, -e + 0.05, 0.05]; }), { mat: 'glow', bias: -0.5, ridge: 0.9, spine: 1 });
      });
    });
  },
});
