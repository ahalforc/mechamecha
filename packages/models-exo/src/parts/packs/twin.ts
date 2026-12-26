import { PROFILE, definePart, nozzle, range, strip, vent } from '#engine';

export const twinPack = definePart({
  id: 'pack.twin', kind: 'pack', name: 'TWIN LANTERNS', blurb: 'Two proper engines, for people who find wings a little vague.',
  tags: ['templar', 'warden', 'gryphon'], stats: { mass: 4, thrust: 58, mobility: -2, armor: 2 },
  params: { size: range('Size', 0.8, 1.4, 1), length: range('Length', 0.7, 1.6, 1.05), splay: range('Splay', 0, 30, 9, 1) },
  build(b, p) {
    b.group({ scale: p.size }, () => {
      b.box([0.7, 0.7, 0.3], { at: [0, 0.06, -0.14], mat: 'frame', bevel: 0.06, panel: 0 });
      b.box([0.3, 0.86, 0.2], { at: [0, 0.06, -0.32], mat: 'secondary', bevel: 0.05, panel: 0 });
      b.mirror((s) => b.group({ at: [0.46, 0.2, -0.34], rot: [0, 0, p.splay] }, () => {
        const l = p.length;
        b.loft(PROFILE.oct, [[0.62, 0.2, 0.22], [0.42, 0.42, 0.46], [-0.5 * l, 0.46, 0.5], [-0.8 * l, 0.34, 0.38]], { mat: 'primary', panel: 0.7 });
        for (const y of [0.2, -0.36 * l]) b.cyl(0.25, 0.08, { at: [0, y, 0], mat: 'gold', seg: 12, bevel: 0.02, panel: 0 });
        vent(b, [0.18, 0.3], { at: [0, -0.06, -0.24], rot: [0, 180, 0], slats: 4, glow: 'heat' });
        strip(b, [0.03, 0.34], { at: [0.235, -0.06, 0], rot: [0, 90, 0] });
        nozzle(b, 0.18, 0.32, { at: [0, -0.84 * l, -0.02], rot: [-80, 0, 0], flame: 2.8, petals: 6 });
        b.socket(`wing.${s}`, { at: [0.24, 0.3, -0.04], accepts: 'wing', label: `Wing ${s}` });
      }));
    });
  },
});
