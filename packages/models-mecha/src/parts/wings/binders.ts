import { choice, definePart, hub, nozzle, range, strip, toggle, vent } from '#engine';

export const binderWing = definePart({
  id: 'wing.binders',
  kind: 'wing',
  name: 'LONG BINDERS',
  blurb: 'Folded slabs as tall as the machine. They open like a coat in the wind and burn from the hem.',
  tags: ['fenrir', 'ravager'],
  stats: { mass: 6, thrust: 40, mobility: 6 },
  params: {
    count: range('Slabs', 1, 3, 2, 1),
    length: range('Length', 1.6, 4.6, 3.1),
    width: range('Width', 0.6, 1.6, 1),
    fan: range('Fan', 6, 40, 18, 1),
    tip: choice('Tip', ['blade', 'slab', 'forked'], 'blade'),
    burners: toggle('Hem burners', true),
    seams: toggle('Lit seams', true),
  },
  build(b, p) {
    const L = p.length, w = p.width;
    b.joint('wingYaw', { axis: 'y', min: -30, max: 80, rest: 14, deploy: 4, sway: [1, 0.14, 0], label: 'Binder sweep' }, () => {
      hub(b, 0.2, 0.44, { cap: 'gold', rot: [0, 90, 0] });
      b.box([0.5, 0.2, 0.22], { at: [0.2, 0, 0], mat: 'joint', bevel: 0.05, panel: 0 });
      for (let i = 0; i < p.count; i++) {
        const s = 1 - i * 0.16;
        // Hanging at rest, spread wide in combat.
        b.joint(`binder${i}`, { at: [0.36, 0, -0.08 - i * 0.22], axis: 'z', min: -40, max: 170, rest: 13 + i * p.fan * 0.5, deploy: 38 + i * p.fan * 1.7, sway: [1.2, 0.2, i * 0.18], label: `Binder ${i + 1}` }, () => {
          b.cyl(0.15, 0.3, { axis: 'z', mat: 'secondary', seg: 12, bevel: 0.03, panel: 0 });
          b.group({ rot: [10, 0, 0] }, () => {
            const l = L * s, end = p.tip === 'slab' ? [[0.3 * w, -l], [-0.16 * w, -l * 0.96]] as const : p.tip === 'forked' ? [[0.26 * w, -l], [0.08 * w, -l * 0.8], [-0.12 * w, -l * 0.93]] as const : [[0.2 * w, -l], [-0.1 * w, -l * 0.8]] as const;
            // Upstroke above the hinge, then the long blade below.
            b.prism([[-0.14 * w, 0.2], [0.06 * w, 0.72 * s], [0.24 * w, 0.62 * s], [0.42 * w, -0.1], [0.44 * w, -l * 0.55], ...end, [-0.26 * w, -l * 0.5], [-0.24 * w, -0.14]], 0.15, { mat: 'primary', bevel: 0.055 });
            b.prism([[-0.02, 0.1], [0.2 * w, 0.14], [0.26 * w, -l * 0.3], [0.12 * w, -l * 0.62], [-0.1 * w, -l * 0.34]], 0.22, { mat: i % 2 ? 'tertiary' : 'secondary', bevel: 0.04, panel: 0.8 });
            if (p.seams) for (const z of [-0.12, 0.12]) b.box([0.035, l * 0.34, 0.02], { at: [0.33 * w, -l * 0.36, z * 0.66], mat: 'glow', bevel: 0, panel: 0 });
            strip(b, [0.2 * w, 0.03], { at: [0.08 * w, -l * 0.1, -0.115], rot: [0, 180, 0] });
            b.prism([[0.42 * w, -l * 0.2], [0.52 * w, -l * 0.34], [0.46 * w, -l * 0.62], [0.36 * w, -l * 0.6]], 0.07, { mat: 'steel', bevel: 0.02, panel: 0 });
            if (p.burners) {
              vent(b, [0.24 * w, 0.4], { at: [0.06 * w, -l * 0.46, -0.115], rot: [0, 180, 0], slats: 4, glow: 'heat' });
              nozzle(b, 0.12 * w, 0.24, { at: [0.08 * w, -l * 0.56, -0.16], rot: [-62, 0, 0], flame: 1.3, seg: 10 });
            }
          });
        });
      }
    });
  },
});
