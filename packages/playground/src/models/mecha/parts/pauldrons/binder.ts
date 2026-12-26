import { PROFILE, definePart, hub, nozzle, range, strip, toggle } from '#engine';

export const binderPauldron = definePart({
  id: 'pauldron.binder',
  kind: 'pauldron',
  name: 'CATHEDRAL BINDER',
  blurb: 'Shoulder fin taller than most walkers. Verniers down one edge, homing lasers under the crown.',
  tags: ['seraph', 'bastion'],
  stats: { mass: 6, armor: 10, thrust: 28, mobility: 6, firepower: 20 },
  params: {
    height: range('Height', 0.7, 1.7, 1.1),
    keel: range('Keel', 0.4, 1.8, 1),
    verniers: range('Verniers', 0, 5, 3),
    toe: range('Toe', -30, 70, 24, 1),
    blade: toggle('Edge light', true),
    lasers: toggle('Homing lasers', true),
  },
  build(b, p) {
    const H = p.height, K = p.keel;
    // Shoulder cap: dark core, pale plate over the crown.
    b.loft(PROFILE.oct, [[-0.12, 0.7, 0.6], [0.24, 0.86, 0.72], [0.62, 0.6, 0.5]], { axis: 'x', mat: 'secondary', panel: 0.8 });
    b.prism([[-0.16, 0.2], [0.5, 0.22], [0.42, 0.36], [0.1, 0.46], [-0.12, 0.4]], 0.6, { mat: 'primary', bevel: 0.06, panel: 0 });
    b.prism([[0.0, 0.3], [0.36, 0.28], [0.3, 0.42], [0.08, 0.48]], 0.3, { mat: 'white', bevel: 0.03, panel: 0 });
    b.joint('binderRoll', { at: [0.62, 0.1, 0], axis: 'z', min: -40, max: 70, rest: -6, deploy: -22, sway: [1.2, 0.19, 0.2], label: 'Binder tilt' }, () => {
      hub(b, 0.22, 0.4, { cap: 'gold' });
      b.joint('binderYaw', { at: [0.2, 0, -0.06], axis: 'y', min: -90, max: 90, rest: p.toe, deploy: 6, label: 'Binder toe' }, () => {
        // Main fin: tall kite with a hooked crown.
        const crown = 2.35 * H, heel = -1.35 * K;
        b.prism([[-0.12, -0.35], [0.12, heel], [0.4, heel * 0.72], [0.62, 0.0], [0.66, crown * 0.5], [0.94, crown * 0.86], [0.84, crown], [0.44, crown * 0.78], [0.08, crown * 0.34], [-0.1, 0.3]], 0.32, { mat: 'primary', bevel: 0.09 });
        b.prism([[0.04, -0.28], [0.18, heel * 0.72], [0.38, heel * 0.42], [0.5, 0.16], [0.5, crown * 0.42], [0.2, crown * 0.3], [0.06, 0.2]], 0.42, { mat: 'secondary', bevel: 0.05 });
        b.prism([[0.46, crown * 0.6], [0.68, crown * 0.64], [0.86, crown * 0.87], [0.8, crown * 0.93], [0.54, crown * 0.77]], 0.38, { mat: 'white', bevel: 0.04, panel: 0 });
        b.prism([[0.1, heel * 1.0], [0.38, heel * 0.74], [0.42, heel * 0.6], [0.16, heel * 0.72]], 0.37, { mat: 'tertiary', bevel: 0.03, panel: 0 });
        b.decal('emblem', [0.36, 0.36], { at: [0.28, 0.18, 0.215], mat: 'white' });
        b.decal('number', [0.36, 0.36], { at: [0.28, 0.18, -0.215], rot: [0, 180, 0], mat: 'white' });
        if (p.blade) for (const z of [1, -1]) {
          strip(b, [0.03, crown * 0.34], { at: [0.535, crown * 0.24, z * 0.162], bias: -0.6 });
          strip(b, [0.022, 0.42], { at: [0.33, crown * 0.3, z * 0.212], rot: [0, 0, -40], bias: -1.4 });
        }
        // Launch slots, stacked like gills under the crown.
        if (p.lasers) for (let i = 0; i < 3; i++) b.group({ at: [0.4 + i * 0.02, crown * (0.47 + i * 0.05), 0], rot: [0, 0, 24] }, () => {
          b.box([0.34, 0.085, 0.37], { mat: 'dark', bevel: 0.015, panel: 0 });
          b.box([0.27, 0.04, 0.4], { mat: 'energy', bevel: 0.01, panel: 0 });
          b.muzzle({ at: [0, 0, 0.3], rot: [-44 - i * 8, 14 + i * 24, 0], shot: 'homing', rate: 1.5, delay: i * 0.14, size: 0.85 });
        });
        // Verniers down the outer edge on stub pylons, blowing out and back.
        for (let i = 0; i < p.verniers; i++) {
          const y = crown * 0.42 - i * 0.44;
          b.box([0.24, 0.17, 0.2], { at: [0.62, y, -0.08], rot: [0, -58, 0], mat: 'frame', bevel: 0.03, panel: 0 });
          nozzle(b, 0.17, 0.32, { at: [0.68, y, -0.12], rot: [0, -58, 0], flame: 1.1, petals: 4 });
        }
        b.box([0.3, 0.34, 0.42], { at: [0.02, 0, 0], mat: 'joint', panel: 0 });
      });
    });
  },
});
