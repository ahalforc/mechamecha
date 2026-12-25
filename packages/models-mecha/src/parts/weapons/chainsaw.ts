import { bolts, definePart, hose, range, toggle, vent, type V2 } from '#engine';
import { grip, sample, slash } from './_kit.ts';

const gear = (n: number, r: number, k: number): V2[] => sample(n * 2 - 1, (_, i) => {
  // Raked teeth: the tip leads its root.
  const a = ((i + (i % 2 ? 0.55 : 0)) / (n * 2)) * Math.PI * 2, d = i % 2 ? r : r * k;
  return [Math.cos(a) * d, Math.sin(a) * d] as const;
});

export const chainsaw = definePart({
  id: 'weapon.chainsaw',
  kind: 'weapon',
  name: 'OLD HUNGER',
  blurb: 'Forestry equipment, badly misused. The cutters run while you hold fire.',
  tags: ['vulture', 'bastion', 'blade'],
  stats: { mass: 8, firepower: 45, heat: 12, mobility: -4 },
  params: {
    length: range('Bar length', 2, 6, 3.7),
    width: range('Bar width', 0.7, 1.6, 1),
    saw: range('Cutter size', 0.7, 1.5, 1),
    pipes: range('Exhaust pipes', 1, 4, 3),
    guard: toggle('Hand hoop', true),
  },
  build(b, p) {
    const L = p.length, w = p.width, z0 = 1.25;
    grip(b, -0.45, 0.45, { band: 'hazard', n: 4 });
    b.box([0.2, 0.24, 0.12], { at: [0, 0, -0.5], mat: 'steel', bevel: 0.04, panel: 0 });
    // Engine block, deliberately lopsided.
    b.prism([[0.36, -0.2], [0.34, 0.2], [0.62, 0.42], [1.3, 0.4], [1.46, 0.1], [1.4, -0.36], [0.6, -0.42]], 0.52, { axis: 'x', mat: 'secondary', bevel: 0.08 });
    b.prism([[0.62, 0.24], [0.74, 0.52], [1.2, 0.5], [1.26, 0.24]], 0.6, { axis: 'x', mat: 'primary', bevel: 0.05 });
    b.cyl(0.28, 0.24, { axis: 'x', at: [0.34, -0.04, 0.9], mat: 'joint', seg: 14, bevel: 0.05, panel: 0 });
    b.joint('flywheel', { at: [0.47, -0.04, 0.9], axis: 'x', spin: 200, fireSpin: 900, hidden: true }, () => {
      b.radial(5, () => b.box([0.05, 0.24, 0.08], { at: [0, 0.12, 0], mat: 'gold', bevel: 0.01, panel: 0 }), { axis: 'x' });
      b.cyl(0.07, 0.09, { axis: 'x', mat: 'hazard', seg: 8, panel: 0 });
    });
    vent(b, [0.5, 0.28], { at: [-0.27, 0.0, 0.92], rot: [0, -90, 0], slats: 4, glow: 'heat' });
    for (let i = 0; i < p.pipes; i++) {
      const z = 1.16 - i * 0.18;
      b.tube([[-0.18, 0.4, z], [-0.2, 0.66, z - 0.02], [-0.22, 0.86 - i * 0.04, z - 0.2], [-0.24, 0.92 - i * 0.04, z - 0.48]], 0.065, { mat: 'steel', seg: 7, steps: 3 });
      b.cyl(0.045, 0.02, { axis: 'z', at: [-0.24, 0.92 - i * 0.04, z - 0.49], mat: 'heat', seg: 7, panel: 0 });
    }
    hose(b, [0.2, 0.36, 1.1], [0.1, 0.12, 1.75], [0.12, 0.26, 0.1], 0.035, 'hazard');
    if (p.guard) b.tube([[0.2, -0.3, 0.62], [0.24, -0.5, 0.4], [0.22, -0.52, -0.3], [0.1, -0.2, -0.5]], 0.045, { mat: 'joint', seg: 6 });

    // Bar: two cheeks with the cutters running between them.
    const h = 0.27 * w;
    const side: V2[] = [[z0, -h * 0.75], [z0, h], [z0 + L * 0.7, h * 1.05], [z0 + L * 0.92, h * 0.75], [z0 + L, 0], [z0 + L * 0.94, -h * 0.55], [z0 + 0.4, -h * 0.75]];
    b.mirror(() => {
      b.prism(side, 0.07, { axis: 'x', at: [0.105, 0, 0], mat: 'primary', bevel: 0.025 });
      b.prism([[z0 + 0.3, h * 0.42], [z0 + 0.3, h * 1.18], [z0 + L * 0.62, h * 1.18], [z0 + L * 0.74, h * 0.5]], 0.1, { axis: 'x', at: [0.11, 0, 0], mat: 'hazard', bevel: 0.03, panel: 0 });
      bolts(b, sample(3, (t) => [-(z0 + 0.35 + t * L * 0.5), -h * 0.2] as const), 0.05, { at: [0.15, 0, 0], rot: [0, 90, 0], mat: 'steel' });
      b.decal('warning', [0.3, 0.3], { at: [0.165, h * 0.8, z0 + 0.62], rot: [0, 90, 0], mat: 'dark' });
    });
    b.prism([[z0, h * 0.8], [z0, h * 1.3], [z0 + L * 0.55, h * 1.3], [z0 + L * 0.66, h * 0.9]], 0.16, { axis: 'x', mat: 'frame', bevel: 0.02, panel: 0 });
    // Overlapping saw discs read as one running chain.
    const r = 0.33 * p.saw * Math.sqrt(w), n = Math.max(3, Math.round((L - 0.2) / (r * 1.25)));
    for (let i = 0; i < n; i++) {
      const z = z0 + 0.2 + ((L - 0.28) * i) / (n - 1), nose = i === n - 1;
      b.joint(`saw${i}`, { at: [i % 2 ? 0.028 : -0.028, nose ? 0 : -h * 0.55, z], axis: 'x', spin: 24, fireSpin: 1300 + i * 13, rest: i * 17, hidden: true }, () => {
        const q = nose ? r * 1.25 : r;
        b.prism(gear(nose ? 11 : 9, q, 0.76), 0.05, { axis: 'x', mat: 'steel', bias: i % 2 ? 0.5 : 0, bevel: 0, panel: 0, crease: 10 });
        b.cyl(q * 0.42, 0.075, { axis: 'x', mat: 'dark', seg: 8, panel: 0 });
      });
    }
    slash(b, z0 + L, 'heat');
  },
});
