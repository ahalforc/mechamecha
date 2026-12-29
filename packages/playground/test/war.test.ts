import { describe, expect, it } from 'vitest';
import { HAZARDS, type Hazard } from '../src/content/hazards.ts';
import { DREAD, HOME, galaxies, planetOf, planets, threatAt, wavesOf } from '../src/content/planets.ts';
import { FLAG, VERSION, decodeSnapshot, encodePlayer, type Machine, type PlayerState, type Snapshot, type ToPlayer, type ToServer } from '../src/net/protocol.ts';
import { Battle, siteOf } from '../src/server/battle.ts';
import { War, type Post } from '../src/server/war.ts';

const MECH: Machine = { craft: 'mecha', bp: { v: 1, name: 'TEST', number: '01', emblem: 'delta', pose: '', root: { part: 'torso.x' }, livery: { colors: {}, pattern: 'none', patternAmount: 0, circuit: 0, wear: 0, grime: 0, shadow: '#000000' } }, hp: 1000, damage: 200, low: [-3, 0, -2], high: [3, 11, 2] };
const still = (over: Partial<PlayerState> = {}): PlayerState => ({ id: 0, site: 0, flags: FLAG.on | FLAG.ground, pos: [0, 0, 0], vel: [0, 0, 0], yaw: 0, aim: [0, 5, 60], hp: 1, engine: 0, salvo: 0, special: 0, move: 0, dash: 0, swarm: 0, ...over });

/** Somebody who takes part in the war without a page. */
function pilot(war: War, name: string) {
  const news: ToPlayer[] = [], snaps: Snapshot[] = [];
  const post: Post = war.join({ send: (d) => { if (typeof d === 'string') news.push(...(JSON.parse(d) as ToPlayer[])); else snaps.push(decodeSnapshot(d)); }, close() {} })!;
  const say = (m: ToServer) => post.battle.hear(post.seat, JSON.stringify(m));
  say({ k: 'hello', v: VERSION, key: `key-${name}` }); say({ k: 'name', name });
  return {
    post, news, snaps, say,
    move: (s: Partial<PlayerState> = {}) => post.battle.hear(post.seat, encodePlayer(still({ site: post.battle.world.index, ...s }))),
    of: <K extends ToPlayer['k']>(k: K) => news.filter((n): n is Extract<ToPlayer, { k: K }> => n.k === k),
  };
}
const run = (war: War, seconds: number, each?: () => void) => { for (let i = 0; i < seconds * 30; i++) { each?.(); war.run(1 / 30); } };

describe('the worlds', () => {
  it('are spread over all galaxies, and come in every threat', () => {
    for (const g of galaxies) expect(planets.filter((p) => p.galaxy === g.id).length, g.id).toBeGreaterThan(2);
    expect(planets.every((p) => galaxies.some((g) => g.id === p.galaxy))).toBe(true);
    const threats = new Set(planets.map((p) => p.threat)); for (let t = 0; t <= 10; t++) expect(threats, `threat ${t}`).toContain(t);
    for (const p of planets) { const [first, last] = wavesOf(p); expect(first).toBeLessThan(last); expect(DREAD[threatAt(p, first)]).toBeTruthy(); }
  });

  it('differ: some have cities, some have none, some are farmed, and each has weather or moons', () => {
    const kinds = planets.map((p) => new Set(p.sites.map((s) => s.kind)));
    expect(kinds.filter((k) => k.has('city')).length).toBeGreaterThan(4); expect(kinds.filter((k) => !k.has('city')).length).toBeGreaterThan(2);
    expect(planets.filter((p) => (p.terrain.farmed ?? 0) > 0.5).length).toBeGreaterThan(1);
    for (const p of planets) expect(p.moons.length + p.hazards.length, p.id).toBeGreaterThan(0);
  });

  it('see all of their places before one comes back', () => {
    for (const p of planets) { const seen = p.sites.map((_, i) => siteOf(p, i + 1).id); expect(new Set(seen).size, p.id).toBe(p.sites.length); }
  });
});

