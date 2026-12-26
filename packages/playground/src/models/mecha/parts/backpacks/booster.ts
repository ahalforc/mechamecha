import { PROFILE, choice, definePart, nozzle, piston, range, strip, toggle, vent } from '#engine';

export const boosterPack = definePart({
  id: 'backpack.booster',
  kind: 'backpack',
  name: 'TWIN ATLAS',
  blurb: 'Two launch stages stolen off a cargo lifter. Subtle as an earthquake.',
  tags: ['bastion', 'seraph'],
  stats: { mass: 12, thrust: 90, power: -20 },
  params: {
    length: range('Stage length', 0.7, 1.7, 1.1),
    girth: range('Girth', 0.75, 1.4, 1),
    splay: range('Splay', 0, 28, 11, 1),
    strapons: choice('Strap-ons', ['none', 'single', 'double'], 'single'),
    fins: toggle('Stabilisers', true),
  },
  build(b, p) {
    const r = 0.36 * p.girth, L = 2.4 * p.length, x0 = 0.34 + r;
    b.loft(PROFILE.plate, [[-0.72, 0.5, 0.3, 0, -0.16], [-0.3, 0.94, 0.42, 0, -0.2], [0.5, 1.0, 0.44, 0, -0.2], [0.8, 0.6, 0.24, 0, -0.14]], { mat: 'frame' });
    b.box([0.42, 1.3, 0.3], { at: [0, 0.08, -0.5], taper: [0.7, 0.7], mat: 'secondary', bevel: 0.06 });
    vent(b, [0.24, 0.6], { at: [0, 0.16, -0.65], rot: [0, 180, 0], glow: 'heat' });
    nozzle(b, 0.17, 0.32, { at: [0, -0.5, -0.5], rot: [-50, 0, 0], flame: 1.6 });
    b.mirror((s) => {
      b.box([x0, 0.24, 0.3], { at: [x0 / 2 + 0.05, 0.42, -0.42], mat: 'joint', bevel: 0.04, panel: 0 });
      piston(b, [0.2, -0.36, -0.4], [x0 + 0.02, -0.46, -0.5], 0.07);
      // Pivot sits near the noses: splay throws the bells out without the tips ever meeting.
      b.joint(`stage${s}`, { at: [x0, 0.36 + L * 0.3, -0.5], axis: 'z', min: -10, max: 60, rest: p.splay, deploy: p.splay + 3, sway: [0.5, 0.4, 0], label: `Booster ${s}` }, () => {
        b.group({ rot: [7, 0, 0], at: [0, 0.16 - L * 0.3, 0] }, () => {
          const top = L * 0.46, low = -L * 0.5;
          b.lathe([[r * 0.8, low - 0.02], [r, low + 0.12], [r, top], [r * 0.9, top + 0.2], [r * 0.55, top + 0.42 * p.girth], [0.01, top + 0.6 * p.girth]], { mat: 'primary', seg: 16 });
          for (const [y, m, h] of [[top - 0.04, 'gold', 0.07], [low + 0.36, 'gold', 0.07], [top - 0.34, 'secondary', 0.34], [low + 0.18, 'joint', 0.14]] as const) b.cyl(r * 1.06, h, { at: [0, y, 0], seg: 16, mat: m, bevel: 0.02, panel: 0 });
          // Spine duct and stencil on the outboard face.
          b.box([0.1, L * 0.62, 0.2], { at: [r * 1.02, 0, 0], mat: 'white', bevel: 0.03 });
          b.decal('number', [r * 1.1, 0.4], { at: [0, 0.0, -r * 1.02], rot: [0, 180, 0], mat: 'white' });
          b.decal('number', [r * 1.1, 0.4], { at: [0, 0.0, r * 1.02], mat: 'white' });
          strip(b, [0.05, L * 0.3], { at: [r * 1.02 + 0.055, 0.02, 0], rot: [0, 90, 0] });
          nozzle(b, r * 1.26, 0.72 * p.girth, { at: [0, low + 0.06, 0], rot: [-90, 0, 0], flame: 3.4, petals: 10, mat: 'joint' });
          if (p.fins) for (const a of [-20, 200]) b.group({ rot: [0, a, 0] }, () => b.prism([[r * 0.9, low + 0.86], [r + 0.42, low + 0.2], [r + 0.42, low - 0.26], [r * 0.9, low + 0.06]], 0.08, { mat: 'tertiary', bevel: 0.025 }));
          const small = p.strapons === 'none' ? [] : p.strapons === 'single' ? [-90] : [-128, -40];
          for (const a of small) b.group({ rot: [0, -a, 0] }, () => {
            b.lathe([[0.15, -L * 0.42], [0.17, -L * 0.36], [0.17, L * 0.12], [0.01, L * 0.34]], { at: [r + 0.14, 0, 0], mat: 'white', seg: 10, panel: 0 });
            b.cyl(0.18, 0.06, { at: [r + 0.14, -L * 0.1, 0], mat: 'hazard', seg: 10, panel: 0 });
            nozzle(b, 0.17, 0.26, { at: [r + 0.14, -L * 0.4, 0], rot: [-90, 0, 0], flame: 1.5, seg: 10 });
          });
        });
      });
      b.box([0.26, 0.3, 0.34], { at: [0.3, 0.72, -0.62], mat: 'joint', bevel: 0.05, panel: 0 });
      b.socket(`wing.${s}`, { at: [0.42, 0.74, -0.74], accepts: 'wing', label: `Wing ${s}` });
    });
  },
});
