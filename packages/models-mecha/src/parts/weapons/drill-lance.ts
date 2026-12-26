import { definePart, nozzle, range, toggle, vent, type V2 } from '#engine';
import { grip, horn, sample, slash } from './_kit.ts';

/** Four-lobed cutter section, twisted along the cone to form flutes. */
const LOBES: V2[] = sample(23, (t, i) => {
  const a = ((i / 24) * 360 * Math.PI) / 180, r = 0.5 * (i % 6 < 3 ? 1 : 0.78);
  return [Math.cos(a) * r, Math.sin(a) * r] as const;
});

export const drillLance = definePart({
  id: 'weapon.drill-lance',
  kind: 'weapon',
  name: 'GROUNDBREAKER',
  blurb: 'Tunnelling rig with the safety cage sawn off. Spins up when you hold fire.',
  tags: ['bastion', 'vulture', 'blade'],
  stats: { mass: 10, firepower: 44, armor: 6, power: -10 },
  params: {
    length: range('Drill length', 1.6, 5, 3.3),
    girth: range('Drill girth', 0.6, 1.5, 1),
    twist: range('Flutes', 90, 540, 300, 10),
    cone: range('Hand guard', 0.6, 1.5, 1),
    boost: toggle('Rear booster', true),
  },
  build(b, p) {
    const L = p.length, R = 0.44 * p.girth, z0 = 1.18;
    grip(b, -0.4, 0.4, { band: 'joint' });
    // Vamplate: overlapping petals flaring back over the fist.
    b.lathe([[0.2, 0.92], [0.36, 0.84], [0.5 * p.cone, 0.42], [0.44 * p.cone, 0.42], [0.2, 0.7]], { axis: 'z', seg: 12, mat: 'frame', panel: 0 });
    b.radial(5, (i) => b.prism([[0.9, 0.3], [0.62, 0.46 * p.cone], [0.24, 0.66 * p.cone], [0.02, 0.8 * p.cone], [0.3, 0.52 * p.cone], [0.6, 0.34]], 0.52 * p.cone, { axis: 'x', mat: i % 2 ? 'secondary' : 'primary', bevel: 0.05 }), { axis: 'z', start: 180 - 72 });
    // Motor block.
    b.cyl(0.34, 0.4, { axis: 'z', at: [0, 0, 0.98], mat: 'joint', seg: 12, bevel: 0.05, panel: 0 });
    b.radial(6, () => b.box([0.12, 0.1, 0.34], { at: [0, 0.35, 0.98], mat: 'gold', bevel: 0.02, panel: 0 }), { axis: 'z' });
    if (p.boost) {
      // Slung under the fist so it clears the forearm when the lance is levelled.
      b.prism([[0.62, -0.26], [0.62, -0.56], [-0.5, -0.66], [-0.62, -0.36], [-0.2, -0.24]], 0.4, { axis: 'x', mat: 'primary', bevel: 0.06 });
      b.mirror(() => vent(b, [0.4, 0.16], { at: [0.2, -0.44, 0.1], rot: [0, 90, 0], slats: 2, glow: 'heat' }));
      nozzle(b, 0.2, 0.34, { at: [0, -0.5, -0.56], flame: 1.1, mat: 'steel' });
    }
    b.joint('drill', { at: [0, 0, z0], axis: 'z', spin: 50, fireSpin: 1000, label: 'Drill' }, () => {
      b.cyl(R * 1.12, 0.14, { axis: 'z', at: [0, 0, 0.04], mat: 'hazard', seg: 14, bevel: 0.03, panel: 0 });
      const n = 14;
      b.loft(LOBES, sample(n, (t) => {
        const r = R * 2 * (1 - t) ** 0.8 * (t < 0.04 ? 0.9 : 1) + 0.02;
        return { t: 0.1 + L * t, s: [r, r] as V2, rot: -p.twist * t };
      }), { axis: 'z', mat: 'steel', panel: 0, crease: 26 });
      // Bright helix that makes the rotation read at a distance.
      for (const off of [0, 180]) {
        horn(b, sample(26, (t) => {
          const a = ((off + 20 - p.twist * t) * Math.PI) / 180, r = R * (1 - t) ** 0.8 * 0.98;
          return [Math.cos(a) * r, Math.sin(a) * r, 0.1 + L * t * 0.98, 0.075 * (1 - t * 0.8) * p.girth] as const;
        }), { mat: 'hazard', seg: 5 });
      }
    });
    slash(b, z0 + L, 'heat', 'spear');
    b.muzzle({ at: [0, 0, z0 + L + 0.2], shot: 'pulse', rate: 3, size: 0.5, color: 'heat' });
  },
});
