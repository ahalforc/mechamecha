import { definePart, hub, nozzle, range, strip, toggle } from '#engine';

export const boosterHip = definePart({
  id: 'hip.booster',
  kind: 'hip',
  name: 'SADDLE JET',
  blurb: 'Sidestep engine. Keeps the pilot\'s breakfast on its toes.',
  tags: ['bastion', 'vulture', 'seraph'],
  stats: { mass: 3, thrust: 28, mobility: 6 },
  params: {
    length: range('Length', 0.7, 1.6, 1.1),
    girth: range('Girth', 0.7, 1.6, 1.25),
    pitch: range('Pitch', -70, 20, -34, 1),
    fin: toggle('Outrigger fin', true),
  },
  build(b, p) {
    const r = 0.27 * p.girth, L = p.length;
    b.box([0.4, 0.2, 0.26], { at: [0.16, -0.02, 0], mat: 'joint', bevel: 0.04, panel: 0 });
    b.joint('saddle', { at: [0.36 + r * 0.6, -0.1, 0], axis: 'x', min: -110, max: 60, rest: p.pitch, deploy: p.pitch - 26, sway: [1.6, 0.27, 0], label: 'Jet pitch' }, () => {
      hub(b, 0.16, 0.36, { cap: 'gold' });
      b.group({ at: [r * 0.4, -0.14, 0] }, () => {
        // Nose cone and intake ring ahead, bell behind.
        b.lathe([[0.02, 0.74 * L + 0.12], [r * 0.5, 0.62 * L + 0.04], [r * 0.62, 0.5 * L], [r * 0.6, 0.4 * L]], { axis: 'z', seg: 12, mat: 'white', panel: 0 });
        b.lathe([[r * 0.7, 0.5 * L], [r * 1.0, 0.44 * L], [r * 1.12, 0.1 * L], [r * 1.04, -0.36 * L], [r * 0.8, -0.5 * L]], { axis: 'z', seg: 14, mat: 'primary' });
        b.cyl(r * 0.9, 0.05, { axis: 'z', at: [0, 0, 0.45 * L], seg: 14, mat: 'dark', panel: 0 });
        b.cyl(r * 1.17, 0.16 * L, { axis: 'z', at: [0, 0, -0.1 * L], seg: 14, mat: 'secondary', bevel: 0.03, panel: 0 });
        b.torus(r * 1.02, 0.035, { axis: 'z', at: [0, 0, 0.42 * L], seg: 16, tube: 4, mat: 'gold', panel: 0 });
        nozzle(b, r * 1.02, 0.46, { at: [0, 0, -0.42 * L], flame: 2.1, petals: 8 });
        strip(b, [0.04, 0.34 * L], { at: [r * 1.12, 0.02, 0.18 * L], rot: [90, 90, 0] });
        if (p.fin) {
          b.prism([[0.26 * L, r * 0.9], [-0.2 * L, r * 0.96], [-0.78 * L, r + 0.52], [-0.62 * L, r + 0.6], [-0.1 * L, r + 0.3]], 0.08, { axis: 'x', rot: [0, 0, -56], mat: 'tertiary', bevel: 0.025 });
          b.prism([[0.2 * L, r * 0.9], [-0.24 * L, r * 0.96], [-0.6 * L, r + 0.34], [-0.44 * L, r + 0.4]], 0.07, { axis: 'x', rot: [0, 0, -150], mat: 'secondary', bevel: 0.02 });
        }
      });
    });
  },
});
