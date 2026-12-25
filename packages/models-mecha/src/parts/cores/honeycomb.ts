import { definePart, range, toggle } from '#engine';

export const honeycomb = definePart({
  id: 'core.honeycomb',
  kind: 'core',
  name: 'HIVE STACK',
  blurb: 'Honeycomb of hot-swap fuel cells. A full set hums, a half set complains.',
  tags: ['vulture', 'seraph', 'bastion'],
  stats: { mass: 3, output: 122, heat: 8, power: 6 },
  params: {
    rings: range('Rings', 1, 2, 1),
    cell: range('Cell size', 0.6, 1.4, 1),
    depth: range('Cell depth', 0.4, 2, 1),
    dead: range('Spent cells', 0, 5, 2),
    wave: toggle('Pumping', true),
  },
  build(b, p) {
    const r = 0.135 * p.cell * (p.rings > 1 ? 0.72 : 1), pitch = r * 1.86;
    const cells: [number, number][] = [];
    const n = p.rings;
    for (let q = -n; q <= n; q++) for (let s = Math.max(-n, -q - n); s <= Math.min(n, -q + n); s++) cells.push([pitch * (q + s / 2), pitch * s * 0.866]);
    // Backing plate in the same outline, one step larger.
    b.cyl(pitch * (n + 0.62) * 1.06, 0.1, { axis: 'z', at: [0, 0, 0], rot: [0, 0, 30], mat: 'secondary', seg: 6, bevel: 0.03, panel: 0 });
    cells.forEach(([x, y], i) => {
      const spent = (i * 5 + 1) % cells.length < p.dead && (x !== 0 || y !== 0), centre = x === 0 && y === 0;
      const d = 0.16 * p.depth * (centre ? 1.7 : spent ? 0.55 : 1 + (i % 3) * 0.16);
      b.joint(`cell${i}`, { at: [x, y, 0.04], slide: 'z', min: -0.2, max: 0.2, sway: p.wave ? [0.03, 0.4, (i * 0.37) % 1] : [0, 1, 0], hidden: true }, () => {
        // Seen from the front the six flats need a corner on top.
        b.cyl(r, d, { axis: 'z', at: [0, 0, d / 2], mat: centre ? 'white' : 'gold', seg: 6, bevel: 0.02, panel: 0, crease: 10 });
        b.cyl(r * 0.72, 0.03, { axis: 'z', at: [0, 0, d + 0.008], mat: spent ? 'joint' : centre ? 'energy' : 'glow', bias: spent ? -0.8 : centre ? 0.6 : -0.3 - (i % 3) * 0.6, seg: 6, panel: 0 });
      });
    });
    b.radial(3, () => b.box([0.12, 0.16, 0.2], { at: [0, pitch * (n + 0.62) + 0.02, 0.06], mat: 'steel', bevel: 0.03, panel: 0 }), { axis: 'z', start: 30 });
  },
});
