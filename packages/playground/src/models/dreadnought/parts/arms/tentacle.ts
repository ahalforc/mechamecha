import { definePart, ngon, range, toggle, type JointOpt } from '#engine';
import { sideMount } from './_arm.ts';

/** Which segments are driven by hand. The two after each one follow it, so it bends in curves. */
const LEAD = ['armShoulder', 'armElbow', 'armWrist', 'clamp'] as const;

export const tentacle = definePart({
  id: 'arm.tentacle',
  kind: 'arm',
  name: 'KRAKEN LIMB',
  blurb: 'Boneless, patient, and always moving a little.',
  tags: ['alien'],
  stats: { mass: 20, utility: 26, mobility: 4 },
  params: {
    length: range('Length', 2.6, 8, 5),
    girth: range('Girth', 0.6, 1.6, 1),
    segments: range('Segments', 9, 18, 13),
    coil: range('Curl', -14, 24, 13, 1),
    writhe: range('Writhe', 0, 9, 3.4),
    suckers: toggle('Light suckers', true),
  },
  build(b, p) {
    const n = p.segments, s = p.length / n, g = 0.3 * p.girth, curl = (p.coil * 13) / n;
    sideMount(b, { size: 0.95, out: 0.66, yaw: 104, deploy: 86, mat: 'secondary' }, () => {
      b.sphere(g * 1.45, { at: [0, -0.16, 0], mat: 'primary', seg: 12, rows: 8, panel: 0 });
      const grow = (i: number) => {
        const t = i / n, r = g * (1.12 - 0.72 * t), lead = Math.floor(i / 3), first = i % 3 === 0 && lead < LEAD.length;
        // Reaches out from the root, rolls over and down, and the tip curls up again. It stays below its mount.
        const rest = i === 0 ? -38 : i < 3 ? 0 : i < n * 0.6 ? curl * 1.1 : -curl * 2.2;
        const o: JointOpt = { at: [0, i ? -s : -0.2, 0], axis: 'x', min: -70, max: 70, rest, sway: [p.writhe * (0.35 + t), 0.11, -t * 1.1] };
        if (!first) { o.hidden = true; if (lead < LEAD.length) { o.follow = [LEAD[lead]!, 0.6]; o.rest = rest * 0.4; } }
        b.joint(first ? LEAD[lead]! : `seg${i}`, first ? { ...o, label: `Curl ${lead + 1}` } : o, () => {
          const q = g * (1.12 - (0.72 * (i + 1)) / n);
          b.loft(ngon(10), [[s * 0.12, r * 1.5, r * 1.5], [-s * 0.18, r * 2.14, r * 2.14], [-s * 0.72, q * 2.1, q * 2.1], [-s * 1.06, q * 1.44, q * 1.44]], { mat: i % 2 ? 'primary' : 'secondary', crease: 50, panel: 0 });
          b.prism([[-r * 0.7, 0], [-r * 1.62, -s * 0.24], [-r * 0.7, -s * 0.8]], r * 0.36, { axis: 'x', mat: 'white', bevel: 0.015, panel: 0 });
          if (p.suckers) b.mirror(() => b.cyl(r * 0.3, 0.06, { axis: 'z', at: [r * 0.4, -s * 0.45, r * 0.96], mat: i % 2 ? 'glow' : 'gold', bias: i % 2 ? -1 : 0, seg: 6, panel: 0 }));
          if (i + 1 < n) grow(i + 1);
          else {
            b.cyl(q * 0.9, 0.12, { at: [0, -s * 1.1, 0], mat: 'joint', seg: 9, panel: 0 });
            b.socket('tool', { at: [0, -s * 1.12, 0], accepts: 'tool', label: 'Tentacle tip', default: { part: 'tool.claw', params: { fingers: 5, size: 0.7, hook: 1.3 } } });
          }
        });
      };
      grow(0);
    });
  },
});
