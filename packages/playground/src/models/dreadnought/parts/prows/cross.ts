import { PROFILE, definePart, lens, range, toggle, windows } from '#engine';
import { NECK, onNeck, root } from './_mount.ts';

export const cross = definePart({
  id: 'prow.cross',
  kind: 'prow',
  name: 'CRUCIFORM GUN',
  blurb: 'Four rails, one sermon. The hole it leaves is always the same shape.',
  tags: ['cathedral', 'leviathan'],
  stats: { mass: 85, firepower: 175, power: -120 },
  params: {
    length: range('Rail length', 2, 7, 3.8),
    height: range('Upright', 0.8, 2.6, 1.7),
    arms: range('Crossbar', 0.6, 2, 1.1),
    ribs: range('Ribs', 2, 9, 5),
    part: range('Combat split', 0.05, 0.6, 0.26),
    finials: toggle('Finials', true),
    neck: NECK,
  },
  build: (b, p) => onNeck(b, p.neck, () => {
    const L = p.length, z0 = 0.95, len = L - 0.3;
    root(b, 1.0, 1.2, 'primary');
    b.loft(PROFILE.oct, [[0.8, 0.7, 0.8], [1.3, 0.92, 1.0], [L * 0.92, 0.66, 0.72]], { axis: 'z', mat: 'dark', panel: 0 });
    b.beam({ at: [0, 0, z0], r: 0.2, len: L + 0.3, deployed: true });
    // Arms: up, left, down, right. The lower arm is the long one.
    b.radial(4, (i) => {
      const reach = i === 2 ? p.height * 1.35 : i === 0 ? p.height : p.arms, w = 0.44;
      b.joint(`arm${i}`, { at: [0, 0, z0], slide: 'y', min: 0, max: 0.8, deploy: p.part, recoil: 0.14, hidden: true }, () => {
        // Rail: narrow where it leaves the bow, full height at the muzzle.
        b.prism([[0, 0.2], [len, 0.2], [len + 0.1, reach * 0.92], [len - 0.16, reach], [len * 0.62, reach * 0.94], [len * 0.2, reach * 0.52], [0, 0.5]], w, { axis: 'x', mat: 'primary', bevel: 0.09, panel: 0.8 });
        b.prism([[0.1, 0.3], [len * 0.94, 0.3], [len * 0.9, reach * 0.62], [len * 0.55, reach * 0.62], [0.2, 0.46]], w + 0.14, { axis: 'x', mat: 'secondary', bevel: 0.05, panel: 1 });
        b.box([w * 0.4, 0.1, len * 0.94], { at: [0, 0.18, len * 0.5], mat: 'glow', bevel: 0, panel: 0 });
        for (let k = 0; k < p.ribs; k++) {
          const t = (k + 0.7) / p.ribs, top = t < 0.2 ? 0.52 : t < 0.62 ? 0.52 + ((t - 0.2) / 0.42) * 0.42 : 0.96;
          b.box([w + 0.2, reach * top * 0.94, 0.11], { at: [0, 0.2 + (reach * top * 0.94) / 2, len * t], mat: 'gold', bevel: 0.03, panel: 0 });
        }
        b.mirror(() => windows(b, [len * 0.3, reach * 0.16], 7, 1, { at: [w / 2 + 0.075, reach * 0.42, len * 0.72], rot: [0, 90, 0], lit: 1 }));
        // Guide pins stay in the core when the rails part.
        for (const z of [0.3, 0.55, 0.84]) b.cyl(0.075, 0.95, { at: [0, -0.2, len * z], mat: 'steel', seg: 7, panel: 0 });
        // Muzzle face with a trefoil end, so the front view is a proper cross.
        b.prism([[-w * 0.62, 0.14], [w * 0.62, 0.14], [w * 0.62, reach * 0.7], [w * 1.0, reach * 0.8], [w * 0.8, reach * 1.02], [0, reach * 1.2], [-w * 0.8, reach * 1.02], [-w * 1.0, reach * 0.8], [-w * 0.62, reach * 0.7]], 0.2, { at: [0, 0, len + 0.06], mat: 'gold', bevel: 0.05, panel: 0 });
        b.prism([[-w * 0.36, 0.2], [w * 0.36, 0.2], [w * 0.36, reach * 0.84], [0, reach * 1.0], [-w * 0.36, reach * 0.84]], 0.24, { at: [0, 0, len + 0.09], mat: 'dark', bevel: 0.02, panel: 0 });
        b.box([w * 0.26, reach * 0.62, 0.04], { at: [0, 0.2 + reach * 0.33, len + 0.22], mat: 'glow', bevel: 0, panel: 0 });
        if (p.finials) b.cyl(0.13, 0.7, { r2: 0.004, axis: 'y', at: [0, reach * 1.2 + 0.24, len + 0.04], mat: 'gold', seg: 4, panel: 0 });
      });
    }, { axis: 'z' });
    lens(b, 0.4, { at: [0, 0, L * 0.96], flare: false, mat: 'gold' });
    b.muzzle({ at: [0, 0, L + 0.8], shot: 'beam', rate: 0.6, size: 3.2 });
  }),
});

