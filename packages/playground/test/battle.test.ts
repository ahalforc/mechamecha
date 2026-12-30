import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { REEL, TEMPERS, TIMES, kaijuKind, rollKaiju } from '../src/content/kaiju.ts';
import { softness } from '../src/game/foes.ts';
import { FLAG, KAIJU, VERSION, cleanName, decodePlayer, decodeSnapshot, encodePlayer, encodeSnapshot, type Hit, type Machine, type PlayerState, type Snapshot, type ToPlayer, type ToServer } from '../src/net/protocol.ts';
import { Battle } from '../src/server/battle.ts';

const MECH: Machine = { craft: 'mecha', bp: { v: 1, name: 'TEST', number: '01', emblem: 'delta', pose: '', root: { part: 'torso.x' }, livery: { colors: {}, pattern: 'none', patternAmount: 0, circuit: 0, wear: 0, grime: 0, shadow: '#000000' } }, hp: 1000, damage: 200, low: [-3, 0, -2], high: [3, 11, 2] };
const SHIP: Machine = { ...MECH, craft: 'dreadnought', hp: 3700, damage: 250, low: [-18, -16, -30], high: [18, 16, 30] };
const ANIMAL: Machine = { ...MECH, craft: 'animech' };
const GIANT: Machine = { ...MECH, craft: 'dreadmech', hp: 2600, damage: 310, low: [-13, 0, -9], high: [13, 31, 9] };
const still = (over: Partial<PlayerState> = {}): PlayerState => ({ id: 0, site: 0, flags: FLAG.on | FLAG.ground, pos: [0, 0, 0], vel: [0, 0, 0], yaw: 0, aim: [0, 5, 60], hp: 1, engine: 0, salvo: 0, special: 0, move: 0, dash: 0, swarm: 0, ...over });

/** A player without a page: remembers what it was told and can be made to say things. */
function join(battle: Battle, name?: string, key = `key-${name}`) {
  const news: ToPlayer[] = [], snaps: Snapshot[] = [], closed: string[] = [];
  const seat = battle.join({ send: (d) => { if (typeof d === 'string') news.push(...(JSON.parse(d) as ToPlayer[])); else snaps.push(decodeSnapshot(d)); }, close: (r) => closed.push(r) })!;
  const say = (m: ToServer) => battle.hear(seat, JSON.stringify(m));
  if (seat) { say({ k: 'hello', v: VERSION, key }); if (name) say({ k: 'name', name }); }
  return {
    seat, news, snaps, closed, say,
    move: (s: Partial<PlayerState> = {}) => battle.hear(seat, encodePlayer(still(s))),
    of: <K extends ToPlayer['k']>(k: K) => news.filter((n): n is Extract<ToPlayer, { k: K }> => n.k === k),
  };
}
const run = (b: Battle, seconds: number, each?: () => void) => { for (let i = 0; i < seconds * 40; i++) { each?.(); b.step(1 / 40); } };
/** Shoots everything until the field is empty. */
const clear = (b: Battle, p: ReturnType<typeof join>) => run(b, 1, () => { p.move(); for (const f of b.beasts) { p.seat.allowance = 1e9; p.say({ k: 'hits', hits: [[f.id, 1e7, 0, 0, 0, 1] as Hit] }); } });

