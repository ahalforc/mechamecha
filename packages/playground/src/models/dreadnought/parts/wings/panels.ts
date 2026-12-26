import { definePart, hub, piston, range, vent } from '#engine';

export const panels = definePart({
  id: 'wing.panels',
  kind: 'wing',
  name: 'CONCERTINA RADIATOR',
  blurb: 'Packs flat for a fight, opens like a fan when the reactor starts to sweat.',
  tags: ['industrial'],
  stats: { mass: 14, cooling: 70, power: 8 },
  params: { panels: range('Panels', 2, 7, 4), width: range('Panel width', 0.6, 2, 1.15), chord: range('Chord', 1, 5, 2.8), fold: range('Stowed fold', 20, 82, 56, 1), pitch: range('Pitch', -60, 60, 0, 1) },
  build(b, p) {
    const W = p.width, C = p.chord;
    hub(b, 0.24, C * 0.5, { rot: [0, 90, 0], at: [0.1, 0, 0] });
    b.joint('pitch', { at: [0.2, 0, 0], axis: 'x', min: -90, max: 90, rest: p.pitch, sway: [2, 0.05, 0], label: 'Pitch' }, () => {
      b.box([0.3, 0.26, C * 0.7], { at: [0.05, 0, 0], mat: 'frame', bevel: 0.05, panel: 0 });
      // Alternate hinges so the stack zigzags. Stowed in cruise, flat when deployed.
      const leaf = (i: number): void => {
        if (i >= p.panels) { b.box([0.14, 0.2, C * 0.96], { at: [0.05, 0, 0], mat: 'hazard', bevel: 0.03, panel: 0 }); b.flare({ at: [0.16, 0, C * 0.44], r: 0.3, color: 'hazard', blink: 0.7 }); return; }
        const first = i === 0, dir = i % 2 ? -1 : 1, a = first ? p.fold : p.fold * 2 * dir;
        b.joint(`leaf${i + 1}`, { at: first ? [0.2, 0, 0] : [W, 0, 0], axis: 'z', min: -170, max: 170, rest: a, deploy: first ? 6 : 12 * dir, label: `Leaf ${i + 1}`, hidden: i > 0 }, () => {
          b.cyl(0.075, C * 0.92, { axis: 'z', seg: 8, mat: 'joint', panel: 0 });
          b.box([W * 0.92, 0.07, C], { at: [W / 2, 0, 0], mat: i % 2 ? 'secondary' : 'primary', bevel: 0.015, panel: 1.2 });
          for (const s of [1, -1]) {
            b.box([W * 0.8, 0.03, C * 0.88], { at: [W / 2, s * 0.045, 0], mat: 'dark', bevel: 0, panel: 0 });
            const n = Math.max(3, Math.round(C * 2.4));
            b.row(n, [0, 0, (C * 0.86) / n], () => b.box([W * 0.76, 0.035, 0.07], { at: [W / 2, s * 0.06, 0], mat: 'white', bevel: 0, panel: 0 }));
            b.box([0.04, 0.05, C * 0.84], { at: [W / 2, s * 0.07, 0], mat: 'heat', bias: -2.2, bevel: 0, panel: 0 });
          }
          for (const s of [1, -1]) b.box([W, 0.12, 0.08], { at: [W / 2, 0, s * C * 0.48], mat: 'joint', bevel: 0, panel: 0 });
          leaf(i + 1);
        });
      };
      leaf(0);
      vent(b, [C * 0.5, 0.2], { at: [0.05, 0.14, 0], rot: [-90, 90, 0], slats: 2 });
    });
    piston(b, [0.02, -0.4, C * 0.2], [0.24, -0.08, C * 0.2], 0.06);
    piston(b, [0.02, -0.4, -C * 0.2], [0.24, -0.08, -C * 0.2], 0.06);
  },
});
