import { definePart, hub, piston, range, toggle } from '#engine';

export const dish = definePart({
  id: 'crest.dish',
  kind: 'crest',
  name: 'SIDE DISH',
  blurb: 'Tracking radar on a gimbal. Sweeps, stops, stares, sweeps again.',
  tags: ['vulture', 'bastion'],
  stats: { mass: 1.2, sensors: 26, power: -4 },
  params: {
    radius: range('Dish radius', 0.2, 0.8, 0.44),
    arm: range('Arm reach', 0, 1, 0.4),
    petals: toggle('Missing petal', true),
    spin: toggle('Full rotation', false),
  },
  build(b, p) {
    const R = p.radius, x = 0.14 + p.arm * 0.4, y = 0.24 + p.arm * 0.36 + R * 0.35;
    hub(b, 0.12, 0.14, { at: [0.02, 0, 0] });
    b.tube([[0.04, 0, 0], [x * 0.8, 0.08, -0.04], [x, y - 0.12, -0.04]], 0.045, { mat: 'joint', panel: 0 });
    piston(b, [0.06, -0.08, 0.06], [x, y - 0.2, 0.02], 0.028);
    b.joint('scan', { at: [x, y, 0], axis: 'y', min: -180, max: 180, ...(p.spin ? { spin: 70 } : { sway: [46, 0.11, 0] as const }), label: 'Radar sweep' }, () => {
      b.cyl(0.07, 0.2, { at: [0, -0.06, 0], mat: 'frame', seg: 8, bevel: 0.02, panel: 0 });
      b.joint('tilt', { axis: 'x', min: -70, max: 40, rest: -14, deploy: 0, label: 'Radar tilt' }, () => {
        // Shallow bowl, built from ribs and separate petals so one can be missing.
        const n = 8;
        for (let i = 0; i < n; i++) {
          if (p.petals && i === 3) continue;
          b.group({ rot: [0, 0, (i * 360) / n] }, () => b.prism([[-R * 0.12, R * 0.2], [R * 0.12, R * 0.2], [R * 0.37, R * 0.92], [R * 0.26, R], [-R * 0.26, R], [-R * 0.37, R * 0.92]], 0.025, { at: [0, -R * 0.02, 0.06], rot: [20, 0, 0], mat: i % 2 ? 'white' : 'primary', bevel: 0.006, panel: 0 }));
        }
        b.cyl(R * 0.26, 0.1 + R * 0.1, { axis: 'z', at: [0, 0, 0.02 + R * 0.05], mat: 'secondary', seg: 10, bevel: 0.02, panel: 0 });
        b.radial(3, () => b.tube([[0, R * 0.62, 0.05 + R * 0.21], [0, 0.02, 0.12 + R * 0.9]], 0.014, { mat: 'steel', smooth: false, seg: 4, panel: 0 }), { axis: 'z', start: 75 });
        b.cyl(0.035, 0.12, { axis: 'z', at: [0, 0, 0.12 + R * 0.9], mat: 'gold', seg: 6, panel: 0 });
        b.box([0.04, 0.04, 0.04], { at: [0, 0, 0.2 + R * 0.9], mat: 'glow', bevel: 0, panel: 0 });
        b.box([0.16, 0.16, 0.16], { at: [0, 0, -0.1], mat: 'tertiary', bevel: 0.03, panel: 0 });
      });
    });
  },
});