describe('the war', () => {
  it('starts everybody at home, and tells them about all the others', () => {
    const a = pilot(new War('t'), 'ANNA'), [w] = a.of('welcome');
    expect(w!.front.planet).toBe(HOME); expect(w!.atlas.map((i) => i.id).sort()).toEqual(planets.map((p) => p.id).sort());
    for (const i of w!.atlas) { const [first, last] = wavesOf(planetOf(i.id)); expect(i.wave).toBeGreaterThanOrEqual(first); expect(i.wave).toBeLessThanOrEqual(last); }
  });

  it('takes somebody to the battle that the map promised, with their score', () => {
    const war = new War('t'), a = pilot(war, 'ANNA'), b = pilot(war, 'BEN'), old = a.post.battle;
    a.say({ k: 'launch', machine: MECH }); a.move(); a.post.seat.score = 1234;
    const promised = war.atlas.find((i) => i.id === 'ares')!;
    a.say({ k: 'jump', planet: 'ares' });
    const w = a.of('welcome').at(-1)!;
    expect(w.front).toMatchObject({ planet: 'ares', site: promised.site }); expect(a.post.battle).not.toBe(old);
    expect(a.post.battle.world.globe.planet.id).toBe('ares'); expect(a.post.seat).toMatchObject({ name: 'ANNA', score: 1234 });
    expect(old.seats.size).toBe(1); expect(b.of('welcome')).toHaveLength(1);
    run(war, 1, () => { a.move(); b.move(); });
    expect(a.of('front'), 'nothing has moved on').toHaveLength(0);
    // Each of them only sees who is on the same planet.
    expect(a.snaps.at(-1)!.players.length).toBe(1); expect(b.of('left')).toHaveLength(1);
    expect(war.atlas.find((i) => i.id === 'ares')!.pilots).toBe(1);
  });

  it('keeps the score of somebody whose line breaks, whatever the clocks of the battles say', () => {
    const war = new War('t'), a = pilot(war, 'ANNA'), b = pilot(war, 'BEN');
    a.post.battle.time = 5000;
    b.say({ k: 'jump', planet: 'selene' }); b.say({ k: 'launch', machine: MECH }); b.post.seat.score = 777;
    war.leave(b.post); run(war, 35);
    expect(a.post.battle.seats.size).toBe(1);
    expect(pilot(war, 'BEN').post.seat.score).toBe(777);
  });

  it('has no old news for somebody who comes back', () => {
    const war = new War('t'), a = pilot(war, 'ANNA');
    a.say({ k: 'launch', machine: MECH }); run(war, 3, () => a.move());
    a.say({ k: 'jump', planet: 'selene' }); run(war, 1, () => a.move());
    a.say({ k: 'jump', planet: HOME }); run(war, 1, () => a.move());
    expect(a.of('welcome').map((w) => w.front.planet)).toEqual([HOME, 'selene', HOME]); expect(a.of('left')).toHaveLength(0);
  });

  it('fights two battles at the same time', () => {
    const war = new War('t'), a = pilot(war, 'ANNA'), b = pilot(war, 'BEN');
    a.say({ k: 'jump', planet: 'selene' });
    for (const p of [a, b]) p.say({ k: 'launch', machine: MECH });
    run(war, 14, () => { a.move(); b.move(); });
    expect(a.post.battle.beasts.length).toBeGreaterThan(0); expect(b.post.battle.beasts.length).toBeGreaterThan(0);
    expect(a.post.battle).not.toBe(b.post.battle);
  });

  it('stays put when there is no such planet', () => {
    const war = new War('t'), a = pilot(war, 'ANNA'), was = a.post.battle;
    a.say({ k: 'jump', planet: 'nowhere' }); a.say({ k: 'jump', planet: HOME });
    expect(a.post.battle).toBe(was);
  });

  it('goes on where nobody is, wave by wave', () => {
    const war = new War('t'); pilot(war, 'ANNA');
    const before = new Map(war.atlas.map((i) => [i.id, i.wave]));
    for (let i = 0; i < 400; i++) war.run(0.5);
    for (const i of war.atlas) { const [first, last] = wavesOf(planetOf(i.id)); expect(i.wave).toBeGreaterThanOrEqual(first); expect(i.wave).toBeLessThanOrEqual(last); if (i.id !== HOME) expect(i.wave, i.id).not.toBe(before.get(i.id)); }
  });
});

describe('the weather', () => {
  const strikes = Object.entries(HAZARDS).filter(([, h]) => h.strike).map(([id]) => id as Hazard);
  it.each(strikes)('%s: warns first, then strikes, and goes away again', (hazard) => {
    const b = new Battle('t', planetOf('tempest')), news: ToPlayer[] = [];
    const seat = b.join({ send: (d) => { if (typeof d === 'string') news.push(...(JSON.parse(d) as ToPlayer[])); }, close() {} })!;
    b.hear(seat, JSON.stringify({ k: 'hello', v: VERSION, key: 'k' })); b.hear(seat, JSON.stringify({ k: 'name', name: 'ANNA' })); b.hear(seat, JSON.stringify({ k: 'launch', machine: MECH }));
    b.sky.brew(hazard, 20);
    for (let i = 0; i < 25 * 30; i++) { b.hear(seat, encodePlayer(still({ site: b.world.index }))); b.step(1 / 30); }
    const cues = news.flatMap((n) => (n.k === 'cues' ? n.cues.map((c) => c[0] as string) : []));
    expect(cues).toContain('smite'); expect(cues.includes('bolt')).toBe(hazard === 'bolts');
    expect(b.sky.now.stage).toBe('calm');
  });
});
