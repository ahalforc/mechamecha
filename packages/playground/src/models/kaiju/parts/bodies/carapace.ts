import { definePart, range, toggle, type V3 } from '#engine';
import { FLESH, PLATE, flesh, horn, lerp, skin } from '../_shape.ts';
import { neck, pair, spine, waist } from './_frame.ts';

export const carapaceBody = definePart({
  id: 'body.carapace', kind: 'body', name: 'WALKING PARISH',
  blurb: 'Four legs and a roof. There are houses on the older ones.',
  tags: ['carapace'],
  stats: { mass: 84, hide: 110, vigor: 60, fury: 16, dread: 10 },
  params: {
    dome: range('Dome height', 0.6, 1.5, 1), width: range('Width', 0.85, 1.25, 1), length: range('Length', 0.85, 1.25, 1),
    rows: range('Plate rows', 3, 7, 5), rim: range('Rim spikes', 0, 9, 6), arms: toggle('Front limbs', true),
  },
  build(b, p) {
    const W = 6.0 * p.width, L = 7.0 * p.length, H = 4.6 * p.dome;
    /** Point on the shell: `u` runs from one side over the top to the other, `v` from rump to neck. */
    const dome = (u: number, v: number, out = 0): V3 => {
      const a = lerp(-1.62, 1.62, u), k = v * 2 - 1, r = Math.sqrt(Math.max(0.03, 1 - Math.abs(k) ** 2.6));
      return [Math.sin(a) * (W * r + out), Math.cos(a) * (H * r ** 0.8 + out) + 0.6, k * L];
    };
    flesh(b, () => {
      b.loft(FLESH, [[-L * 0.92, 4.0, 2.4, 0, 0.2], [-L * 0.5, W * 1.55, 4.6, 0, -0.3], [L * 0.45, W * 1.55, 4.8, 0, -0.3], [L * 0.9, 4.6, 3.0, 0, 0.4]], { axis: 'z', mat: 'secondary' });
      for (let i = 0; i < 6; i++) b.box([W * 1.1 - Math.abs(i - 2.5) * 0.5, 0.9, L * 0.26], { at: [0, -2.35, (i / 5 - 0.5) * L * 1.35], mat: 'tertiary', bevel: 0.26 });

      // The shell in overlapping rows, each lapping over the one behind it.
      const n = p.rows;
      for (let i = 0; i < n; i++) {
        const v0 = 0.02 + (i / n) * 0.94, v1 = v0 + (0.94 / n) * 1.12, rings: V3[][] = [];
        for (let j = 0; j <= 14; j++) {
          const u = j / 14, tip = Math.cos((u - 0.5) * Math.PI * 7) * 0.05;
          rings.push([dome(u, v0 + tip * 0.3, 0.05), dome(u, Math.min(0.985, v1), 0.95), dome(u, Math.min(0.99, v1 + 0.012), 0.5), dome(u, v0, -0.7)]);
        }
        skin(b, rings, { mat: i % 2 ? 'tertiary' : 'primary', crease: 26, bias: i % 2 ? -0.3 : 0 });
      }
      b.mirror(() => {
        for (let i = 0; i < n; i++) {
          const [x, y, z] = dome(0.79, 0.1 + (i / n) * 0.84, 0.9);
          horn(b, [[x * 0.94, y - 0.2, z, 0.75], [x * 1.12, y + 0.5, z - 0.3, 0.45], [x * 1.22, y + 1.3, z - 1.2, 0.04]], { mat: 'white', seg: 6 });
        }
        for (let i = 0; i < p.rim; i++) {
          const [x, y, z] = dome(0.985, 0.1 + (i / Math.max(1, p.rim - 1)) * 0.8, 0.4);
          horn(b, [[x * 0.92, y, z, 0.7], [x * 1.12, y - 0.5, z + 0.2, 0.42], [x * 1.24, y - 1.3, z + 0.7, 0.04]], { mat: 'trim', seg: 6 });
        }
      });

      pair(b, 'rearleg', { at: [W * 0.66, -0.9, -L * 0.55], rot: [0, 26, 0], accepts: 'leg', default: 'leg.crab', optional: false, label: 'Hind leg' });
      pair(b, 'leg', { at: [W * 0.66, -0.9, L * 0.5], rot: [0, -22, 0], accepts: 'leg', default: 'leg.crab', optional: false, label: 'Fore leg' });
      b.socket('tail', { at: [0, 0.2, -L * 0.9], accepts: 'tail', default: 'tail.mace', trails: true, label: 'Tail' });
      const top = (v: number): readonly [number, number, number] => { const [, y, z] = dome(0.5, v, 0.7); return [y, z, v < 0.4 ? -20 : v > 0.6 ? 14 : 0]; };
      spine(b, 1, [top(0.74), top(0.5), top(0.26)], 'dorsal.vents');
      pair(b, 'wing', { at: [W * 0.55, H * 0.72, -L * 0.1], accepts: 'wing', default: null, label: 'Wing' });

      waist(b, [0, 0.2, L * 0.72], () => {
        b.loft(PLATE, [[-1.6, 5.4, 4.4, 0, 0], [0.8, 5.0, 4.4, 0, 0.1], [2.0, 3.8, 3.4, 0, 0.3]], { axis: 'z', mat: 'secondary' });
        // A raised collar that the head can hide behind.
        for (const [r, z, m] of [[3.4, 0.4, 'primary'], [2.9, 1.3, 'tertiary']] as const) b.torus(r, 0.5, { at: [0, 0.4, z], axis: 'z', arc: 200, start: -10, band: [0.7, 0.9], seg: 14, mat: m });
        if (p.arms) pair(b, 'arm', { at: [2.8, -0.5, 1.2], accepts: 'arm', default: 'arm.pincer', label: 'Arm' });
        b.socket('core', { at: [0, -1.4, 2.2], rot: [30, 0, 0], accepts: 'core', default: 'core.hive', label: 'Core' });
        neck(b, { at: [0, 0.8, 1.4], length: 2.6, r: 1.5, tip: 1.3, lean: 62, curl: 2, head: 'head.beetle', draw: (i, r, _r, l) => { b.box([r * 1.9, l * 0.9, 0.5], { at: [0, l * 0.4, -r * 0.92], mat: i % 2 ? 'tertiary' : 'primary', bevel: 0.16 }); } });
      });
    });
  },
});
