import { PROFILE, definePart, hose, range, squircle, strip } from '#engine';
import { charge } from '../reactors/_fx.ts';
import { NECK, onNeck, root } from './_mount.ts';

export const fork = definePart({
  id: 'prow.fork',
  kind: 'prow',
  name: 'TUNING FORK',
  blurb: 'Hums one note. Things ahead of the ship come apart in the same key.',
  tags: ['leviathan', 'alien'],
  stats: { mass: 55, firepower: 140, power: -95 },
  params: {
    length: range('Tine length', 2.5, 8, 4.8),
    gap: range('Tine gap', 0.8, 3, 1.7),
    girth: range('Tine girth', 0.7, 1.6, 1),
    roll: range('Roll', 0, 90, 0, 5),
    flare: range('Tip flare', -0.4, 1.2, 0.35),
    nodes: range('Resonators', 0, 8, 5),
    neck: NECK,
  },
  build: (b, p) => onNeck(b, p.neck, () => {
    const L = p.length, g = p.gap / 2, t = 0.42 * p.girth, round = squircle(3, 14);
    root(b, 1.0, 1.05);
    b.lathe([[0.36, 0.8], [0.52, 1.0], [0.5, 1.3], [0.3, 1.46]], { axis: 'z', seg: 16, mat: 'gold', panel: 0 });
    b.group({ rot: [0, 0, p.roll] }, () => {
      for (const s of [1, -1] as const) {
        b.joint(s > 0 ? 'tineTop' : 'tineLow', { at: [0, 0, 1.0], axis: 'x', min: -14, max: 14, rest: 0, deploy: -s * 3, recoil: -s * 5, sway: [0.35, 2.2, s > 0 ? 0 : 0.5], label: s > 0 ? 'Tine A' : 'Tine B' }, () => {
          const y = (z: number) => { const k = Math.min(1, z / 0.9); return s * (g * Math.sqrt(1 - (1 - k) ** 2) + (Math.max(0, z / L - 0.62) ** 2) * p.flare * 5); };
          const zs = [0, 0.08, 0.22, 0.45, 0.9, L * 0.4, L * 0.62, L * 0.8, L * 0.93, L].sort((a, c) => a - c);
          b.loft(round, zs.map((z, i) => { const k = i === zs.length - 1 ? 0.32 : 1 - (z / L) * 0.34; return [z, t * 1.15 * k, t * 1.5 * k, 0, y(z)] as const; }), { axis: 'z', mat: 'steel', crease: 46, panel: 0.35 });
          // Armoured root sleeve and spine.
          b.loft(PROFILE.oct, [[0.8, t * 1.5, t * 1.9, 0, y(0.9)], [L * 0.44, t * 1.4, t * 1.75, 0, y(L * 0.44)], [L * 0.48, t * 1.1, t * 1.3, 0, y(L * 0.48)]], { axis: 'z', mat: 'primary', panel: 0.8 });
          b.mirror(() => strip(b, [L * 0.26, 0.05], { at: [t * 0.73, y(L * 0.27), 0.7 + L * 0.13], rot: [0, 90, 0] }));
          for (let i = 0; i < p.nodes; i++) {
            const z = L * (0.5 + (0.42 * i) / Math.max(1, p.nodes - 1)), k = 1 - (z / L) * 0.34;
            b.loft(PROFILE.oct, [[z, t * 1.5 * k, t * 1.85 * k, 0, y(z)], [z + 0.1, t * 1.5 * k, t * 1.85 * k, 0, y(z + 0.1)]], { axis: 'z', mat: i % 2 ? 'gold' : 'frame', panel: 0 });
            b.box([0.1, 0.12, 0.08], { at: [0, y(z) - s * t * 0.98 * k, z + 0.05], mat: 'energy', bevel: 0, panel: 0 });
          }
          hose(b, [0.2, s * 0.36, -0.2], [0.24, y(0.9) + s * t * 0.6, 0.9], [0.24, s * 0.3, -0.1], 0.05);
          b.flare({ at: [0, y(L) - s * 0.1, L], r: 0.4, color: 'energy' });
        });
      }
      const n = 4;
      for (let i = 0; i < n; i++) { const z = 1 + L * (0.34 + (0.62 * i) / (n - 1)); b.arc([0, -g * 0.82, z], [0, g * 0.82, z - 0.2], { amp: 0.3 }); }
      charge(b, { at: [0, 0, 1.75], r: Math.min(0.55, g * 0.62), min: 0.4 });
      b.muzzle({ at: [0, 0, 1 + L * 0.96], shot: 'pulse', rate: 1.4, size: 1.3 });
    });
  }),
});
