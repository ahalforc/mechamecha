import { definePart, range, toggle, type V2, type V3 } from '#engine';
import { horn, shell } from '../arms/_shapes.ts';
import { membrane, smoothOutline } from './_membrane.ts';

export const elytraWing = definePart({
  id: 'wing.elytra',
  kind: 'wing',
  name: 'SCARAB',
  blurb: 'A closed shell until it is not. Combat mode opens the case and the light comes out.',
  tags: ['relic', 'bastion'],
  stats: { mass: 6, armor: 20, thrust: 20 },
  params: {
    length: range('Case length', 1.6, 3.6, 2.5),
    width: range('Case width', 0.7, 1.6, 1.2),
    ridges: range('Ridges', 0, 5, 3),
    under: range('Under-wing', 0, 1.5, 1),
    horn: toggle('Shoulder horn', true),
  },
  build(b, p) {
    const L = p.length, W = p.width;
    b.sphere(0.2, { mat: 'joint', panel: 0 });
    b.joint('caseYaw', { axis: 'y', min: -40, max: 70, rest: 16, deploy: 20, sway: [0.8, 0.2, 0], label: 'Case yaw' }, () => {
      b.joint('caseLift', { axis: 'z', min: -10, max: 150, rest: 26, deploy: 143, sway: [1.6, 0.23, 0.2], label: 'Case lift' }, () => {
        // Teardrop half-shell hanging from the hinge, belly forward, crown to the rear.
        const half = (v: number) => W * Math.sin(Math.PI * Math.min(1, 0.16 + v * 0.84)) ** 0.62 * (1 - v * 0.28);
        const at = (u: number, v: number, out = 0): V3 => {
          const s = u * 2 - 1, w = half(v) * 0.56 + 0.02;
          return [0.16 + W * 0.2 * v + s * w, 0.42 - v * L, -0.12 - (0.42 * W + out) * Math.sqrt(Math.max(0, 1 - s * s * 0.94)) * Math.sin(Math.PI * (0.1 + v * 0.86)) ** 0.6];
        };
        shell(b, (u, v) => at(u, v), 0.07, { mat: 'primary', nu: 10, nv: 11, crease: 60, panel: 0.7 });
        shell(b, (u, v) => at(0.02 + u * 0.16, 0.03 + v * 0.95, 0.03), 0.09, { mat: 'secondary', nu: 2, nv: 10, crease: 60, panel: 0 });
        for (let i = 0; i < p.ridges; i++) {
          const u = 0.34 + (i * 0.52) / Math.max(1, p.ridges - 1 || 1);
          horn(b, [0.06, 0.3, 0.56, 0.8, 0.95].map((v) => at(u, v, 0.05)), [0.02, 0.05, 0.05, 0.04, 0.006], { mat: 'gold', seg: 5 });
        }
        b.sphere(0.12, { at: at(0.55, 0.14, 0.03), mat: 'energy', panel: 0, squash: [1, 1.3, 0.5], seg: 10, rows: 6 });
        // Strut from the hinge to the inside of the case.
        horn(b, [[0, 0, 0], [0.12, 0.08, -0.16], at(0.5, 0.14, -0.05)], [0.11, 0.075, 0.09], { mat: 'joint', seg: 6 });
        // Rim, seen from the front when closed.
        horn(b, [0, 0.12, 0.3, 0.5, 0.72, 0.9, 1].map((v) => at(1, v)), [0.05, 0.07, 0.075, 0.07, 0.06, 0.05, 0.02], { mat: 'gold', seg: 6 });
        if (p.horn) horn(b, [at(0.75, 0.05), [0.5 * W + 0.3, 0.72, -0.24], [0.62 * W + 0.44, 1.3, -0.1]], [0.13, 0.1, 0.004], { mat: 'white', seg: 6, crease: 35 });
      });
    });
    if (p.under > 0.05) {
      const U = L * 1.18 * p.under + 0.4;
      for (let i = 0; i < 2; i++) {
        b.joint(`under${i}`, { at: [0.08, 0.02 - i * 0.12, 0.02 + i * 0.03], axis: 'z', min: -120, max: 60, rest: -74 + i * 6, deploy: 30 - i * 44, sway: [3, 1.7, i * 0.4], hidden: i > 0, label: 'Under-wing' }, () => {
          const k = U * (1 - i * 0.2);
          const o: V2[] = [[0.3 * k, 0.16 * k], [0.78 * k, 0.24 * k], [1.05 * k, 0.1 * k], [0.98 * k, -0.12 * k], [0.6 * k, -0.26 * k], [0.24 * k, -0.18 * k], [0.05, -0.05]];
          b.group({ rot: [0, 8 + i * 5, 0] }, () => {
            membrane(b, [[0.02, 0], ...smoothOutline(o)], { veins: 8, deployed: true, color: i ? 'energy' : 'glow', dim: 0.8 });
            // Only a stub is solid: anything longer would poke out below the closed case.
            horn(b, [[0, 0, 0], [0.14 * k, 0.08 * k, 0], [0.3 * k, 0.15 * k, 0]], [0.06, 0.045, 0.004], { mat: 'steel', seg: 5 });
          });
        });
      }
    }
  },
});
