import { bolts, choice, definePart, hose, range, vent } from '#engine';

export const stacksPack = definePart({
  id: 'backpack.stacks',
  kind: 'backpack',
  name: 'HELLSTACK',
  blurb: 'Two chimneys straight out of the furnace. When they glow, stand somewhere else.',
  tags: ['ravager', 'vulture', 'goliath'],
  stats: { mass: 7, output: 60, thrust: 30, armor: 4 },
  params: {
    stacks: range('Stacks', 1, 4, 2, 1),
    height: range('Stack height', 0.6, 2, 1.1),
    rake: range('Rake', 0, 45, 20, 1),
    draught: range('Draught', 0, 2, 1),
    cap: choice('Stack cap', ['cut', 'crown', 'plain'], 'crown'),
  },
  build(b, p) {
    const n = p.stacks, H = 1.7 * p.height;
    // Boiler: a slab with a grate.
    b.loft([[-0.5, -0.4], [-0.3, -0.5], [0.3, -0.5], [0.5, -0.4], [0.42, 0.5], [-0.42, 0.5]], [[-0.7, 0.8, 0.5, 0, -0.2], [-0.4, 1.16, 0.74, 0, -0.26], [0.34, 1.24, 0.78, 0, -0.28], [0.6, 0.9, 0.56, 0, -0.24]], { mat: 'primary' });
    b.box([1.34, 0.12, 0.74], { at: [0, 0.02, -0.28], mat: 'secondary', bevel: 0.03, panel: 0 });
    b.box([0.66, 0.44, 0.1], { at: [0, -0.28, -0.63], mat: 'dark', bevel: 0.03, panel: 0 });
    vent(b, [0.56, 0.34], { at: [0, -0.28, -0.69], rot: [0, 180, 0], slats: 4, glow: 'heat' });
    bolts(b, [[-0.4, 0.2], [0.4, 0.2], [-0.4, 0.44], [0.4, 0.44]], 0.035, { at: [0, 0, -0.66], rot: [0, 180, 0] });
    b.flame({ at: [0, -0.62, -0.42], rot: [-60, 0, 0], r: 0.2, len: 2.2, color: 'heat' });
    for (let i = 0; i < n; i++) {
      const f = n > 1 ? i / (n - 1) - 0.5 : 0, x = f * (0.62 + n * 0.12);
      b.group({ at: [x, 0.5, -0.3], rot: [-p.rake, 0, -f * 16] }, () => {
        b.cyl(0.21, 0.26, { at: [0, 0.02, 0], mat: 'joint', seg: 12, bevel: 0.04, panel: 0 });
        b.pipe(0.165, 0.12, H, { at: [0, H / 2, 0], mat: 'frame', seg: 14, panel: 0 });
        // Slotted jacket: the glow shows through the holes.
        b.cyl(0.13, H * 0.9, { at: [0, H * 0.46, 0], mat: 'heat', seg: 10, panel: 0, bias: -0.6 });
        b.radial(6, () => b.box([0.09, H * 0.62, 0.05], { at: [0, H * 0.5, 0.17], mat: 'primary', bevel: 0.015, panel: 0 }));
        for (const t of [0.18, 0.5, 0.82]) b.torus(0.185, 0.03, { at: [0, H * t, 0], mat: t === 0.5 ? 'tertiary' : 'steel', seg: 14, tube: 5, panel: 0 });
        if (p.cap === 'crown') b.radial(5, () => b.prism([[-0.07, -0.08], [0.07, -0.08], [0.05, 0.1], [0, 0.24], [-0.05, 0.1]], 0.04, { at: [0, H, 0.175], rot: [10, 0, 0], mat: 'secondary', bevel: 0.01, panel: 0 }));
        if (p.cap === 'cut') b.pipe(0.2, 0.13, 0.22, { at: [0, H, 0], rot: [24, 0, 0], mat: 'secondary', seg: 14, panel: 0 });
        b.torus(0.13, 0.03, { at: [0, H - 0.02, 0], mat: 'heat', seg: 14, tube: 4, panel: 0 });
        if (p.draught > 0.05) {
          b.flame({ at: [0, H - 0.05, 0], rot: [90, 0, 0], r: 0.14, len: 1.5 * p.draught, color: 'heat', always: true });
          b.motes({ at: [0, H + 0.8 * p.draught, 0], r: 0.7 * p.draught, n: 14, color: 'heat', rise: 1.4 });
        }
      });
    }
    b.mirror((s) => {
      hose(b, [0.5, -0.4, -0.3], [0.3, 0.5, -0.5], [0.3, 0.1, -0.24], 0.06, 'dark');
      b.prism([[-0.3, 0.4], [0.2, 0.46], [0.26, 0.0], [0.0, -0.6], [-0.24, -0.2]], 0.1, { axis: 'x', at: [0.62, 0, -0.26], rot: [0, 0, 6], mat: 'tertiary', bevel: 0.03, panel: 0 });
      b.socket(`wing.${s}`, { at: [0.6, 0.28, -0.4], accepts: 'wing', label: `Wing ${s}` });
    });
  },
});
