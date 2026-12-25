import { PROFILE, definePart, greeble, range, strip, windows, type V2 } from '#engine';

export const bay = definePart({
  id: 'keel.bay',
  kind: 'keel',
  name: 'DROP BAY',
  blurb: 'The floor opens. That is the whole briefing.',
  tags: ['industrial', 'leviathan'],
  stats: { mass: 40, crew: 180, armor: 14 },
  params: { length: range('Length', 3, 10, 5.6), width: range('Width', 1.4, 3.6, 2.2), depth: range('Depth', 0.8, 2.6, 1.4), cargo: range('Cradle reach', 0.6, 5, 2.4) },
  build(b, p) {
    const L = p.length, W = p.width, D = p.depth, iw = W * 0.62, il = L * 0.7;
    b.box([W * 1.1, 0.4, L * 1.02], { at: [0, -0.04, 0], mat: 'frame', bevel: 0.08, panel: 0.8 });
    // Four walls around an open well.
    for (const s of [1, -1]) {
      b.loft(PROFILE.plate, [[-D, iw * 1.06, (L - il) * 0.36, 0, s * (il / 2 + (L - il) * 0.18)], [0, W, (L - il) * 0.52, 0, s * (il / 2 + (L - il) * 0.24)]], { mat: 'primary', panel: 0.8 });
      windows(b, [iw * 0.7, 0.24], 8, 2, { at: [0, -D * 0.4, s * (il / 2 + (L - il) * 0.47)], rot: [s * 12, s > 0 ? 0 : 180, 0], lit: 0.8 });
    }
    b.mirror((s) => {
      const wall: V2[] = [[iw / 2, -D], [iw / 2 + 0.16, -D - 0.06], [W / 2, -D * 0.5], [W / 2, 0], [iw / 2, 0]];
      b.prism(wall, L * 0.86, { mat: 'primary', bevel: 0.05, panel: 0.7 });
      greeble(b, [L * 0.7, D * 0.36], { at: [W / 2, -D * 0.26, 0], rot: [0, 90, 0], unit: 0.24, height: 0.2, density: 0.75, lights: 0.12 });
      const dx = W / 2 - iw / 2 - 0.16, dy = D * 0.5 + 0.06, tilt = Math.atan2(dx, dy);
      windows(b, [L * 0.7, 0.24], Math.round(L * 3), 2, { at: [W / 2 - dx * 0.4 + Math.cos(tilt) * 0.03, -D * 0.5 - dy * 0.4 - Math.sin(tilt) * 0.03, 0], rot: [(tilt * 180) / Math.PI, 90, 0], lit: 0.7 });
      b.row(3, [0, 0, L * 0.34], () => b.box([0.1, 0.07, 0.24], { at: [W * 0.55, -0.22, 0], mat: 'light', bevel: 0, panel: 0 }));
      b.box([0.06, 0.08, il * 0.94], { at: [iw / 2 - 0.02, -D * 0.62, 0], mat: 'light', bevel: 0, panel: 0 });
      b.box([0.1, 0.1, il], { at: [iw / 2 + 0.1, -D - 0.06, 0], mat: 'hazard', bevel: 0, panel: 0 });
      b.joint(`door${s}`, { at: [iw / 2 + 0.06, -D - 0.02, 0], axis: 'z', min: -20, max: 170, rest: 38, deploy: 118, label: `Bay door ${s}` }, () => {
        b.box([iw * 0.5, 0.1, il], { at: [-iw * 0.26, -0.05, 0], mat: 'secondary', bevel: 0.03, panel: 1 });
        b.row(4, [0, 0, il * 0.24], () => b.box([iw * 0.46, 0.08, 0.1], { at: [-iw * 0.26, 0.03, 0], mat: 'joint', bevel: 0, panel: 0 }));
        b.box([0.08, 0.07, il * 0.96], { at: [-iw * 0.5, -0.05, 0], mat: 'glow', bias: -0.8, bevel: 0, panel: 0 });
        b.decal('stripes', [il * 0.5, 0.3], { at: [-iw * 0.24, -0.105, 0], rot: [90, 90, 0], mat: 'hazard' });
      });
      b.flare({ at: [W / 2 + 0.05, -D * 0.6, L * 0.42], r: 0.28, color: 'hazard', blink: 1 });
    });
    b.box([iw, 0.08, il], { at: [0, -0.26, 0], mat: 'dark', bevel: 0, panel: 0 });
    b.row(Math.max(2, Math.round(il)), [0, 0, 0.9], () => b.box([iw * 0.9, 0.05, 0.1], { at: [0, -0.32, 0], mat: 'light', bias: -0.5, bevel: 0, panel: 0 }));
    // Cradle on four telescopic rails, in four stages so nothing pokes through the deck when stowed.
    const stage = p.cargo / 4 + 0.08, posts = (at: number) => { for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) b.box([at, stage, at], { at: [x * iw * 0.3, -D * 0.3 + stage / 2, z * il * 0.24], mat: 'steel', bevel: 0, panel: 0 }); };
    const guide = Math.max(0.1, D * 0.3 - 0.16);
    for (const x of [1, -1]) for (const z of [1, -1]) b.box([0.2, guide, 0.2], { at: [x * iw * 0.3, -0.26 - guide / 2, z * il * 0.24], mat: 'joint', bevel: 0.02, panel: 0 });
    for (const k of [1, 2, 3]) b.joint(`rail${k}`, { slide: 'y', min: -p.cargo, max: 0, follow: ['cradle', k / 4], hidden: true }, () => posts(0.13 - k * 0.025));
    b.joint('cradle', { slide: 'y', min: -p.cargo, max: 0, rest: -0.1, deploy: -p.cargo, label: 'Launch cradle' }, () => {
      posts(0.055);
      b.box([iw * 0.74, 0.12, il * 0.6], { at: [0, -D * 0.34, 0], mat: 'joint', bevel: 0.02, panel: 0 });
      b.group({ at: [0, -D * 0.34 - 0.36, 0], panel: 0 }, () => {
        const l = il * 0.42;
        for (const z of [-0.3, 0.2]) b.box([0.42, 0.24, 0.1], { at: [0, 0.22, z * l], mat: 'hazard', bevel: 0.02, panel: 0 });
        b.loft(PROFILE.oct, [[-l, 0.36, 0.3], [-l * 0.5, 0.56, 0.46], [l * 0.4, 0.5, 0.42], [l, 0.16, 0.14, 0, -0.06]], { axis: 'z', mat: 'white' });
        b.box([0.2, 0.12, 0.34], { at: [0, 0.12, l * 0.56], mat: 'glass', bevel: 0.02 });
        b.mirror(() => { b.prism([[0.2, l * 0.2], [iw * 0.36, -l * 0.3], [iw * 0.36, -l * 0.62], [0.2, -l * 0.56]], 0.07, { axis: 'y', mat: 'tertiary', bevel: 0 }); b.cyl(0.1, l * 0.7, { axis: 'z', at: [0.28, -0.04, -l * 0.6], seg: 7, mat: 'joint' }); b.cyl(0.08, 0.03, { axis: 'z', at: [0.28, -0.04, -l * 0.96], seg: 7, mat: 'glow' }); });
      });
    });
    strip(b, [W * 0.6, 0.06], { at: [0, -0.1, L * 0.515] });
  },
});
