import { definePart, range, strip, toggle, vent, type V2 } from '#engine';

/** Shell section, points are (z, y): flat crown, broad shoulders, tucked under. */
const HULL: V2[] = [[-0.5, -0.24], [-0.36, -0.5], [0.36, -0.5], [0.5, -0.24], [0.5, 0.0], [0.32, 0.42], [0.14, 0.5], [-0.32, 0.5], [-0.46, 0.3]];
/** Prow under the shell: upright flanks that meet in a keel. */
const PROW: V2[] = [[-0.5, 0.5], [-0.5, -0.24], [-0.26, -0.46], [0, -0.5], [0.26, -0.46], [0.5, -0.24], [0.5, 0.5]];

export const seraphPauldron = definePart({
  id: 'pauldron.seraph',
  kind: 'pauldron',
  name: 'SERAPH BINDER',
  blurb: 'Swept shoulder shell with a burning vernier slot. The crown lifts to loose a fan of homing light.',
  tags: ['seraph'],
  stats: { mass: 3, armor: 12, thrust: 8, firepower: 18 },
  params: {
    size: range('Size', 0.6, 1.6, 1),
    flare: range('Upsweep', -10, 40, 12, 1),
    fin: range('Top fin', 0, 2, 1),
    tail: range('Trailing blade', 0, 1.6, 0.9),
    burner: toggle('Vernier slot', true),
    lasers: toggle('Homing lasers', true),
  },
  build(b, p) {
    b.group({ scale: p.size, rot: [0, 0, p.flare] }, () => {
      // Main shell swells outward and ends in an overhanging face.
      b.loft(HULL, [{ t: -0.24, s: [0.7, 0.44], o: [0, 0.12] }, { t: 0.2, s: [1.12, 0.62], o: [0, 0.18] }, { t: 0.9, s: [1.24, 0.7], o: [0, 0.27] }, { t: 1.34, s: [0.96, 0.5], o: [-0.02, 0.4], tilt: 42 }], { axis: 'x', mat: 'primary', panel: 0.7 });
      // Dark prow underneath, running up to the same corner.
      b.loft(PROW, [{ t: 0.0, s: [0.84, 0.6], o: [0, -0.2] }, { t: 0.46, s: [1.12, 0.94], o: [0, -0.32] }, { t: 0.92, s: [1.1, 0.84], o: [0, -0.22] }, { t: 1.3, s: [0.76, 0.32], o: [0, 0.14], tilt: 48 }], { axis: 'x', mat: 'secondary', circuit: 1, panel: 1.3 });
      b.prism([[0.0, -0.08], [0.94, 0.0], [1.3, 0.24], [1.0, 0.07], [0.02, -0.01]], 1.22, { mat: 'white', bevel: 0.03, panel: 0 });

      // Swept top fin: base plate, bearing, dark tip.
      if (p.fin > 0.05) {
        const f = p.fin;
        b.joint('fin', { at: [0.18, 0.42, -0.22], axis: 'z', min: -30, max: 40, rest: 0, deploy: -14, sway: [0.8, 0.21, 0.1], label: 'Top fin' }, () => {
          b.group({ rot: [-12, 0, 0] }, () => {
            const x = 0.62 + f * 0.46, y = 0.3 + f * 0.82;
            b.prism([[-0.24, -0.1], [0.44, -0.12], [0.56, 0.2], [x * 0.86, y * 0.7], [x * 0.5, y * 0.78], [-0.02, 0.36], [-0.22, 0.16]], 0.2, { mat: 'primary', bevel: 0.06, panel: 0.6 });
            b.prism([[x * 0.48, y * 0.74], [x * 0.84, y * 0.66], [x + 0.1, y * 0.96], [x + 0.06, y + 0.04], [x * 0.86, y]], 0.16, { mat: 'secondary', bevel: 0.05, bias: -0.3, panel: 0 });
            b.cyl(0.13, 0.25, { axis: 'z', at: [0.08, 0.08, 0], mat: 'joint', seg: 14, bevel: 0.03, panel: 0 });
            b.cyl(0.05, 0.29, { axis: 'z', at: [0.08, 0.08, 0], mat: 'gold', seg: 8, bevel: 0.02, panel: 0 });
            for (const z of [0.1, -0.1]) b.tube([[0.26, 0.16, z], [0.36, 0.3, z], [x * 0.6, y * 0.66, z], [x * 0.8, y * 0.8, z * 0.84]], 0.018, { mat: 'glow', bias: -1.7, smooth: false, seg: 4, panel: 0 });
          });
        });
      }

      // Long blade trailing behind the arm.
      if (p.tail > 0.05) {
        const T = p.tail;
        b.joint('trail', { at: [0.62, -0.02, -0.5], axis: 'z', min: -40, max: 80, rest: 26, deploy: 48, sway: [1.6, 0.19, 0.35], label: 'Trailing blade' }, () => {
          b.box([0.3, 0.26, 0.2], { mat: 'joint', bevel: 0.05, panel: 0 });
          b.group({ rot: [10, 0, 0] }, () => {
            b.prism([[-0.17, 0.1], [0.15, 0.14], [0.2, -0.3 * T], [0.13, -1.3 * T], [-0.12, -1.62 * T], [-0.2, -1.2 * T], [-0.2, -0.2 * T]], 0.12, { at: [0, 0, -0.08], mat: 'white', bevel: 0.045, panel: 0.6 });
            b.prism([[-0.1, 0.02], [0.08, 0.04], [0.12, -0.3 * T], [0.02, -0.52 * T], [-0.12, -0.36 * T]], 0.2, { at: [0, 0, -0.08], mat: 'secondary', bevel: 0.04, panel: 0 });
            for (const z of [-0.02, -0.14]) b.tube([[0.03, -0.4 * T, z], [0.03, -0.78 * T, z], [-0.05, -0.9 * T, z], [-0.05, -1.34 * T, z]], 0.018, { mat: 'glow', bias: -1.7, smooth: false, seg: 4, panel: 0 });
          });
        });
      }

      if (p.burner) {
        // Burning slot across the upper outer corner, wrapping round the end.
        b.group({ at: [1.06, 0.42, 0.53], rot: [-32, 10, 6] }, () => {
          b.prism([[-0.34, -0.12], [0.2, -0.12], [0.36, 0.06], [0.24, 0.15], [-0.24, 0.13]], 0.1, { mat: 'dark', bevel: 0.02, panel: 0 });
          b.prism([[-0.26, -0.075], [0.17, -0.075], [0.29, 0.05], [0.21, 0.1], [-0.19, 0.085]], 0.15, { mat: 'glow', bevel: 0.02, panel: 0 });
          b.flare({ at: [0.05, 0.02, 0.12], r: 0.62 });
        });
        b.group({ at: [1.35, 0.41, -0.02], rot: [0, 0, -42] }, () => {
          b.prism([[-0.34, -0.12], [0.34, -0.12], [0.38, 0.02], [0.28, 0.13], [-0.28, 0.13], [-0.38, 0.02]], 0.06, { axis: 'x', mat: 'dark', bevel: 0.015, panel: 0 });
          b.prism([[-0.27, -0.05], [0.27, -0.05], [0.24, 0.06], [-0.24, 0.06]], 0.1, { axis: 'x', mat: 'glow', bevel: 0.015, panel: 0 });
        });
        strip(b, [0.26, 0.035], { at: [0.9, 0.09, 0.625], rot: [0, 0, 7] });
        b.group({ at: [0.62, 0.26, -0.58], rot: [0, 180, 0] }, () => {
          b.box([0.58, 0.34, 0.1], { mat: 'frame', bevel: 0.03, panel: 0 });
          vent(b, [0.46, 0.22], { at: [0, 0, 0.05], glow: 'heat', slats: 3 });
        });
        b.flame({ at: [0.62, 0.26, -0.62], r: 0.18, len: 1.1 });
      }

      // Crown hatch over three launch tubes. It opens in combat, and the muzzles wait for it.
      if (p.lasers) {
        b.box([0.7, 0.06, 0.64], { at: [0.66, 0.59, -0.04], rot: [0, 0, 7], mat: 'dark', bevel: 0.02, panel: 0 });
        for (let i = 0; i < 3; i++) b.group({ at: [0.46 + i * 0.2, 0.57 + i * 0.025, 0.1 - i * 0.12], rot: [-40 - i * 3, 36 + i * 24, 0] }, () => {
          b.pipe(0.08, 0.055, 0.16, { axis: 'z', at: [0, 0, 0.02], seg: 8, mat: 'steel', panel: 0 });
          b.cyl(0.055, 0.05, { axis: 'z', at: [0, 0, 0.03], seg: 8, mat: 'energy', panel: 0 });
          b.muzzle({ at: [0, 0, 0.26], shot: 'homing', rate: 1.5, delay: i * 0.14, size: 0.85 });
        });
      }
      for (const s of [1, -1]) b.cyl(0.045, 0.74, { axis: 'x', at: [0.66, 0.61, -0.04 + s * 0.36], rot: [0, 0, 7], mat: 'joint', seg: 8, panel: 0 });
      for (const s of [1, -1]) b.joint(s > 0 ? 'hatch' : 'hatchRear', { at: [0.66, 0.63, -0.04 + s * 0.36], rot: [0, 0, 7], axis: [s, 0, 0], min: 0, max: 160, rest: 0, deploy: p.lasers ? 148 : 0, hidden: s < 0, label: 'Crown hatch', ...(s < 0 ? { follow: ['hatch', 1] as [string, number] } : {}) }, () => {
        b.prism([[-0.36, 0.03], [-0.42, -0.2], [-0.3, -0.355], [0.36, -0.355], [0.46, -0.2], [0.38, 0.03]], 0.09, { axis: 'y', scale: [1, 1, s], mat: 'tertiary', bevel: 0.03, panel: 0.5 });
        b.prism([[-0.24, -0.06], [-0.24, -0.27], [0.26, -0.27], [0.3, -0.06]], 0.13, { axis: 'y', scale: [1, 1, s], mat: 'white', bevel: 0.025, panel: 0 });
      });

      // Plain plates give the markings a quiet ground. The bias keeps them readable in the prow's shadow.
      for (const z of [0.545, -0.545]) b.prism([[0.42, -0.1], [0.96, -0.08], [0.98, -0.34], [0.82, -0.56], [0.56, -0.58], [0.4, -0.4]], 0.05, { at: [0, 0, z], mat: 'secondary', bias: 0.5, bevel: 0.015, panel: 0 });
      b.decal('emblem', [0.42, 0.42], { at: [0.69, -0.32, 0.576], mat: 'white', bias: 2 });
      b.decal('number', [0.42, 0.42], { at: [0.69, -0.32, -0.576], rot: [0, 180, 0], mat: 'white', bias: 2 });
    });
  },
});