describe('messages', () => {
  it('come out as they went in', () => {
    const p = still({ id: 7, pos: [12.5, 3.25, -80], vel: [-14.5, 0, 9.25], yaw: 2.5, hp: 0.4, engine: -0.25, salvo: 200, special: 3, move: 14, dash: 255, swarm: 0.6 });
    const back = decodePlayer(encodePlayer(p));
    expect(back).toMatchObject({ id: 7, pos: p.pos, vel: p.vel, aim: p.aim, salvo: 200, special: 3, move: 14, dash: 255, engine: -0.25 });
    expect(back.yaw).toBeCloseTo(2.5, 3); expect(back.hp).toBeCloseTo(0.4, 2);
    const foe = { id: 60_000, kind: 255, state: 'wind', move: 'breath', t: 1.25, pos: [1, 2, 3], yaw: -3, pitch: -12, roll: 58, hp: 0.5, strain: 1, phase: 2, spot: [9, 8, 7], joints: Array.from({ length: 60 }, (_, i) => (i % 3 ? i * 2.5 - 60 : NaN)) } as const;
    const many = Array.from({ length: 40 }, (_, i) => ({ ...foe, id: i, joints: [...foe.joints] })), s = decodeSnapshot(encodeSnapshot({ t: 1234.5, players: [p, p], foes: many }));
    expect(s.t).toBe(1234.5); expect(s.players).toHaveLength(2); expect(s.foes).toHaveLength(40);
    expect(s.foes[39]).toMatchObject({ id: 39, state: 'wind', move: 'breath', t: 1.25, pos: [1, 2, 3], strain: 1, phase: 2, spot: [9, 8, 7] });
    s.foes[39]!.joints.forEach((j, i) => { if (i % 3) expect(j).toBeCloseTo(foe.joints[i]!, 2); else expect(j).toBeNaN(); });
  });

  it('that are cut short throw instead of making something up', () => { expect(() => decodePlayer(encodePlayer(still()).slice(0, 20))).toThrow(); });

  it('names are safe to print', () => {
    expect(cleanName('  Ace\n\t Pilot  ')).toBe('Ace Pilot');
    expect(cleanName('x'.repeat(99))).toHaveLength(16);
    expect(cleanName('\u202egnorw\u0000')).toBe('gnorw');
    expect(cleanName('機動 太郎')).toBe('機動 太郎');
    expect(cleanName(42)).toBe('');
  });
});

