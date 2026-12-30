import { BLADES } from '../src/content/blades.ts';
import { armed, bowOf, rackOf } from '../src/content/weapons.ts';
import { onFoot } from '../src/game/hull.ts';
import { catalogues, type Craft } from '../src/roster.ts';
import { THREE, bench, dice, fight, preset, type Habits, type Post } from './sim.ts';

/**
 * Prints what the numbers in `src/content` come to. Run it after changing one of them:
 *
 *   npm run balance -- guns [craft]              every gun by itself, against several targets
 *   npm run balance -- blades [craft]            every blade by itself, and how it feels: pace, reach, waves
 *   npm run balance -- builds [craft]            every factory build
 *   npm run balance -- fights [wave] [n] [craft] [way] whole waves, with somebody simple at the stick
 *
 * `guns` also takes a share of the list, such as `guns mecha 2/4`, to run several side by side.
 */
const CRAFTS = ['mecha', 'dreadmech', 'animech', 'exo', 'dreadnought', 'swarm'] as const satisfies readonly Craft[];
const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), pad = (v: unknown, n: number) => String(v).padStart(n), crafts = (c?: string) => (c ? [c as Craft] : CRAFTS);
/** Close, in the middle and far away, for each class. */
const RANGES: Record<Craft, readonly [number, number, number]> = { mecha: [14, 40, 100], dreadmech: [24, 70, 150], animech: [14, 35, 90], exo: [8, 24, 60], dreadnought: [45, 100, 180], swarm: [25, 45, 80] }, HEIGHT: Record<Craft, number> = { mecha: 6, dreadmech: 14, animech: 5, exo: 1.2, dreadnought: 30, swarm: 9 };

/** A big one that stands there at three distances, a small one that runs across, and five in a heap. */
function targets(craft: Craft): [string, Post[]][] {
  const y = HEIGHT[craft], [near, mid, far] = RANGES[craft], big = (z: number): Post[] => [{ pos: at(0, y, z + 6), r: 6, boss: true }], heap = [[0, 0], [5, 3], [-5, 4], [3, -4], [-4, -3]].map(([x, z]): Post => ({ pos: at(x!, y, mid + z!), r: 1.6 }));
  return [[`big ${near}m`, big(near)], [`big ${mid}m`, big(mid)], [`big ${far}m`, big(far)], ['small', [{ pos: at(0, y, mid), vel: at(11, 0, 0), r: 1.5 }]], ['heap', heap]];
}

function guns(craft: Craft, part = '1/1') {
  const { registry } = catalogues[craft], host = preset(craft, craft === 'mecha' ? 1 : 0), list = targets(craft), [k, of] = part.split('/').map(Number) as [number, number];
  console.log(`\n${craft}: damage per second, in times what the build has to give`);
  console.log(`  ${''.padEnd(26)}${list.map(([n]) => pad(n, 10)).join('')}`);
  for (const [i, id] of [...new Set([...Object.keys(armed.fires), ...Object.keys(armed.racks), ...Object.keys(armed.bows)].map((x) => x.split('/')[0]!))].filter((x) => registry.get(x)).entries()) {
    if (i % of !== k - 1) continue;
    const press = armed.bows[id] ? 'special' : armed.racks[id] ? 'salvo' : 'main';
    console.log(`  ${id.padEnd(26)}${list.map(([, posts]) => { dice(3); const b = bench(craft, host, { press, posts, part: id, seconds: press === 'special' ? bowOf(id).load * 3 - 1 : press === 'salvo' ? rackOf(id, 'missile').load * 4 - 0.5 : 20 }), v = b.total / b.page.pilot.tuning.damage; b.page.dispose(); return pad(v.toFixed(2), 10); }).join('')}`);
  }
}

function blades(craft: Craft) {
  const { registry } = catalogues[craft], host = preset(craft, craft === 'mecha' ? 1 : 0), y = HEIGHT[craft], k = craft === 'exo' ? 0.42 : craft === 'dreadmech' ? 1.8 : 1, close = 12 * k;
  const big = (z: number): Post[] => [{ pos: at(0, y, z + 6), r: 6, boss: true }], heap = [[0, 0], [5, 3], [-5, 4], [3, -4], [-4, -3]].map(([x, z]): Post => ({ pos: at(x! * k, y, close + z! * k), r: 1.6 }));
  console.log(`\n${craft}: damage per second, in times what the build has to give\n  ${''.padEnd(24)}${['light', 'heavy', 'heap', 'wave', 'wave heap', 'every', 'moves/s', 'reach m'].map((n) => pad(n, 10)).join('')}  balance`);
  for (const id of registry.all().map((p) => p.id).filter((x) => BLADES[x])) {
    const run = (press: 'melee' | 'heavy' | 'salvo', posts: Post[], seconds = 24) => { dice(3); const b = bench(craft, host, { press, posts, blade: id, seconds, warm: 0.1 }), v = b.total / b.page.pilot.tuning.damage, { used, pause } = b.page.arsenal; b.page.dispose(); return { v, used: used.special / seconds, load: pause.salvo }; };
    const light = run('melee', big(close - 6)), heavy = run('heavy', big(close - 6)), wave = run('salvo', big(30 * k)), b = BLADES[id]!;
    // As far out as it still hits something.
    let far = 0; for (let z = 4 * k; z < 60 * k; z += 1.5 * k) if (run('melee', [{ pos: at(0, y, z), r: 0.5 }], 4).v > 0.2) far = z;
    console.log(`  ${id.padEnd(24)}${[light.v, heavy.v, run('melee', heap).v, wave.v, run('salvo', heap).v, wave.load, light.used, far].map((v) => pad(v.toFixed(2), 10)).join('')}  ${b.shock}${b.crit > 1.9 ? ', crit ' + b.crit : ''}${b.burn ? ', burn ' + b.burn : ''}${b.chain ? ', chain ' + b.chain : ''}`);
  }
}

