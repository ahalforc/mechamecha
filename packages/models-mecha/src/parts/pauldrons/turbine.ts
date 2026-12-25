import { definePart, hub, nozzle, range, toggle, vent } from '#engine';
import { shell } from '../arms/_shapes.ts';

export const turbinePauldron = definePart({
  id: 'pauldron.turbine',
  kind: 'pauldron',
  name: 'TYPHOON',
  blurb: 'Ducted fan where the shoulder plate used to be. Never stops screaming.',
  tags: ['vulture', 'bastion'],
  stats: { mass: 5, armor: 6, thrust: 30, mobility: 6 },
  params: {
    radius: range('Fan radius', 0.45, 1.05, 0.68),
    blades: range('Blades', 3, 14, 9),
    toe: range('Toe out', -20, 60, 22, 1),
    saddle: toggle('Armour saddle', true),
    burner: toggle('Afterburner', true),
  },
  build(b, p) {
    const R = p.radius;
    hub(b, 0.24, 0.5, { at: [0.26, 0.06, 0], cap: 'gold' });
    b.joint('gimbal', { at: [0.34 + R * 0.92, 0.12, 0], axis: 'x', min: -75, max: 75, rest: 0, deploy: -14, sway: [2, 0.23, 0], label: 'Fan gimbal' }, () => {
      b.group({ rot: [0, p.toe, 0] }, () => {
        // Cowl, dark throat, back plate.
        b.lathe([[R * 0.84, 0.4], [R * 0.96, 0.44], [R * 1.08, 0.28], [R * 1.1, -0.1], [R * 0.86, -0.46], [R * 0.76, -0.46], [R * 0.84, 0]], { axis: 'z', seg: 20, closed: true, mat: 'primary' });
        b.torus(R * 0.93, 0.05, { axis: 'z', at: [0, 0, 0.42], seg: 24, tube: 5, mat: 'gold', panel: 0 });
        b.lathe([[R * 1.13, 0.1], [R * 1.13, -0.08], [R * 1.06, -0.08], [R * 1.06, 0.1]], { axis: 'z', seg: 20, closed: true, mat: 'hazard', panel: 0 });
        b.cyl(R * 0.84, 0.06, { axis: 'z', at: [0, 0, -0.1], seg: 18, mat: 'dark', panel: 0 });
        b.radial(6, () => b.box([0.06, R * 0.8, 0.08], { at: [0, R * 0.42, -0.04], rot: [0, 30, 0], mat: 'frame', bevel: 0.01, panel: 0 }), { axis: 'z' });
        b.joint('fan', { at: [0, 0, 0.24], axis: 'z', spin: -260, fireSpin: -700, hidden: true }, () => {
          b.radial(p.blades, (i) => {
            const w = Math.min(0.42, 2.1 / p.blades) * R;
            b.blade([[R * 0.14, -w * 0.4, w * 0.4, 0.05], [R * 0.5, -w * 0.7, w * 0.6, 0.045], [R * 0.8, -w * 0.9, w * 0.5, 0.03]], { rot: [0, 34, 0], mat: i % 3 === 0 ? 'white' : 'steel', bias: 1.6, panel: 0 });
          }, { axis: 'z' });
          b.lathe([[R * 0.24, -0.1], [R * 0.24, 0.02], [R * 0.17, 0.16], [0.003, 0.28]], { axis: 'z', seg: 12, mat: 'tertiary', bias: 1, panel: 0 });
        });
        if (p.burner) nozzle(b, R * 0.52, 0.42, { at: [0, 0, -0.36], flame: 2.2, petals: 8, mat: 'joint' });
        else vent(b, [R, R], { at: [0, 0, -0.46], rot: [0, 180, 0] });
        if (p.saddle) {
          // Curved plate over the top, split by a dorsal strake.
          shell(b, (u, v) => { const a = 0.35 + u * 2.3 + (v - 0.5) * 0.24, r = R * 1.2 + 0.05 * Math.sin(u * Math.PI); return [Math.cos(a) * r, Math.sin(a) * r, 0.36 - v * 0.86]; }, 0.09, { mat: 'secondary', nu: 9, nv: 3 });
          b.prism([[0.3, R * 1.18], [0.04, R * 1.5], [-0.72, R * 1.78], [-0.52, R * 1.16]], 0.1, { axis: 'x', mat: 'primary', bevel: 0.03 });
          for (const s of [1, -1]) b.decal('emblem', [R * 0.36, R * 0.36], { at: [0.054 * s, R * 1.44, -0.36], rot: [0, 90 * s, 0], mat: 'white' });
          b.decal('number', [R * 0.52, 0.34], { at: [R * 1.27, 0.14, -0.06], rot: [0, 90, 0], mat: 'white' });
        }
      });
    });
  },
});
