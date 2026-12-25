import { definePart, piston, range } from '#engine';

export const mines = definePart({
  id: 'silo.mines',
  kind: 'silo',
  name: 'GRAVEYARD RACK',
  blurb: 'Contact mines on rails. The last one out arms the rest.',
  tags: ['industrial', 'naval'],
  stats: { mass: 16, firepower: 28, defense: 12 },
  params: { lanes: range('Lanes', 1, 3, 2), mines: range('Mines per lane', 2, 6, 4), size: range('Mine size', 0.7, 1.3, 1), tip: range('Combat tilt', 0, 30, 14, 1) },
  build(b, p) {
    const r = 0.19 * p.size, s = r * 2.35, L = p.mines * s, w = p.lanes * s;
    b.box([w + 0.24, 0.14, L + 0.24], { at: [0, 0.02, 0], mat: 'secondary', bevel: 0.04, panel: 1.2 });
    b.decal('stripes', [w + 0.1, 0.12], { at: [0, 0.03, L / 2 + 0.125], mat: 'hazard' });
    b.joint('tilt', { at: [0, 0.12, L / 2], axis: 'x', min: 0, max: 35, deploy: p.tip, label: 'Rack tilt' }, () => {
      b.group({ at: [0, 0, -L / 2] }, () => {
        for (let i = 0; i <= p.lanes; i++) b.box([0.05, 0.1, L + 0.1], { at: [(i - p.lanes / 2) * s, 0.06, 0], mat: 'joint', bevel: 0.01, panel: 0 });
        b.row(p.mines + 1, [0, 0, s], () => b.box([w + 0.08, 0.05, 0.06], { at: [0, 0.03, 0], mat: 'frame', bevel: 0, panel: 0 }));
        // Prop frame as long as its distance to the hinge: turning by twice the tilt keeps its foot on the deck.
        b.joint('prop', { at: [0, 0.02, L * 0.04], axis: 'x', min: -80, max: 0, rest: 0, follow: ['tilt', -2], hidden: true }, () => {
          b.mirror(() => b.box([0.05, 0.05, L * 0.46], { at: [w * 0.4, 0, -L * 0.23], mat: 'steel', bevel: 0, panel: 0 }));
          b.box([w * 0.86, 0.06, 0.06], { at: [0, 0, -L * 0.46], mat: 'hazard', bevel: 0, panel: 0 });
        });
        b.row(p.mines, [0, 0, s], () => b.box([w, 0.07, r * 0.5], { at: [0, 0.055, 0], mat: 'frame', bevel: 0, panel: 0 }));
        for (let i = 0; i < p.lanes; i++) for (let j = 0; j < p.mines; j++) {
          b.joint(`mine${i}_${j}`, { at: [(i - (p.lanes - 1) / 2) * s, 0.06 + r * 0.72, (j - (p.mines - 1) / 2) * s], axis: [1, 0.3, 0], spin: 0, sway: [7, 0.13, b.rng()], hidden: true }, () => {
            b.sphere(r * 0.8, { mat: 'dark', bias: 2, seg: 9, rows: 6, crease: 20, panel: 0 });
            b.torus(r * 0.81, 0, { seg: 9, band: [0.02, r * 0.2], mat: (i + j) % 2 ? 'hazard' : 'gold', panel: 0 });
            b.radial(5, () => { b.cyl(r * 0.13, r * 0.36, { r2: r * 0.05, at: [0, r * 0.62, r * 0.62], rot: [45, 0, 0], mat: 'steel', seg: 4, panel: 0 }); });
            b.cyl(r * 0.13, r * 0.4, { r2: r * 0.05, at: [0, r * 0.95, 0], mat: 'steel', seg: 4, panel: 0 });
          });
        }
        b.row(p.lanes, [s, 0, 0], (i) => b.muzzle({ at: [0, 0.12 + r, L / 2 + r], rot: [-34, 0, 0], shot: 'pulse', rate: 0.5, delay: 0.2 + i * 0.7, size: 0.9, color: 'hazard' }));
      });
    });
    b.mirror(() => { piston(b, [w / 2 + 0.06, 0.05, -L * 0.3], [w / 2 + 0.06, 0.16, L * 0.1], 0.035); b.flare({ at: [w / 2 + 0.05, 0.2, -L / 2 - 0.05], r: 0.18, color: 'hazard', blink: 1.1 }); });
  },
});