function builds(craft: Craft) {
  console.log(`\n${craft}`);
  const [, [, mid]] = targets(craft) as [unknown, [string, Post[]]], close: Post[] = [{ pos: at(0, HEIGHT[craft], craft === 'exo' ? 6 : craft === 'dreadmech' ? 20 : 12), r: 4, boss: true }];
  for (const bp of catalogues[craft].presets) {
    dice(3);
    const of = (press: 'main' | 'salvo' | 'melee' | 'special', posts = mid) => { const b = bench(craft, bp, { press, posts, seconds: 28 }), v = b.total / b.page.pilot.tuning.damage; b.page.dispose(); return pad(v.toFixed(2), 5); };
    const { page } = bench(craft, bp, { press: 'main', posts: mid, seconds: 0.1 }), t = page.pilot.tuning, foot = onFoot(craft);
    console.log(`  ${bp.name.padEnd(20)} hp ${pad(t.hp, 5)}  damage ${pad(t.damage.toFixed(0), 4)}  speed ${pad(t.speed.toFixed(1), 5)}  | main ${of('main')}  salvo ${of('salvo')} every ${page.arsenal.pause.salvo.toFixed(1)}s  ${foot ? `blade ${of('melee', close)}` : `special ${of('special')} every ${page.arsenal.pause.special.toFixed(0)}s`}`);
    page.dispose();
  }
}

const WAYS: Record<Craft, [string, Partial<Habits>][]> = {
  mecha: [['guns', { keep: 45, blades: false }], ['mixed', { keep: 28 }], ['blades', { keep: 4, guns: false, salvos: false }]], dreadmech: [['guns', { keep: 60, blades: false }], ['mixed', { keep: 24 }], ['blades', { keep: 8, guns: false, salvos: false }]], animech: [['guns', { keep: 40, blades: false }], ['mixed', { keep: 20 }], ['blades', { keep: 4, guns: false, salvos: false }]], exo: [['guns', { keep: 26, blades: false }], ['mixed', { keep: 22 }], ['blades', { keep: 4, guns: false, salvos: false }]], dreadnought: [['ship', {}]], swarm: [['swarm', {}]],
};
function fights(craft: Craft, level: number, n: number, way?: string) {
  for (const [name, habits] of WAYS[craft].filter(([w]) => !way || w === way)) {
    const all = Array.from({ length: n }, (_, i) => { dice(i * 101 + level); const { presets } = catalogues[craft]; return fight(level, [{ craft, bp: presets[Math.floor((i * presets.length) / n)]!, habits }], { limit: 300 }); });
    const sum = (f: (o: (typeof all)[number]) => number) => all.reduce((a, o) => a + f(o), 0), minutes = sum((o) => o.time) / 60, times = all.map((o) => o.time).sort((a, b) => a - b);
    const top = (of: 'pain' | 'moves' | 'states', per: number, most = 7) => { const m = new Map<string, number>(); for (const o of all) for (const [k, v] of o[of]) m.set(k, (m.get(k) ?? 0) + v); return [...m].sort((a, b) => b[1] - a[1]).slice(0, most).map(([k, v]) => `${k} ${(v / per).toFixed(2)}`).join(', '); };
    console.log(`${craft.padEnd(12)}${name.padEnd(7)} wave ${pad(level, 2)}  won ${sum((o) => +o.won)}/${n}  ${pad((sum((o) => o.time) / n).toFixed(0), 3)} s (${times[0]!.toFixed(0)}..${times.at(-1)!.toFixed(0)})  hull lost per minute ${(sum((o) => o.taken[0]!) / minutes).toFixed(2)}  shot down ${(sum((o) => o.downs[0]!) / n).toFixed(2)}  breaks ${(sum((o) => o.breaks) / n).toFixed(1)}`);
    for (const o of all) if (!o.won) console.log(`                    not won, still there: ${o.left.join('; ')}`);
    console.log(`                    pain a minute: ${top('pain', minutes)}\n                    moves a minute: ${top('moves', minutes, 12)}\n                    time: ${top('states', sum((o) => [...o.states.values()].reduce((a, b) => a + b, 0)))}`);
  }
}

export function main([what = 'guns', ...rest]: string[]) {
  if (what === 'guns') crafts(rest[0]).filter((c) => c !== 'swarm').forEach((c) => guns(c, rest[1]));
  else if (what === 'blades') (rest[0] ? [rest[0] as Craft] : (['mecha', 'dreadmech', 'animech', 'exo'] as const)).forEach(blades);
  else if (what === 'builds') crafts(rest[0]).forEach(builds);
  else if (what === 'fights') crafts(rest[2]).forEach((c) => fights(c, Number(rest[0] ?? 5), Number(rest[1] ?? 6), rest[3]));
  else console.log('guns, blades, builds or fights?');
}