describe('the battle', () => {
  it('is already going on when somebody joins', () => {
    const b = new Battle('t'), a = join(b, 'ANNA');
    run(b, 8);
    const late = join(b, 'BEN');
    run(b, 0.2);
    const w = late.of('welcome')[0]!;
    expect(w).toMatchObject({ you: 2, front: { n: 1 }, wave: { level: 1 } });
    expect(w.members.map((m) => m.name)).toEqual(['ANNA']);
    expect(w.time).toBeGreaterThan(7);
    expect(late.snaps.at(-1)!.foes.length).toBeGreaterThan(0);
    expect(a.of('member').at(-1)!.member.name).toBe('BEN');
  });

  it('gives two people with the same name two names, and scores back to those who return', () => {
    const b = new Battle('t'), one = join(b, 'ACE'), two = join(b, 'ACE', 'other');
    expect([one.seat.name, two.seat.name]).toEqual(['ACE', 'ACE 2']);
    one.seat.score = 500;
    b.leave(one.seat);
    const back = join(b);
    back.say({ k: 'hello', v: VERSION, key: 'key-ACE' });
    expect(back.seat.score).toBe(500);
  });

  it('gives the score back even if the old line dies after the new one is there', () => {
    const b = new Battle('t'), old = join(b, 'ACE');
    old.seat.score = 500;
    const back = join(b, 'ACE');
    expect(back.seat.name).toBe('ACE'); // and not ACE 2
    b.leave(old.seat);
    expect(back.seat.score).toBe(500);
    b.leave(back.seat);
    const again = join(b, 'ACE');
    expect(again.seat.score).toBe(500); // once, not twice
  });

  it('small monsters bite whoever stands still', () => {
    const b = new Battle('t'), p = join(b, 'ANNA');
    p.say({ k: 'launch', machine: MECH });
    const y = b.world.height(60, 0);
    run(b, 40, () => p.move({ pos: [60, y, 0] }));
    expect(p.of('wound').length).toBeGreaterThan(3);
    expect(p.of('wound').every((w) => w.damage > 0)).toBe(true);
  });

  it('lets people swap from a mech to a ship and back without losing anything', () => {
    const b = new Battle('t'), p = join(b, 'ANNA');
    p.say({ k: 'launch', machine: MECH }); p.move(); run(b, 0.2);
    expect(b.targets.map((t) => t.craft)).toEqual(['mecha']);
    p.seat.score = 900;
    p.say({ k: 'hangar' }); run(b, 0.2);
    expect(b.targets).toEqual([]);
    p.say({ k: 'launch', machine: SHIP }); p.move({ pos: [0, 30, 0] }); run(b, 0.2);
    expect(b.targets.map((t) => t.craft)).toEqual(['dreadnought']);
    expect(p.seat.score).toBe(900);
    expect(p.of('member').map((m) => m.member.machine?.craft ?? null)).toEqual([null, 'mecha', null, 'dreadnought']);
  });

  it('brings a new kaiju every fifth wave, announced ahead of time, and then moves on', () => {
    const b = new Battle('t'), p = join(b, 'ANNA');
    p.say({ k: 'launch', machine: MECH });
    const met: string[] = [], seeds = new Set<string>();
    for (let i = 0; i < 3000 && met.length < 2; i++) {
      p.move();
      run(b, 0.25);
      const k = b.beasts.find((f) => f.kaiju);
      if (k && !met.includes(k.kind.name + k.id)) { expect(b.level % 5).toBe(0); expect(b.threats[0]!.bp.name).toBe(k.kind.name); met.push(k.kind.name + k.id); seeds.add(b.threats[0]!.seed); }
      clear(b, p);
    }
    expect(met).toHaveLength(2);
    expect(seeds.size).toBe(2);
    expect(p.of('front').map((f) => f.front.n)).toContain(2);
    expect(p.seat.kaiju).toBeGreaterThanOrEqual(1);
    expect(p.of('burst').length).toBeGreaterThanOrEqual(1);
  }, 60_000);

  it('sends one more kaiju after every ten waves, and starts over after ten of them', () => {
    const b = new Battle('t'), p = join(b, 'ANNA');
    p.say({ k: 'launch', machine: MECH });
    for (const [level, many] of [[5, 1], [10, 1], [15, 2], [30, 3], [100, 10]] as const) {
      b.skipTo(level);
      const met = new Set<number>(), most = { at: 0 };
      run(b, 3 * many + 8, () => { p.move(); const pack = b.beasts.filter((f) => f.kaiju); for (const f of pack) met.add(f.pose().kind); most.at = Math.max(most.at, pack.length); });
      expect([...met].sort((x, y) => x - y)).toEqual(Array.from({ length: many }, (_, i) => KAIJU + i));
      expect(most.at).toBe(many);
      expect(b.threats).toHaveLength(many); expect(new Set(b.threats.map((t) => t.seed)).size).toBe(many);
    }
    expect(b.level).toBe(100);
    for (let i = 0; i < 60 && b.level === 100; i++) { clear(b, p); run(b, 1, () => p.move()); }
    expect(b.level).toBe(1);
    expect(p.of('clear').at(-1)!.level).toBe(100);
    expect(p.of('wave').at(-1)!.wave).toMatchObject({ level: 1, next: 4, kaiju: 1 });
    expect(b.beasts.some((f) => f.kaiju)).toBe(false);
  }, 60_000);

  it('hands out points to everybody who helped', () => {
    const b = new Battle('t'), one = join(b, 'ONE'), two = join(b, 'TWO');
    for (const p of [one, two]) { p.say({ k: 'launch', machine: MECH }); p.move(); }
    run(b, 6, () => { one.move(); two.move(); });
    const f = b.beasts.find((x) => x.alive)!;
    one.say({ k: 'hits', hits: [[f.id, Math.ceil(f.max * 0.6), 0, 0, 0, 1]] });
    two.say({ k: 'hits', hits: [[f.id, Math.ceil(f.max * 0.6), 0, 0, 0, 1]] });
    expect(one.seat.score).toBeGreaterThan(0); expect(two.seat.score).toBeGreaterThan(0);
    expect([one.seat.kills, two.seat.kills]).toEqual([0, 1]);
    run(b, 1);
    expect(b.beasts).not.toContain(f); // it once came back to life, and could be killed for points again and again
  });

  it('keeps going when somebody talks nonsense', () => {
    const b = new Battle('t'), p = join(b, 'ANNA');
    p.say({ k: 'launch', machine: MECH }); p.move(); run(b, 6, () => p.move());
    const foe = b.beasts[0]!, hp = foe.hp, throws = (f: () => void) => { try { f(); } catch { /* the host counts these */ } };
    for (const m of ['', '{', 'null', '[]', '7', '{"k":"hits"}', '{"k":"hits","hits":[null,[1],["x",1,1,1,1,1]]}', '{"k":"launch","machine":{"low":[1],"high":"x"}}', '{"k":"launch","machine":{"low":[0,0,0],"high":[1,1,1],"bp":{}}}', '{"k":"props","props":[[99999,5,1,1],[-1,5,1,1]]}', '{"k":"nope"}']) throws(() => b.hear(p.seat, m));
    throws(() => b.hear(p.seat, new Uint8Array(3)));
    p.move({ pos: [NaN, 0, 0] }); p.move({ pos: [1e9, 0, 0] });
    p.say({ k: 'hits', hits: [[foe.id, -500, 0, 0, 0, 1], [foe.id, NaN, 0, 0, 0, 1]] });
    expect(foe.hp).toBe(hp);
    // As far out as the last moon is fine, for somebody who flies there. Anything else is not.
    expect(p.seat.pos.length()).toBeLessThan(10_000);
    p.seat.allowance = 100;
    p.say({ k: 'hits', hits: [[foe.id, 1e12, 0, 0, 0, 1]] });
    expect(foe.max - foe.hp).toBeLessThanOrEqual(100);
    run(b, 1);
    expect(p.snaps.at(-1)!.players).toHaveLength(1);
  });

  it('knows a core from a hull, and tells the others how many drones it has left', () => {
    const b = new Battle('t'), p = join(b, 'ANNA'), q = join(b, 'BEN');
    p.say({ k: 'launch', machine: { ...SHIP, craft: 'swarm', hp: 7000 } }); q.say({ k: 'launch', machine: { ...SHIP, craft: 'blimp' as Machine['craft'], hp: 7000 } });
    p.move({ swarm: 0.4 }); q.move(); run(b, 0.2);
    expect(p.seat.machine).toMatchObject({ craft: 'swarm', hp: 1425 });
    expect(q.seat.machine).toMatchObject({ craft: 'mecha', hp: 1615 });
    expect(q.snaps.at(-1)!.players.find((o) => o.id === p.seat.id)!.swarm).toBeCloseTo(0.4, 2);
  });

  it('has kaiju that strike whole areas, and says where before it happens', () => {
    const b = new Battle('t'), p = join(b, 'ANNA');
    p.say({ k: 'launch', machine: MECH }); p.move(); b.skipTo(5);
    run(b, 12, () => p.move());
    const k = b.beasts.find((f) => f.kaiju)!, cues = () => p.of('cues').flatMap((c) => c.cues.map((cue) => ({ t: c.t, cue })));
    b.beasts = [k];
    for (const move of ['nova', 'rain', 'rupture'] as const) for (const hp of [1, 0.3]) {
      k.pos.set(0, 0, 40); k.yaw = Math.PI; k.vel.set(0, 0, 0); k.hp = k.max * hp; k.phase = k.due; k.strain = 0;
      p.news.length = 0; k.chain = 9; k.go('wind', move); // nothing strung on to it
      run(b, 6, () => { p.move(); b.beasts = [k]; if (k.state === 'chase') k.calm = 9; });
      const all = cues(), warned = all.filter((x) => x.cue[0] === 'warn'), struck = all.filter((x) => x.cue[0] === (move === 'rain' ? 'shot' : 'smite'));
      expect(struck.length, move).toBeGreaterThanOrEqual(move === 'nova' ? 1 : 10); expect(warned.length, move).toBe(struck.length);
      expect(JSON.stringify(all), move).not.toContain('null');
      for (const { cue } of warned) if (cue[0] === 'warn') expect(cue[3], `${move} gives time to get away`).toBeGreaterThan(move === 'nova' ? 1.3 : 0.75);
      for (const { t, cue } of struck) if (cue[0] === 'smite') {
        // What was marked is what is hit, when it was said to be.
        const mark = warned.filter((w) => w.cue[0] === 'warn' && Math.hypot(w.cue[1][0] - cue[1].at[0], w.cue[1][2] - cue[1].at[2]) < 0.1).map((w) => (w.cue[0] === 'warn' ? w.t + w.cue[3] - t : 9));
        expect(Math.min(...mark.map(Math.abs)), move).toBeLessThan(0.12);
        if (move === 'rupture') expect(cue[1].one).toBeTruthy();
      }
      if (move === 'rupture') expect(new Set(struck.map(({ cue }) => cue[0] === 'smite' && cue[1].one)).size).toBe(1);
    }
  });

  describe('a kaiju', () => {
    /** One of them, alone with ANNA, who cannot be hurt by standing around. */
    const meet = () => {
      const b = new Battle('t'), p = join(b, 'ANNA');
      p.say({ k: 'launch', machine: MECH }); p.move(); b.skipTo(5);
      run(b, 12, () => p.move());
      const k = b.beasts.find((f) => f.kaiju)!;
      b.beasts = [k];
      const wait = (s: number) => run(b, s, () => { p.move(); b.beasts = [k]; }), hit = (damage: number, shock = damage) => { p.seat.allowance = 1e9; p.say({ k: 'hits', hits: [[k.id, damage, 0, 0, 0, 1, shock]] }); };
      return { b, p, k, wait, hit };
    };

    /** It finishes what it is doing before it changes over. This is how long the longest attack takes the calmest of them. */
    const finish = Math.max(...Object.values(TIMES).map(([wind, act]) => wind / Math.min(...TEMPERS.map((t) => t.rage[0])) + act)) + 0.2;

    it('fights in three parts, and says so each time', () => {
      const { p, k, wait, hit } = meet();
      expect(k.phase).toBe(0);
      hit(k.max * 0.4, 0); wait(finish);
      expect(k.phase).toBe(1);
      hit(k.max * 0.35, 0); wait(finish);
      expect(k.phase).toBe(2);
      const news = p.of('phase');
      expect(news.map((n) => n.phase)).toEqual([1, 2]);
      for (const n of news) expect(n.cells).toBeGreaterThan(0); // something to get back on one's feet with
    });

    it('changes over right after the attack it is in, without stringing on another', () => {
      const { k, wait, hit } = meet();
      for (let i = 0; i < 10; i++) {
        k.hp = k.max; k.phase = k.chain = 0; k.go('act', 'rain'); const before = k.attacks;
        hit(k.max * 0.4, 0); wait(TIMES.rain![1] + 0.2);
        expect(k.phase).toBe(1); expect(k.move).toBe('roar'); expect(k.attacks).toBe(before + 1);
      }
    });

    it('goes down when it is thrown off balance, for a while, and is harder to throw the next time', () => {
      const { p, k, wait, hit } = meet(), first = k.footing;
      wait(0.1); if (k.state === 'arrive') wait(6);
      hit(100, 100); expect(k.strain).toBeGreaterThan(0); expect(k.state).not.toBe('reel');
      for (let i = 0; i < 60 && k.state !== 'reel'; i++) hit(first / 160, first / 40);
      expect(k.state).toBe('reel'); expect(p.of('reel')).toHaveLength(0); wait(0.1); expect(p.of('reel')[0]).toMatchObject({ foe: k.id, by: p.seat.id, cells: 3 });
      expect(softness({ state: 'reel', move: '', kaiju: k.kaiju })).toBeGreaterThan(1.3);
      wait(REEL + 1); expect(k.state).not.toBe('reel'); expect(k.strain).toBeLessThan(0.1); expect(k.footing).toBeGreaterThan(first);
    });

    it('finds its balance again when nobody pushes', () => {
      const { k, wait, hit } = meet();
      hit(200, k.footing * 0.5 > 800 ? 800 : k.footing * 0.5); const was = k.strain; expect(was).toBeGreaterThan(0);
      wait(9); expect(k.strain).toBeLessThan(was);
    });

    it('strings attacks together once it is hurt', () => {
      const { k, b, p } = meet(), longest = (phase: number) => {
        let most = 0;
        k.hp = k.max * (phase ? 0.3 : 1); k.phase = k.due;
        run(b, 60, () => { p.move(); b.beasts = [k]; k.strain = 0; most = Math.max(most, k.chain); });
        return most;
      };
      const { combo } = k.kaiju!.temper;
      expect(longest(0)).toBeLessThanOrEqual(combo[0]); expect(longest(2)).toBeLessThanOrEqual(combo[2]);
    });

    it('can hardly be hurt while it roars', () => { const { k } = meet(); expect(softness({ state: 'act', move: 'roar', kaiju: k.kaiju })).toBeLessThan(0.6); });
  });

  it('gives kaiju different tempers, the same one for the same blueprint', () => {
    const kinds = Array.from({ length: 40 }, (_, i) => { const { bp, title } = rollKaiju(`temper-${i}`); return [kaijuKind(bp, title), kaijuKind(bp, title)] as const; });
    for (const [a, b] of kinds) expect(a.temper).toBe(b.temper);
    expect(new Set(kinds.map(([a]) => a.temper.name)).size).toBe(TEMPERS.length);
  });

  it('leaves alone who is down, silent or in the hangar', () => {
    const b = new Battle('t'), p = join(b, 'ANNA');
    p.say({ k: 'launch', machine: MECH }); p.move(); run(b, 0.1);
    expect(b.targets).toHaveLength(1);
    run(b, 5);
    expect(b.targets).toHaveLength(0); // their tab went to sleep
    p.move(); run(b, 0.1);
    expect(b.targets).toHaveLength(1);
    p.say({ k: 'down' }); p.move(); run(b, 0.1);
    expect(b.targets).toHaveLength(0);
    expect(p.of('down')).toHaveLength(1);
  });

  it('turns people away when it is full', () => {
    const b = new Battle('t');
    for (let i = 0; i < 24; i++) expect(b.join({ send() {}, close() {} })).not.toBeNull();
    const p = join(b);
    expect(p.seat).toBeNull(); expect(p.closed).toEqual(['full']); expect(p.of('full')).toHaveLength(1);
  });

  it('has stone ones that strike as often as they should, and the tall one says where', () => {
    const b = new Battle('t'), p = join(b, 'ANNA');
    p.say({ k: 'launch', machine: GIANT }); p.move(); b.skipTo(1); run(b, 1, () => p.move());
    for (const [id, move, kind, times, marked] of [['cairn', 'slam', 'smite', 1, 0], ['cairn', 'throw', 'shot', 3, 0], ['menhir', 'slam', 'smite', 3, 3], ['menhir', 'spines', 'smite', 3, 3], ['menhir', 'throw', 'shot', 2, 0]] as const) {
      b.beasts = []; b.spawn(id, new THREE.Vector3(0, b.world.height(0, 14), 14));
      const f = b.beasts[0]!; f.yaw = Math.PI; f.go('chase'); p.news.length = 0; f.go('wind', move);
      run(b, 6, () => { p.move(); b.beasts = [f]; if (f.state === 'chase') f.calm = 9; });
      const cues = p.of('cues').flatMap((c) => c.cues), hits = cues.filter((c) => c[0] === kind);
      expect(hits.length, `${id} ${move}`).toBe(times); expect(cues.filter((c) => c[0] === 'warn').length, `${id} ${move}`).toBe(marked); expect(JSON.stringify(cues), `${id} ${move}`).not.toContain('null');
      // It falls over once, so whoever lies along its length is hit once.
      if (id === 'menhir' && move === 'slam') expect(new Set(hits.map((c) => c[0] === 'smite' && c[1].one)).size).toBe(1);
    }
  });

  it('monsters fight, and every number they send makes sense', () => {
    const b = new Battle('fight'), p = join(b, 'ANNA'), q = join(b, 'BEN');
    p.say({ k: 'launch', machine: MECH }); q.say({ k: 'launch', machine: SHIP });
    const kinds = new Set<string>(), moves = new Set<string>();
    for (const level of [4, 8, 13, 11, 5, 10, 15, 20]) {
      b.skipTo(level);
      run(b, 45, () => {
        const a = b.time * 0.2;
        p.move({ pos: [Math.sin(a) * 60, b.world.height(Math.sin(a) * 60, Math.cos(a) * 60), Math.cos(a) * 60], vel: [12 * Math.cos(a), 0, -12 * Math.sin(a)] });
        q.move({ pos: [-Math.sin(a) * 80, 30, Math.cos(a) * 80], yaw: a });
        for (const f of b.beasts) { kinds.add(f.kind.id); if (f.state === 'act') moves.add(`${f.kind.id}:${f.move}`); }
      });
      const { players, foes } = p.snaps.at(-1)!;
      expect(players).toHaveLength(2); expect(foes.length).toBeGreaterThan(0);
    }
    for (const s of p.snaps) for (const f of s.foes) { expect([...f.pos, f.yaw, f.hp].every(Number.isFinite), `${f.kind} ${f.state} ${f.move}`).toBe(true); expect(Math.hypot(f.pos[0], f.pos[2])).toBeLessThan(400); }
    // Some only come early on if somebody is there who is made for them.
    const c = new Battle('suited'), r = join(c, 'CLEO'), s = join(c, 'DAN');
    r.say({ k: 'launch', machine: GIANT }); s.say({ k: 'launch', machine: ANIMAL });
    for (const level of [4, 7]) {
      c.skipTo(level);
      run(c, 45, () => {
        const a = c.time * 0.1;
        for (const [who, far] of [[r, 30], [s, 70]] as const) who.move({ pos: [Math.sin(a) * far, c.world.height(Math.sin(a) * far, Math.cos(a) * far), Math.cos(a) * far] });
        for (const f of c.beasts) { kinds.add(f.kind.id); if (f.state === 'act') moves.add(`${f.kind.id}:${f.move}`); }
      });
    }
    for (const snap of r.snaps) for (const f of snap.foes) expect([...f.pos, f.yaw, f.hp].every(Number.isFinite), `${f.kind} ${f.state} ${f.move}`).toBe(true);
    expect(JSON.stringify(r.of('cues'))).not.toContain('null');
    expect([...kinds].sort()).toEqual(['brute', 'cairn', 'colossus', 'flicker', 'hive', 'jackal', 'kaiju', 'menhir', 'rampart', 'razorback', 'scarab', 'skitter', 'spitter', 'wraith', 'wyrm']);
    expect(p.of('wound').length + q.of('wound').length + p.of('cues').flatMap((c) => c.cues).filter((c) => c[0] === 'smite' || c[0] === 'shot').length).toBeGreaterThan(30);
    expect(moves.size).toBeGreaterThan(8);
    expect(JSON.stringify(p.of('cues'))).not.toContain('null'); // that is how a NaN looks in JSON
  }, 120_000);
});
