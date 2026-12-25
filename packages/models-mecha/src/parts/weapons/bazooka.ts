import { choice, definePart, lens, range, toggle } from '#engine';
import { grip, sample } from './_kit.ts';

export const bazooka = definePart({
  id: 'weapon.bazooka',
  kind: 'weapon',
  name: 'STOVEPIPE',
  blurb: 'Sewer main, garage door motor, six stolen warheads.',
  tags: ['vulture', 'bastion', 'gun'],
  stats: { mass: 9, firepower: 47, heat: 6, mobility: -4 },
  params: {
    length: range('Tube length', 1.4, 4, 2.5),
    bore: range('Bore', 0.7, 1.5, 1),
    rounds: range('Drum rounds', 3, 8, 6),
    tail: range('Back-blast', 0.4, 1.6, 1),
    warhead: choice('Loaded round', ['finned', 'bulb', 'none'], 'bulb'),
    sight: toggle('Bolted-on sight', true),
  },
  build(b, p) {
    const R = 0.27 * p.bore, y0 = -0.3 - R, L = p.length;
    grip(b, -0.4, 0.44, { mat: 'frame', band: 'hazard', n: 4 });
    for (const z of [-0.42, 0.46]) b.box([0.12, 0.46, 0.13], { at: [0, -0.18, z], mat: 'joint', bevel: 0.03, panel: 0 });
    b.group({ at: [0, y0, 0] }, () => {
      const tail = 0.7 + p.tail * 0.7;
      // Tube, wrapped in mismatched sleeves.
      b.cyl(R, L + tail, { axis: 'z', at: [0, 0, (L - tail) / 2], mat: 'tertiary', seg: 12 });
      b.cyl(R * 1.18, 0.8, { axis: 'z', at: [0, 0, 0.05], mat: 'primary', seg: 12, bevel: 0.04 });
      b.cyl(R * 1.24, 0.12, { axis: 'z', at: [0, 0, 0.62], mat: 'hazard', seg: 12, bevel: 0.02, panel: 0 });
      b.cyl(R * 1.24, 0.12, { axis: 'z', at: [0, 0, 0.84], mat: 'hazard', seg: 12, bevel: 0.02, panel: 0 });
      b.cyl(R * 1.12, 0.5, { axis: 'z', at: [0, 0, L * 0.62], mat: 'secondary', seg: 8, bevel: 0.03 });
      b.decal('name', [0.7, 0.24], { at: [R * 1.01, 0.02, L * 0.62 - 0.62], rot: [0, 90, 0], mat: 'white' });
      // Blast bell.
      b.lathe([[R * 0.7, -tail + 0.1], [R * 1.05, -tail + 0.06], [R * 1.75, -tail - 0.42 * p.tail], [R * 1.6, -tail - 0.42 * p.tail], [R * 0.7, -tail - 0.02]], { axis: 'z', seg: 12, mat: 'joint', panel: 0 });
      b.cyl(R * 0.72, 0.03, { axis: 'z', at: [0, 0, -tail - 0.05], mat: 'heat', bias: -2, seg: 10, panel: 0 });
      // Muzzle collar.
      b.pipe(R * 1.35, R * 0.98, 0.34, { axis: 'z', at: [0, 0, L], mat: 'primary', seg: 12, flare: 1.12 });
      b.cyl(R * 0.96, 0.02, { axis: 'z', at: [0, 0, L + 0.1], mat: 'dark', seg: 12, panel: 0 });
      b.joint('round', { slide: 'z', min: -1.4, max: 0.4, rest: 0, recoil: -1, hidden: true }, () => {
        if (p.warhead === 'bulb') {
          b.lathe([[R * 0.45, L + 0.05], [R * 0.6, L + 0.2], [R * 1.12, L + 0.42], [R * 1.05, L + 0.62], [R * 0.5, L + 0.95], [0.02, L + 1.05]], { axis: 'z', seg: 12, mat: 'hazard', panel: 0 });
          b.cyl(R * 1.16, 0.07, { axis: 'z', at: [0, 0, L + 0.44], mat: 'white', seg: 12, panel: 0 });
        }
        if (p.warhead === 'finned') {
          b.lathe([[R * 0.6, L], [R * 0.62, L + 0.4], [R * 0.4, L + 0.72], [0.02, L + 0.95]], { axis: 'z', seg: 10, mat: 'white', panel: 0 });
          b.radial(4, () => b.prism([[L + 0.18, R * 0.5], [L + 0.24, R * 1.3], [L + 0.36, R * 1.3], [L + 0.6, R * 0.5]], 0.05, { axis: 'x', mat: 'hazard', bevel: 0.01, panel: 0 }), { axis: 'z', start: 45 });
        }
      });
      b.muzzle({ at: [0, 0, L + 0.5], shot: 'missile', rate: 1.1, size: 2 });
      // Revolver drum on the outside, rocket tips showing.
      b.group({ at: [R + 0.36, 0.02, 0.24] }, () => {
        b.box([0.34, 0.24, 0.4], { at: [-0.28, 0, 0], mat: 'frame', bevel: 0.04, panel: 0 });
        b.joint('drum', { axis: 'z', fireSpin: 70, label: 'Drum' }, () => {
          b.cyl(0.4, 0.5, { axis: 'z', at: [0, 0, 0], mat: 'secondary', seg: 14, bevel: 0.05 });
          b.cyl(0.42, 0.08, { axis: 'z', at: [0, 0, 0.12], mat: 'steel', seg: 14, panel: 0 });
          b.radial(p.rounds, () => {
            const r = Math.min(0.12, 0.78 / p.rounds);
            b.cyl(r, 0.2, { axis: 'z', at: [0, 0.25, 0.32], mat: 'white', seg: 7, panel: 0 });
            b.cyl(r, 0.18, { axis: 'z', at: [0, 0.25, 0.5], r2: 0.02, mat: 'hazard', seg: 7, panel: 0 });
          }, { axis: 'z' });
          b.cyl(0.09, 0.62, { axis: 'z', at: [0, 0, 0.06], mat: 'gold', seg: 6, panel: 0 });
        });
      });
      if (p.sight) {
        b.group({ at: [-R - 0.12, 0.2, 0.9] }, () => {
          b.box([0.2, 0.26, 0.46], { mat: 'frame', bevel: 0.04, panel: 0 });
          lens(b, 0.1, { at: [0, 0.02, 0.26], color: 'glow' });
          b.box([0.24, 0.05, 0.4], { at: [0, 0.16, 0.06], mat: 'primary', bevel: 0.01, panel: 0 });
        });
      }
      for (const s of sample(1, (t) => t)) b.tube([[0, R, -0.5 - s * 0.16], [R + 0.16, R * 0.6, -0.5 - s * 0.2], [R + 0.3, 0.1, -0.1]], 0.035, { mat: s ? 'hazard' : 'dark', seg: 5 });
    });
  },
});
