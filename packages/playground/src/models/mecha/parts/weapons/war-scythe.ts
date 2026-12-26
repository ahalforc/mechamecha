import { definePart, hub, piston, range, strip, toggle } from '#engine';
import { edge, grip, sample, type Cut } from './_kit.ts';

export const warScythe = definePart({
  id: 'weapon.war-scythe',
  kind: 'weapon',
  name: 'NOCTURNE',
  blurb: 'A scythe with a gearbox. Rides folded behind the shoulder and opens above the clouds.',
  tags: ['fenrir', 'ravager', 'blade'],
  stats: { mass: 6, firepower: 42, mobility: 2 },
  params: {
    haft: range('Haft', 2.4, 5.4, 4),
    reach: range('Blade reach', 1.8, 5, 3.6),
    sweep: range('Sweep', 0.2, 1.6, 0.9),
    width: range('Blade width', 0.6, 1.6, 1),
    beak: range('Counter blade', 0, 1.6, 0.8),
    lit: toggle('Lit edge', false),
  },
  build(b, p) {
    const H = p.haft, R = p.reach, w = p.width;
    // Haft: a thin tube, thicker where it is held and where it has to take the blow.
    b.cyl(0.055, H + 1.9, { axis: 'z', at: [0, 0, (H - 1.9) / 2], mat: 'steel', seg: 10, panel: 0 });
    grip(b, -0.42, 0.42, { mat: 'dark', band: 'joint', r: 0.075 });
    for (const [z, l] of [[-1.3, 0.8], [H - 0.7, 1.1]] as const) {
      b.loft([[-0.5, -0.3], [-0.2, -0.5], [0.2, -0.5], [0.5, -0.3], [0.5, 0.3], [0.2, 0.5], [-0.2, 0.5], [-0.5, 0.3]], [[z - l / 2, 0.14, 0.16], [z - l / 2 + 0.1, 0.24, 0.27], [z + l / 2 - 0.1, 0.24, 0.27], [z + l / 2, 0.14, 0.16]], { axis: 'z', mat: 'secondary', panel: 0 });
      b.row(3, [0, 0, l * 0.24], () => b.box([0.27, 0.07, 0.1], { at: [0, 0, z], mat: 'joint', bevel: 0.015, panel: 0 }));
    }
    // Butt: a small spike with a claw, so the back end is not harmless either.
    b.blade([[0, -0.1, 0.1, 0.12], [0.16, -0.16, 0.13, 0.12], [0.7, -0.02, 0.02, 0.02]], { at: [0, 0, -1.78], rot: [-90, 0, 0], mat: 'steel', panel: 0 });

    b.joint('headRoll', { axis: 'z', min: -90, max: 90, rest: 0, label: 'Head roll' }, () => {
      // Gear head: two cheeks around a drum, a ram that drives the blade round.
      b.mirror(() => {
        b.prism([[H - 0.36, -0.14], [H - 0.2, 0.22], [H + 0.16, 0.34], [H + 0.46, 0.16], [H + 0.4, -0.2], [H + 0.04, -0.3]], 0.07, { axis: 'x', at: [0.17, 0, 0], mat: 'primary', bevel: 0.03, panel: 0 });
        b.torus(0.15, 0.03, { axis: 'x', at: [0.215, 0, H + 0.1], mat: 'gold', seg: 16, tube: 5, panel: 0 });
      });
      hub(b, 0.17, 0.44, { at: [0, 0, H + 0.1], cap: 'white' });
      piston(b, [0, 0.2, H - 0.5], [0, 0.28, H + 0.2], 0.06);
      // Counter blade behind the drum.
      if (p.beak > 0.05) edge(b, sample(5, (t): Cut => [H + 0.24 + 0.2 * Math.sin(t * 2), 0.2 + t * 1.15 * p.beak, 0.17 * (1 - t) + 0.004, 0.12 * (1 - t) + 0.004, 0.1 * (1 - t) + 0.01]), { mat: 'steel', ridge: 0.6, spine: 0.4 });

      b.joint('bladeHinge', { at: [0, 0, H + 0.1], axis: 'x', min: -20, max: 100, rest: 70, deploy: -4, label: 'Blade hinge' }, () => {
        b.muzzle({ rot: [90, 0, 0], shot: 'slash', len: R, rate: 2.2, color: p.lit ? 'glow' : 'energy', style: 'scythe' });
        const path = (t: number): readonly [number, number] => [0.16 + 0.3 * Math.sin(t * 2.4) - t * t * 1.05 * p.sweep, -0.16 - (R - 0.16) * t];
        // Going down from the hinge, the inside of the curve is on the right: that is the edge.
        edge(b, sample(12, (t, i): Cut => { const [z, y] = path(t), k = (1 - t) ** 0.55; return i === 12 ? [z, y, 0.005, 0.01, 0.01] : [z, y, (0.3 + 0.16 * Math.sin(t * 2.6)) * k * w, 0.1 * k * w, 0.13 * k + 0.015]; }), { mat: 'steel', bias: 0.5, ridge: 0.74, flat: 0.1, spine: 0.5 });
        // Black armour along the back, stepped in three plates.
        for (let i = 0; i < 3; i++) edge(b, sample(4, (t): Cut => { const f = 0.02 + i * 0.2 + t * 0.21, [z, y] = path(f), k = 1 - i * 0.24; return [z, y, -0.02 * w, (0.24 - t * 0.09) * k * w, (0.24 - t * 0.05) * k]; }), { mat: i === 1 ? 'secondary' : 'primary', ridge: 0.5, flat: 0.5, spine: 0.7 });
        if (p.lit) edge(b, sample(10, (t): Cut => { const f = 0.08 + t * 0.84, [z, y] = path(f), k = (1 - f) ** 0.55, e = (0.3 + 0.16 * Math.sin(f * 2.6)) * k * w; return [z, y, e + 0.008, -e + 0.05 * k, 0.05]; }), { mat: 'glow', ridge: 0.9, spine: 1, bias: -0.6 });
        b.sphere(0.19, { mat: 'joint', squash: [0.9, 1, 1], seg: 12, rows: 8, panel: 0 });
        b.mirror(() => { b.prism([[-0.06, -0.12], [0.3, -0.2], [0.34, -0.62], [0.12, -0.5]], 0.05, { axis: 'x', at: [0.1, 0, 0], mat: 'white', bevel: 0.015, panel: 0 }); strip(b, [0.03, 0.2], { at: [0.13, -0.36, 0.16], rot: [0, 90, 0] }); });
      });
    });
  },
});
