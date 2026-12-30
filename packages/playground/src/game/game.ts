import * as THREE from 'three';
import type { Blueprint } from '#engine';
import type { Craft } from '../roster.ts';
import { HOME, planetOf, type Site } from '../content/planets.ts';
import { DRIVE } from '../content/weapons.ts';
import { kaijuIn } from '../content/waves.ts';
import { Link } from '../net/link.ts';
import { FLAG, type Cue, type Front, type Member, type PlayerState, type Score, type ToPlayer, type WaveInfo, type WorldInfo } from '../net/protocol.ts';
import { AnimechPilot } from './animech.ts';
import { outfit, type Shooter, type Weapons } from './arsenal.ts';
import { board, walks } from './board.ts';
import { Cues } from './cues.ts';
import { Debris } from './debris.ts';
import { Effects, FIRE, WHITE, scatter } from './effects.ts';
import { DreadmechPilot } from './dreadmech.ts';
import { ExoPilot } from './exo.ts';
import { Flight } from './flight.ts';
import { Foes, type Foe } from './foes.ts';
import { Ghost } from './ghost.ts';
import { sweep, sweepAll } from './hit.ts';
import { onFoot } from './hull.ts';
import { Input } from './input.ts';
import { MIGHT, clamp, type Controls, type MechPilot, type ShipPilot } from './pilot.ts';
import { across, lightning } from './ray.ts';
import { Rig } from './rig.ts';
import { Shield } from './shield.ts';
import { Shots, type Extra } from './shots.ts';
import { Sound } from './sound.ts';
import { arm } from './swarm.ts';
import { ROW, View } from './view.ts';
import { Climate } from './weather.ts';
import type { World } from './world.ts';

/** The battle never stops. These only say what this player is doing meanwhile. In `menu` and over the star `map` the machine is left alone, but it is out there. */
export type Mode = 'join' | 'hangar' | 'fight' | 'menu' | 'map' | 'down';

export interface Tag { p: THREE.Vector3; text: string; age: number; kind: 'hit' | 'weak' | 'heal' | 'poor' | 'strong'; drift: number }
interface Cell { p: THREE.Vector3; v: THREE.Vector3; age: number }
type Late = { t: number } & ({ cues: readonly Cue[] } | { wound: Extract<ToPlayer, { k: 'wound' }> });

/** How hard a hit lands. A ship cannot dodge and has the hull for it, a core has neither. A dreadmech is hit by everything there is, and most of it bounces off. */
const TENDER: Record<Craft, number> = { mecha: 1.2, dreadmech: 0.8, animech: 1.15, exo: 1.1, dreadnought: 1.9, swarm: 1.5 };
/** Part of a hit that somebody in the middle of a blow does not feel. */
const BRACE = 0.24;
/** The same for a dreadmech, which does not dodge at all. A charge counts as well. */
const BULWARK = 0.42;
/** What the scenery feels of their guns. */
const WRECKER: Record<Craft, number> = { mecha: 1, dreadmech: 2.4, animech: 1, exo: 1, dreadnought: 3, swarm: 1.4 };
/** How far repair cells fly to come to a machine, and how close they have to be to count. */
const PULL: Record<Craft, number> = { mecha: 14, dreadmech: 40, animech: 16, exo: 14, dreadnought: 66, swarm: 40 }, GRAB: Record<Craft, number> = { mecha: 3.4, dreadmech: 13, animech: 5, exo: 2.4, dreadnought: 20, swarm: 6 };
/** Nothing closer to the middle of the own machine than this is worth aiming at. */
const NEAR: Record<Craft, number> = { mecha: 5, dreadmech: 14, animech: 8, exo: 1.6, dreadnought: 30, swarm: 11 };
const CALL: Record<Craft, string> = { mecha: '出撃 // SORTIE', dreadmech: '総員配置 // ALL HANDS', animech: '野生解放 // OFF THE LEASH', exo: '着装 // SUIT UP', dreadnought: '抜錨 // WEIGH ANCHOR', swarm: '群飛 // SWARM OUT' };

const STILL: Controls = { x: 0, z: 0, up: false, down: false, boost: false, dash: false, jump: false, yaw: 0, pitch: 0, busy: false };
const SPARK = new THREE.Vector3(1, 0.7, 0.3), LEAF = new THREE.Vector3(0.3, 0.55, 0.2), HEAL = new THREE.Vector3(0.3, 1, 0.6), LAMP = new THREE.Vector3(0.62, 0.64, 0.7), BRIGHT = LAMP.clone().multiplyScalar(2.3);
const ALARM = new THREE.Vector3(1, 0.34, 0.14);
const v = new THREE.Vector3();

/** What this page adds to the battle: the own machine, and a picture of everything else. */
export class Game implements Shooter {
  readonly mine = true;
  readonly view: View;
  readonly rig: Rig;
  readonly input: Input;
  readonly sound = new Sound();
  readonly effects: Effects;
  readonly shots: Shots;
  readonly foes: Foes;
  readonly cues: Cues;
  readonly debris: Debris;
  readonly flight: Flight;
  readonly climate: Climate;
  readonly link: Link;
  pilot!: MechPilot | ShipPilot;
  arsenal!: Weapons;
  shield!: Shield;
  mode: Mode = 'join';

  /** Number the server gave us. */
  me = 0;
  name = '';
  readonly members = new Map<number, Member>();
  readonly ghosts = new Map<number, Ghost>();
  readonly scores = new Map<number, Score>();
  wave: WaveInfo = { level: 0, left: 0, next: 5, kaiju: 1, rest: true };
  front: Front = { n: 0, planet: HOME, site: planetOf(HOME).sites[0]!.id, seed: '' };
  /** Number of the map that the front is on. All that the server says is measured on that one. */
  base = 0;
  /** Metres over the ground from the own machine to the middle of the front. */
  distance = 0;
  /** The battle of another planet has let us in. */
  arrived = true;
  /** How the war goes everywhere else. */
  atlas: WorldInfo[] = [];

  combo = 0;
  private comboLeft = 0;
  /** 0..100. Full, it can be spent on a few seconds of overdrive, see `DRIVE`. */
  sync = 0;
  /** What the guns point at, and the monster nearest to it. */
  readonly aim = new THREE.Vector3();
  lock: Foe | null = null;
  private safe = 0;
  private cells: Cell[] = [];
  private late: Late[] = [];
  /** When the last frame was. A tab in the background gets messages but no frames. */
  private woke = 0;
  /** Things for the interface to draw. */
  tags: Tag[] = [];
  hurts: { from: THREE.Vector3; age: number }[] = [];
  /** 1 right after a hit, then falls. */
  marker = 0;
  markerWeak = false;
  private turntable = 0;
  /** Seconds since the own machine was lost. */
  downFor = 0;
  /** When the machine last blinked red. Many small hits must not make it flicker. */
  private reddened = 0;
  /** Seconds that it still faces its target after the last shot. */
  private busy = 0;
  /** Seconds left in which a hit goes right past it, because it has just dashed. */
  private slip = 0;
  /** Integrity that was lost a moment ago, and seconds until it is gone for good. A blade that finds its mark wins it back. */
  grudge = 0;
  private cooling = 0;
  /** Who is on fire, for how long, and how much of that is still to come. */
  private fires = new Map<Foe, { left: number; pool: number; color: THREE.Vector3; tick: number }>();
  /** Mount whose part lights up in the hangar. */
  picked: string | null = null;

  onMode: (m: Mode) => void = () => {};
  onBanner: (title: string, sub: string, kind?: 'warn' | 'good') => void = () => {};
  /** A line for the list of what happened. */
  onNews: (text: string, kind?: 'warn' | 'good') => void = () => {};
  /** The battle has moved to another place. */
  onFront: () => void = () => {};
  /** Out of the jump, over another planet. */
  onArrive: () => void = () => {};
  /** The line came up or broke. `why` is set if the server does not want us. */
  onLine: (open: boolean, why: 'full' | 'version' | null) => void = () => {};

  constructor(canvas: HTMLCanvasElement, key: string) {
    this.view = new View(canvas);
    this.rig = new Rig(this.view);
    this.input = new Input(canvas);
    this.effects = new Effects(this.view);
    this.shots = new Shots(this);
    this.foes = new Foes(this);
    this.cues = new Cues(this);
    this.debris = new Debris(this.view, () => this.world, this.effects);
    this.flight = new Flight(this);
    this.climate = new Climate(this);
    this.link = new Link(undefined, key);
    this.view.orb.onWorld = (w) => {
    // Only at the front everybody has to agree on what still stands. A ship is up against the same towers with a third of the guns per ton. It should still feel like a ship.
    if (w.index === this.base) w.report = (p, amount, from) => this.link.break(p.n, amount * WRECKER[this.pilot.craft], from.x, from.z);
    w.onCollapse = (p) => {
      if (w !== this.world) return;
      const at = new THREE.Vector3(p.x, p.base, p.z), wide = Math.min(16, Math.hypot(...p.half) + p.round), near = at.distanceTo(this.view.camera.position);
      if (p.soft && wide < 5) {
        // A tree snaps, a car goes up in a ball of fire. Far away that is a puff of dust.
        if (near > 180) return;
        this.effects.puff(at, 0.4 + wide * 0.4, near < 90 ? 5 : 2);
        if (p.what === 'metal') { this.effects.explode(at.clone().setY(at.y + 0.6), 0.9 + wide * 0.7, FIRE, { smoke: near < 60 }); this.sound.boom(at, 1.5 + wide * 0.6); }
        else { this.sound.play('crack', at, 0.5); if (near < 90) for (let i = 0; i < 4; i++) this.view.sprites.emit('spark', at.clone().setY(at.y + 1.6), { size: 0.09, color: LEAF, life: 0.7, vel: scatter(0).multiplyScalar(8), gravity: 14 }); }
        return;
      }
      this.effects.puff(at, 2 + p.r, 16);
      this.effects.explode(at.clone().setY(at.y + (p.top - at.y) * 0.4), 2 + Math.min(10, p.r) * 0.6);
      this.sound.boom(at, 6);
      if (at.distanceTo(this.pilot.pos) < 70) this.rig.shake(0.16);
    };
    };
    this.input.onRelease = () => this.toMenu();
    this.link.onMessage = (m) => this.hear(m);
    this.link.onLost = (why) => { this.onLine(false, why); };
    this.settle(this.front, []);
  }

  private setMode(m: Mode) { this.mode = m; this.input.enabled = m === 'fight'; if (m !== 'fight') { this.input.release(); this.sound.engine(0, false); } this.onMode(m); }

  get score() { return this.scores.get(this.me)?.score ?? 0; }
  get level() { return Math.max(1, this.wave.level); }
  /** Is the own machine out there? */
  get out() { return this.mode === 'fight' || this.mode === 'menu' || this.mode === 'map'; }

  /** The place on the map that everything is measured on right now: the one of the front, or whatever the machine is flying over. */
  get world(): World { return this.view.orb.world(); }
  /** The place that the kaiju are at. */
  get field(): World { return this.view.orb.world(this.base); }
  get site(): Site { const { sites } = this.view.orb.globe; return sites[this.base] ?? sites[0]!; }
  /** On the map of the front. */
  get near() { return this.view.orb.here === this.base; }
  /** At the front, or as good as. */
  get close() { return this.near && this.distance < 420; }

  /** All machines on the field, the own one first. */
  *machines() { yield this.pilot; for (const g of this.ghosts.values()) if (g.here) yield g.pilot; }
  machine(id: number) { return id === this.me ? this.pilot : this.ghosts.get(id)?.pilot ?? null; }

  /* ---- what the server says ---- */

  private hear(m: ToPlayer) {
    if (performance.now() - this.woke > 2000) {
      // Nobody is looking. Keep the books, and leave out everything that would only pile up until somebody does.
      if (m.k === 'cues' || m.k === 'wound') return;
      if (m.k === 'kill' || m.k === 'burst') { const foe = this.foes.get(m.foe); if (foe) this.foes.end(foe); return; }
    }
    switch (m.k) {
      case 'welcome': {
        this.me = m.you;
        for (const id of [...this.ghosts.keys()]) this.dismiss(id);
        this.members.clear();
        this.late = [];
        this.link.fresh(); this.link.planet = m.front.planet;
        this.foes.clear(); this.foes.trim(m.threats.length); this.cues.clear();
        const moved = m.front.planet !== this.view.orb.planet.id, same = m.front.seed === this.front.seed && !m.fallen.length && !this.field.props.some((p) => p.falling >= 0);
        if (!same) this.settle(m.front, m.fallen);
        this.arrived = true;
        // Nobody jumped, but this is somewhere else than before.
        if (!same && this.flight.mode !== 'warp' && (moved || !this.out)) { this.land(); if (this.out) { this.toPad(); this.rig.snap(this.pilot); } }
        this.climate.hear(m.weather, moved); this.atlas = m.atlas;
        this.wave = m.wave;
        for (const x of m.members) this.meet(x);
        this.tally(m.scores);
        m.threats.forEach((t, i) => this.foes.expect(i, m.wave.kaiju, t));
        // Back after the line broke: carry on as if nothing had happened.
        if (this.name) this.link.say({ k: 'name', name: this.name });
        if (this.out) this.link.say({ k: 'launch', machine: this.pilot.machine });
        this.onLine(true, null);
        break;
      }
      case 'member': {
        const known = this.members.get(m.member.id);
        if (!known && m.member.id !== this.me) this.onNews(`${m.member.name} joined`);
        this.meet(m.member);
        break;
      }
      case 'left': { const o = this.members.get(m.id); if (o) this.onNews(`${o.name} left`); this.members.delete(m.id); this.scores.delete(m.id); this.dismiss(m.id); break; }
      case 'scores': this.tally(m.scores); break;
      case 'wave': this.wave = m.wave; break;
      case 'threat': this.foes.expect(m.nth, m.of, m.threat); break;
      case 'front': this.march(m.front); break;
      case 'weather': this.climate.hear(m.weather); break;
      case 'atlas': this.atlas = m.atlas; break;
      case 'begin': this.begin(m.count, m.level, m.heavy); break;
      case 'clear':
        if (m.freed) { const { name, jp } = this.view.orb.planet; this.onBanner(`${name} IS FREE`, `${jp} 解放 // +${m.bonus.toLocaleString('en')}`, 'good'); this.onNews(`The last wave on ${name} is beaten. They will be back.`, 'good'); }
        else this.onBanner(`WAVE ${m.level} CLEAR`, `+${m.bonus}`, 'good');
        if (this.pilot.alive) this.pilot.hp = Math.min(this.pilot.tuning.hp, this.pilot.hp + this.pilot.tuning.hp * 0.12);
        break;
      case 'fell': { const { field } = this, p = field.props[m.prop]; if (p && field.ready && this.near) field.topple(p, m.tilt[0], m.tilt[1]); else field.flatten([m.prop]); break; }
      case 'kill': {
        const foe = this.foes.get(m.foe);
        if (m.by === this.me) { this.combo++; this.comboLeft = 5; }
        if (!foe) break;
        this.drop(foe.center, m.cells);
        this.burst(foe);
        break;
      }
      case 'dying': {
        const mine = m.points.find(([id]) => id === this.me)?.[1], by = m.by === this.me ? 'you' : this.members.get(m.by)?.name;
        if (m.by === this.me) { this.combo++; this.comboLeft = 5; }
        this.onBanner(`${m.name} DOWN`, mine ? `撃破 // +${mine.toLocaleString('en')}` : '撃破', 'good');
        this.onNews(`${m.name} destroyed${by ? `, last hit by ${by}` : ''}`, 'good');
        break;
      }
      case 'burst': { const foe = this.foes.get(m.foe); if (foe) { this.drop(foe.center, m.cells); this.burst(foe); } break; }
      case 'phase': {
        const foe = this.foes.get(m.foe);
        if (foe) this.drop(foe.center, m.cells);
        this.onNews(`${m.name} enters phase ${m.phase + 1}`, 'warn');
        if (this.foes.bosses.length < 3) this.onBanner(`PHASE ${m.phase + 1}`, `${m.phase > 1 ? '最終形態' : '激昂'} // ${m.name}`, 'warn');
        break;
      }
      case 'reel': {
        const by = m.by === this.me ? 'you' : this.members.get(m.by)?.name, foe = this.foes.get(m.foe);
        if (foe) this.drop(foe.center, m.cells);
        if (m.by === this.me) this.sync = Math.min(100, this.sync + 12);
        this.onNews(`${m.name} staggered${by ? ` by ${by}` : ''}`, 'good');
        if (this.foes.bosses.length < 3) this.onBanner('BREAK', '体勢崩壊 // EXTRA DAMAGE', 'good');
        break;
      }
      case 'down': if (m.id !== this.me) { this.ghosts.get(m.id)?.fall(); this.onNews(`${this.members.get(m.id)?.name ?? 'Someone'} was shot down by ${m.by}`, 'warn'); } break;
      case 'pop': this.shots.pop(m.shot); break;
      case 'cues': this.late.push({ t: m.t, cues: m.cues }); break;
      case 'wound': this.late.push({ t: m.t, wound: m }); break;
      case 'full': break; // the line closes right after this, and says why
    }
  }

  private tally(list: readonly Score[]) { this.scores.clear(); for (const s of list) this.scores.set(s.id, s); }

  private meet(m: Member) {
    this.members.set(m.id, m);
    if (m.id === this.me) return;
    const old = this.ghosts.get(m.id);
    // Launching the same machine again is common, and building one takes a moment.
    if (old && m.machine && JSON.stringify(old.member.machine) === JSON.stringify(m.machine)) { old.revive(); return; }
    this.dismiss(m.id);
    if (m.machine) this.ghosts.set(m.id, new Ghost(this, m));
  }
  private dismiss(id: number) { this.ghosts.get(id)?.dispose(); this.ghosts.delete(id); }

  /** Gets the place ready that the battle is in, and the planet around it. */
  private settle(front: Front, fallen: readonly number[]) {
    const { orb } = this.view, moved = front.planet !== orb.planet.id;
    this.sweep();
    if (moved) orb.settle(planetOf(front.planet));
    const { sites } = orb.globe, i = Math.max(0, sites.findIndex((s) => s.id === front.site));
    this.front = front;
    this.base = orb.keep = i;
    // It may have been there before, and in ruins. By now somebody has built it up again.
    orb.raze(i);
    this.field.flatten(fallen);
    if (moved || !this.pilot) this.paint();
  }
  /** Everything that lies or flies around belongs to one map. */
  private sweep() {
    this.foes.clear(); this.shots.clear(); this.cues.clear(); this.debris.clear();
    this.cells = []; this.tags = []; this.hurts = []; this.lock = null; this.fires.clear();
  }
  private paint() { const { planet, globe, here } = this.view.orb; this.effects.setGround(planet.ground.colors[globe.sites[here]?.soil[0] ?? 'primary'] ?? planet.ground.colors.primary!); }
  /** To the front, at once. Only for when nobody can see it. */
  private land() { const { orb } = this.view; if (orb.here !== this.base) { this.sweep(); this.view.sprites.clear(); orb.go(this.base); } this.distance = 0; this.paint(); if (this.pilot && !this.out) this.toPad(); }

  /** Changes to another map, and takes everything along that is still of use there. */
  take(i: number) {
    const { view, pilot, rig } = this, { orb } = view, away = this.near;
    if (i === orb.here) return;
    if (away) this.sweep(); else { this.shots.clear(); this.debris.clear(); }
    const h = orb.go(i).here(pilot.pos);
    rig.hop(h); pilot.hop(h); pilot.actor.settle(); h.point(this.aim); this.arsenal.hop?.(h);
    for (const g of this.ghosts.values()) { h.here(g.pilot.pos); g.pilot.hop(h); g.arsenal.hop?.(h); }
    view.sprites.hop(h);
    this.lock = null;
    this.paint();
  }
  /** Keeps up with a machine that is over this spot, measured from the middle of the planet. Around the front its own map is the only one that counts. */
  follow(at: THREE.Vector3) {
    const { orb } = this.view, { globe: { charts }, globe, here } = orb, n = at.clone().normalize(), to = (i: number) => charts[i]!.arc(charts[i]!.up, n);
    this.distance = to(this.base);
    if (this.distance < (this.near ? 780 : 660)) { this.take(this.base); return; }
    const best = globe.nearest(n);
    if (best !== here && (this.near || to(best) < to(here) - 80)) this.take(best);
  }

  private march(front: Front) {
    const { pilot, out } = this, there = this.close && !this.flight.on;
    this.settle(front, []);
    if (out && pilot.alive) {
      pilot.hp = pilot.tuning.hp; this.safe = 3;
      this.follow(this.view.orb.chart.toPlanet(pilot.pos, new THREE.Vector3()));
      // Whoever was in the fight goes along to the next one. Whoever was somewhere else stays there.
      if (there) { this.safe = 12; this.flight.hop(); }
    } else { this.land(); this.onFront(); }
    this.onBanner(`FRONT ${front.n}`, this.site.name, 'good');
    this.onNews(`The kaiju have moved on to ${this.site.name}`);
  }

  /** Off to another planet. */
  jump(planet: string) {
    if (this.mode === 'map') this.resume();
    if (!this.out || planet === this.view.orb.planet.id || !this.flight.ready) return;
    this.arrived = false; this.safe = 99;
    this.flight.jump(planet);
    this.onBanner('FTL JUMP', `跳躍 // ${planetOf(planet).name}`, 'good');
  }
  toMap() { if (this.mode === 'fight' && this.flight.ready) this.setMode('map'); }

  private begin(count: number, level: number, heavy: string | null) {
    const n = kaijuIn(level), [k] = this.foes.next;
    this.sound.play(n ? 'roar' : 'wave', null, 1.2);
    if (n > 1) this.onBanner(`${n} KAIJU`, `怪獣${'一二三四五六七八九十'[n - 1]}体 接近 // ${this.foes.next.slice(0, 3).map((x) => x.name).join(', ')}${n > 3 ? ' ...' : ''}`, 'warn');
    else if (n && k) { this.onBanner(k.name, `怪獣 接近 // ${k.title}`, 'warn'); this.onNews(`${k.temper.name}: ${k.temper.say}`, 'warn'); }
    else if (heavy) this.onBanner('WARNING', `巨獣 接近 // ${heavy}`, 'warn');
    else this.onBanner(`WAVE ${level}`, `第${level}波 // ${count} HOSTILES`);
  }

  /* ---- the own machine ---- */

  /** Puts a build on the pad. Throws if it cannot be built. */
  prepare(craft: Craft, bp: Blueprint) {
    const next = board(this.view, craft, bp, outfit(craft), 8);
    this.pilot?.dispose();
    this.pilot = next;
    this.pilot.alive = false;
    this.arsenal = arm(this, this.pilot, this);
    this.shield = new Shield(this.pilot);
    this.toPad();
  }

  /** In the hangar it stands in the middle. In the battle everybody starts from a place of their own around it. */
  private toPad() {
    const { pilot, world } = this, mech = onFoot(pilot.craft), a = this.me * 2.4, r = this.out ? (pilot.craft === 'dreadmech' ? 20 : mech ? 9 : 26) : 0, x = Math.sin(a) * r, z = Math.cos(a) * r;
    pilot.pos.set(x, world.height(x, z) + (mech ? 0.35 : this.out ? Math.max(40, 32 - pilot.box.min.y) : this.berth), z);
    pilot.vel.set(0, 0, 0);
    pilot.actor.unit.object.visible = true;
    pilot.placeBalls();
  }

  /** How high a machine that flies hangs over the pad in the hangar. A deep keel needs more room. */
  private get berth() { return Math.max(24, 9 - this.pilot.box.min.y); }

  launch() {
    const { pilot, rig } = this;
    this.sound.start();
    this.tags = []; this.hurts = [];
    Object.assign(pilot, { hp: pilot.tuning.hp, energy: 100, spent: false, alive: true, overdrive: 0 });
    if ('engine' in pilot) pilot.engine = 0.35;
    this.arsenal = arm(this, pilot, this);
    this.shield.reset();
    Object.assign(this, { combo: 0, sync: 0, safe: 3, downFor: 0 });
    this.flight.clear();
    this.land();
    this.setMode('fight');
    this.toPad();
    // Side-on to the sun, so that the machine is lit and the sky still glows.
    rig.yaw = pilot.heading = pilot.actor.yaw = ((this.view.look.lightYaw - 78) * Math.PI) / 180;
    rig.pitch = onFoot(pilot.craft) ? 0.06 : 0.16;
    rig.snap(pilot);
    this.link.say({ k: 'launch', machine: pilot.machine });
    this.input.capture();
    this.sound.play('drive', null, 1);
    this.onBanner(pilot.bp.name, CALL[pilot.craft], 'good');
  }

  enter(name: string) { this.name = name; this.link.say({ k: 'name', name }); this.sound.start(); if (this.mode === 'join') this.setMode('hangar'); }
  toMenu() { if (this.mode === 'fight') this.setMode('menu'); }
  resume() { if (this.mode === 'menu' || this.mode === 'map') { this.setMode('fight'); this.input.capture(); } }
  toHangar() {
    if (this.mode === 'hangar') return;
    this.link.say({ k: 'hangar' });
    this.pilot.alive = false; this.pilot.overdrive = 0;
    this.lock = null; this.tags = []; this.hurts = [];
    this.flight.clear();
    this.setMode('hangar');
    this.land(); this.toPad();
  }

  /** What the others get to know about the own machine. */
  private get state(): PlayerState | null {
    const { pilot, arsenal } = this;
    if (!this.out || !pilot.alive) return null;
    const flags = FLAG.on | (this.firing ? FLAG.fire : 0) | (pilot.boosting ? FLAG.boost : 0) | (pilot.grounded ? FLAG.ground : 0) | (pilot.overdrive > 0 ? FLAG.overdrive : 0) | (this.shield.up ? FLAG.guard : 0);
    return {
      id: this.me, flags, site: this.view.orb.here, pos: pilot.pos.toArray(), vel: pilot.vel.toArray(), yaw: pilot.heading, aim: this.aim.toArray(), hp: pilot.hp / pilot.tuning.hp, engine: 'engine' in pilot ? pilot.engine : 0,
      salvo: arsenal.used.salvo, special: arsenal.used.special, move: arsenal.move ?? 0, dash: pilot.dashes, swarm: arsenal.share ?? 0,
    };
  }
  private firing = false;
  /** When each machine last left an outline of itself. */
  private echoes = new WeakMap<object, number>();
  /** Seconds that the own machine still holds its breath, because its blade went through something. */
  private hitch = 0;

  /* ---- damage ---- */

  /** The player hits a monster. The number shows at once, the server takes it off a moment later. */
  strike(foe: Foe, amount: number, at: THREE.Vector3, dir: THREE.Vector3, weak: boolean, x: Extra = {}) {
    if (!foe.alive || !this.pilot.alive) return;
    const dealt = amount * (this.pilot.overdrive > 0 ? DRIVE.power : 1) * (weak ? x.crit ?? 2 : 1) * (0.92 + Math.random() * 0.16);
    this.deal(foe, dealt, at, x.pull ? dir.clone().negate() : dir, weak, x.shock ?? 1);
    if (x.burn) this.ignite(foe, dealt * 0.1 * x.burn, x.burn, x.color ?? foe.glow);
    if (!x.chain) return;
    // On to whoever stands next to it, a little weaker each time.
    let from = at, part = dealt;
    const met = new Set([foe]);
    for (let i = 0; i < x.chain; i++) {
      let next: Foe | null = null, near = 22;
      for (const f of this.foes.live) if (f.solid && !met.has(f)) { const d = f.center.distanceTo(from) - f.reach; if (d < near) { near = d; next = f; } }
      if (!next) break;
      met.add(next); part *= 0.6;
      lightning(this, from, next.center, x.color ?? foe.glow, 0.16);
      this.sound.play('spark', next.center, 0.6);
      this.deal(next, part, next.center.clone(), v.subVectors(next.center, from).normalize().clone(), false, 1);
      from = next.center.clone();
    }
  }

  private deal(foe: Foe, amount: number, at: THREE.Vector3, dir: THREE.Vector3, weak: boolean, shock: number) {
    // Every class of monster has a machine that is made for it, see `content/matchups.ts`.
    const dealt = amount * foe.soft * foe.power, { verdict } = foe, kind = weak ? 'weak' : verdict === 'even' ? 'hit' : verdict;
    this.link.hit(foe.id, dealt, weak, dir.x, dir.y, dir.z, dealt * shock);
    foe.blinkWhite();
    this.marker = 1; this.markerWeak = weak;
    if (this.pilot.overdrive <= 0) this.sync = Math.min(100, this.sync + (Math.min(dealt, foe.kind.hp) / this.pilot.tuning.damage) * DRIVE.gain * (this.pilot.craft === 'exo' ? 0.75 : 1));
    // Small hits on the same spot add up to one number.
    const near = this.tags.find((t) => t.kind !== 'heal' && t.age < 0.22 && t.p.distanceTo(at) < 2.5 + foe.kind.radius);
    if (near) { near.text = String(Number(near.text) + Math.round(dealt)); near.kind = kind === 'weak' || near.kind === 'weak' ? 'weak' : kind; } else if (this.tags.length < 50) this.tags.push({ p: at.clone(), text: String(Math.round(dealt)), age: 0, kind, drift: Math.random() - 0.5 });
    this.sound.play(weak ? 'crit' : 'hit');
  }

  /** Sets a monster on fire, or feeds the fire. `pool` is all the damage that is still to come out of it, 0 for the fires of others. */
  ignite(foe: Foe, pool: number, seconds: number, color: THREE.Vector3) {
    const f = this.fires.get(foe);
    if (f) { f.pool += pool; f.left = Math.max(f.left, seconds); } else this.fires.set(foe, { left: seconds, pool, color, tick: 0.3 });
  }
  private smoulder(dt: number) {
    const { sprites } = this.view;
    for (const [foe, f] of this.fires) {
      if (!foe.alive) { this.fires.delete(foe); continue; }
      const { p, r } = foe.balls[Math.floor(Math.random() * foe.balls.length)]!;
      if (Math.random() < dt * 26) sprites.emit('fire', p.clone().addScaledVector(scatter(-0.2), r * 0.9), { size: 0.5 + r * 0.35, grow: 0.5, color: f.color, life: 0.45, vel: { x: 0, y: 5, z: 0 } });
      f.left -= dt;
      if ((f.tick -= dt) > 0 && f.left > 0) continue;
      f.tick = 0.3;
      const part = f.left <= 0 ? f.pool : Math.min(f.pool, (f.pool * 0.3) / Math.max(0.3, f.left));
      f.pool -= part;
      if (part > 0.5 && this.pilot.alive) this.deal(foe, part, p.clone(), v.set(0, 0, 0), false, 0.3);
      if (f.left <= 0) this.fires.delete(foe);
    }
  }

  /** A blade goes through a monster. The cut stays visible for a moment, and the own machine stops for a blink: that is what makes it feel heavy. */
  bite(foe: Foe, amount: number, at: THREE.Vector3, dir: THREE.Vector3, along: THREE.Vector3, size: number, color: THREE.Vector3, heavy: boolean, mine: boolean, x: Extra = {}, weak = false, hold = heavy ? 0.115 : 0.055) {
    const { view: { sprites } } = this, long = size * (heavy ? 1.7 : 1.15);
    for (const [wide, tint, life] of [[0.5, color, 0.2], [0.18, WHITE, 0.13]] as const) sprites.emit('beam', at.clone().addScaledVector(along, long), { size: wide * (heavy ? 1.7 : 1), color: tint, life, axis: along.clone().multiplyScalar(-2 * long) });
    for (let i = 0; i < (heavy ? 16 : 9); i++) sprites.emit('spark', at, { size: 0.11, color, life: 0.2 + Math.random() * 0.25, vel: along.clone().multiplyScalar(-(20 + Math.random() * 45)).addScaledVector(scatter(), 9).addScaledVector(dir, 12), gravity: 30, drag: 2 });
    sprites.emit('burst', at, { size: 1.5 + size * (heavy ? 0.5 : 0.25), color, life: 0.12 });
    if (heavy) { sprites.emit('ring', at, { size: 2 + size * 0.4, grow: 3.4, color, life: 0.24 }); this.view.spark(at, 18, color, 0.12); }
    this.sound.play('bite', at, heavy ? 1.6 : 1);
    foe.stagger(dir, heavy ? 1 : 0.35);
    if (!mine) { if (x.burn) this.ignite(foe, 0, x.burn, x.color ?? color); return; }
    this.hitch = Math.max(this.hitch, hold);
    this.rig.shake(heavy ? 0.35 : 0.14);
    this.strike(foe, amount, at, dir, weak, x);
    this.rally(amount);
  }

  blast(at: THREE.Vector3, r: number, amount: number, except: Foe | null, shock = 1) {
    for (const f of [...this.foes.live]) {
      if (f === except || !f.solid) continue;
      const near = f.balls.reduce((best, b) => Math.min(best, b.p.distanceTo(at) - b.r), Infinity);
      if (near < r) this.strike(f, amount * (1 - Math.max(0, near) / r * 0.6), at.clone().lerp(f.center, 0.5), v.subVectors(f.center, at).normalize().clone(), false, { shock });
    }
    this.world.blast(at, r * 0.8, amount * 0.5);
  }

  private burst(foe: Foe) {
    const { kind, center } = foe, size = foe.kaiju ? 16 : kind.boss ? 11 : 1.2 + kind.radius * 1.1;
    this.debris.shatter(foe.actor, foe.vel, kind.boss ? 26 : 9 + kind.radius * 2.2, foe.glow);
    this.effects.explode(center.clone(), size, foe.glow);
    if (kind.boss) for (const b of foe.balls.slice(0, 14)) this.effects.explode(b.p.clone(), 4, foe.glow);
    const ground = this.world.height(center.x, center.z);
    if (center.y - ground < size * 1.5) this.effects.scorch(new THREE.Vector3(center.x, ground, center.z), size * 1.1, foe.glow);
    if (kind.boss) this.effects.shockwave(new THREE.Vector3(center.x, ground, center.z), size * 2.4);
    this.sound.boom(center, size);
    this.rig.shake(Math.max(0, (kind.boss ? 1 : 0.25) - center.distanceTo(this.pilot.pos) / 200));
    if (this.lock === foe) this.lock = null;
    this.foes.end(foe);
  }

  /** The own machine is hit. `steady` is for beams, which hurt a little every frame. */
  wound(amount: number, from: THREE.Vector3, shake: number, steady = false) {
    const { pilot } = this;
    if (!pilot.alive) return;
    if (this.safe > 0) { if (this.slip > 0 && !steady) this.graze(); return; }
    // Behind a swinging blade is a bad place to hit somebody. The heavier, the more so.
    const brace = pilot instanceof DreadmechPilot ? (pilot.rooted || pilot.charging ? BULWARK : 0) : 'rooted' in pilot && pilot.rooted ? BRACE : 0, set = 1 - brace - brace * 0.5 * pilot.tuning.heft, meant = this.guarded(amount * TENDER[pilot.craft] * set, from, steady);
    if (meant <= 0) return;
    const dealt = this.arsenal.absorb?.(meant, from) ?? meant;
    pilot.hp -= dealt;
    this.grudge = Math.min(pilot.tuning.hp - Math.max(0, pilot.hp), this.grudge + dealt * 0.8); this.cooling = 4;
    if (!steady || Math.random() < 0.15) {
      if (this.view.time - this.reddened > 0.3) { this.reddened = this.view.time; pilot.actor.flash(0.06, ROW.hurt); }
      this.hurts.push({ from: from.clone(), age: 0 });
      this.sound.play('hurt', null, 0.6 + Math.min(1, dealt / pilot.tuning.hp * 6));
      this.effects.impact(pilot.center(v).clone(), scatter(), 1.4, new THREE.Vector3(1, 0.5, 0.2));
    }
    this.rig.shake(shake);
    if (pilot.hp <= 0) this.fall();
  }

  /** What the shield lets through. Raised at the last moment it stops everything, and that is worth something. */
  private guarded(meant: number, from: THREE.Vector3, steady: boolean) {
    const { pilot, shield, sound, view: { sprites } } = this;
    if (!shield?.up) return meant;
    const { left, stopped, parried, broke } = shield.block(meant, from, this.aim, steady), c = pilot.center(new THREE.Vector3());
    if (!stopped) return meant;
    const out = from.clone().sub(c).normalize(), at = c.clone().addScaledVector(out, pilot.scale * 0.7);
    if (!steady) { sprites.emit('pulse', at, { size: pilot.scale * 0.45, grow: 1.8, color: pilot.coat.color('glow'), life: 0.24, ...across(out) }); sound.play(parried ? 'parry' : 'block', null, 1); }
    if (parried) {
      pilot.energy = Math.min(100, pilot.energy + 25); shield.charge = Math.min(1, shield.charge + 0.12);
      if (pilot.overdrive <= 0) this.sync = Math.min(100, this.sync + 8);
      this.tags.push({ p: c, text: 'PARRIED', age: 0, kind: 'heal', drift: 0 });
      sprites.emit('ring', c, { size: pilot.scale * 0.7, grow: 3, color: HEAL, life: 0.35 });
    }
    // A mirror gives it back to whoever stands where it came from. A parry with any other shield gives back a little.
    const back = shield.spec.back * (parried ? 2 : 1) + (parried ? 0.4 : 0), foe = back && !steady ? this.foes.live.filter((f) => f.solid).map((f) => ({ f, d: f.center.distanceTo(from) - f.reach })).sort((a, b) => a.d - b.d)[0] : undefined;
    if (foe && foe.d < 45) { lightning(this, at, foe.f.center, pilot.coat.color('glow'), 0.16); this.strike(foe.f, stopped * back, foe.f.center.clone(), out, false, { shock: parried ? 2 : 1 }); }
    if (broke) { shield.shatter(this); sound.play('shatter', null, 0.6); this.rig.shake(0.35); this.tags.push({ p: c.clone(), text: 'SHIELD DOWN', age: 0, kind: 'poor', drift: 0 }); }
    return left;
  }

  /** A blow of a blade has landed that was worth `amount`. */
  rally(amount: number) {
    const { pilot } = this, back = Math.min(this.grudge, (amount / pilot.tuning.damage / (walks(pilot) ? Math.max(1, MIGHT[pilot.craft]) : 1)) * pilot.tuning.hp * 0.045);
    if (back <= 0 || !pilot.alive) return;
    pilot.hp = Math.min(pilot.tuning.hp, pilot.hp + back); this.grudge -= back;
  }

  /** What nobody has won back runs out after a while. */
  private brood(dt: number) { if ((this.cooling -= dt) <= 0) this.grudge = Math.max(0, this.grudge - this.pilot.tuning.hp * 0.3 * dt); }

  /** Dashed right through a blow. That is worth something. */
  private graze() {
    const { pilot } = this;
    this.slip = 0;
    pilot.energy = Math.min(100, pilot.energy + 40);
    if (pilot.overdrive <= 0) this.sync = Math.min(100, this.sync + 9);
    this.sound.play('graze');
    this.tags.push({ p: pilot.center(new THREE.Vector3()), text: 'EVADED', age: 0, kind: 'heal', drift: 0 });
    this.view.sprites.emit('ring', pilot.center(new THREE.Vector3()), { size: pilot.scale * 0.6, grow: 3, color: HEAL, life: 0.4 });
  }

  private fall() {
    const { pilot } = this;
    pilot.hp = 0; pilot.alive = false;
    this.wreck(pilot);
    this.sound.play('over');
    this.rig.shake(1);
    this.downFor = 0;
    this.link.say({ k: 'down' });
    this.onBanner('SIGNAL LOST', '通信途絶', 'warn');
    this.setMode('down');
  }

  /** Blows up a machine, the own one or that of somebody else. */
  wreck(pilot: MechPilot | ShipPilot) {
    const big = pilot.craft === 'dreadnought' || pilot.craft === 'dreadmech', c = pilot.center(new THREE.Vector3());
    this.debris.shatter(pilot.actor, pilot.vel, big ? 36 : 15, new THREE.Vector3(1, 0.45, 0.1));
    pilot.actor.unit.object.visible = false;
    for (let i = 0; i < (big ? 10 : 6); i++) this.effects.explode(c.clone().addScaledVector(scatter(), pilot.size.length() * 0.22), big ? 13 : 3.5);
    this.sound.boom(c, 9);
  }

  /* ---- repair cells ---- */

  /** Every page has cells of its own, so nobody has to race for them. */
  private drop(at: THREE.Vector3, n: number) { for (let i = 0; i < n; i++) this.cells.push({ p: at.clone(), v: scatter(0.3).multiplyScalar(n > 1 ? 14 : 7), age: 0 }); }

  private gatherCells(dt: number) {
    const { pilot, world, view: { sprites } } = this, c = pilot.center(new THREE.Vector3()), pull = PULL[pilot.craft];
    this.cells = this.cells.filter((o) => {
      o.age += dt;
      const to = v.subVectors(c, o.p), d = to.length(), hover = world.height(o.p.x, o.p.z) + 2.2;
      if (d < pull && o.age > 0.5 && pilot.alive) o.v.lerp(to.normalize().multiplyScalar(46), 1 - Math.exp(-6 * dt));
      else { o.v.multiplyScalar(Math.exp(-2 * dt)); o.v.y += (hover - o.p.y) * 9 * dt - (o.p.y > hover ? 4 * dt : 0); }
      o.p.addScaledVector(o.v, dt);
      if (d < GRAB[pilot.craft] && o.age > 0.4 && pilot.alive) {
        const heal = Math.round(Math.min(pilot.tuning.hp - pilot.hp, pilot.tuning.hp * 0.16));
        pilot.hp += heal; pilot.energy = 100;
        if (heal) this.tags.push({ p: c.clone(), text: `+${heal}`, age: 0, kind: 'heal', drift: 0 });
        this.sound.play('pickup');
        this.effects.shockwave(new THREE.Vector3(c.x, Math.max(pilot.pos.y, world.height(c.x, c.z)), c.z), 5, HEAL, 0.4);
        this.view.spark(c, 24, HEAL, 0.4);
        return false;
      }
      const beat = 0.5 + 0.5 * Math.sin(o.age * 6);
      sprites.draw('orb', o.p, 0.8, HEAL); sprites.draw('glow', o.p, 1.8 + beat * 0.6, HEAL, 0.35);
      sprites.draw('beam', o.p, 0.16, HEAL, 0.45, { x: 0, y: 16, z: 0 });
      return o.age < 40;
    });
  }

  /* ---- aiming ---- */

  /** Monsters in front of the camera, best first, for a salvo to spread over. */
  marks(n: number): Foe[] {
    const { rig: { eye, dir }, view: { orb } } = this;
    return this.foes.live.filter((f) => f.solid).map((f) => ({ f, a: dir.angleTo(orb.wrap.point(f.center, v).sub(eye)) - (f === this.lock ? 1 : 0) })).filter((x) => x.a < 0.75).sort((a, b) => a.a - b.a).slice(0, n).map((x) => x.f);
  }

  private takeAim() {
    const { rig: { eye, dir }, pilot, foes, world, view: { orb } } = this, far = world.layout.radius * 1.9, near = eye.distanceTo(pilot.center(v)) + NEAR[pilot.craft];
    orb.aim(eye.x, eye.z);
    let best: Foe | null = null, least = (onFoot(pilot.craft) ? 0.085 : 0.07) * (this.input.touch || this.input.pad ? 1.8 : 1); // a thumb is not a mouse
    for (const f of foes.live) {
      if (!f.solid) continue;
      const to = orb.wrap.point(f.center, v).sub(eye), d = to.length();
      if (d > far || d < near * 0.6) continue;
      // What is hard to hit is also hard to follow.
      const a = (dir.angleTo(to) - Math.atan(f.kind.radius / d) * 0.8 - (f === this.lock ? 0.03 : 0)) / Math.min(1, f.grip);
      if (a < least) { least = a; best = f; }
    }
    this.lock = best;
    // What looks straight is a curve on the map, since the ground bends away under it. So it goes piece by piece.
    const speed = 140, on = (t: number, to: THREE.Vector3) => orb.lens.toMap(to.copy(eye).addScaledVector(dir, t), orb.chart, to), a = on(near, new THREE.Vector3()), b = new THREE.Vector3(), way = new THREE.Vector3(), piece = 44, high = eye.y > 420 && dir.y > -0.2;
    let t = far, hit: Foe | null = null;
    for (let s = near; s < far && !high; s += piece) {
      on(s + piece, b);
      const long = way.subVectors(b, a).length(), stop = world.cast(a, way.divideScalar(long), long);
      let k = stop < long ? stop / long : Infinity;
      for (const f of foes.live) { if (!f.solid || sweep(a, b, f.center, f.reach) === null) continue; const h = sweepAll(a, b, f.balls); if (h && h.t < k) { k = h.t; hit = f; } }
      if (k <= 1) { t = s + k * piece; break; }
      a.copy(b);
    }
    if (hit) { this.lock = hit; on(t, this.aim); }
    else if (best) this.aim.copy(best.center);
    else { on(Math.max(t, near + 4), this.aim); return; }
    this.aim.addScaledVector(this.lock!.vel, (this.aim.distanceTo(pilot.pos) / speed) * 0.9);
  }

  /* ---- the frame ---- */

  step(dt: number) {
    const { view, pilot, link } = this;
    this.woke = performance.now();
    if (!pilot) return;
    const now = link.advance(dt);
    this.marker = Math.max(0, this.marker - dt * 5);
    this.tags = this.tags.filter((t) => (t.age += dt) < 0.9);
    this.hurts = this.hurts.filter((h) => (h.age += dt) < 1);
    if ((this.comboLeft -= dt) <= 0) this.combo = 0;

    // While somebody is on their way through the tunnel all of the time goes into building what comes next.
    const { orb } = view, { mode: way } = this.flight;
    orb.toil(!this.out ? 14 : way === 'warp' ? 22 : way === 'hop' ? 6 : 3);
    if (this.out) this.fight(dt);
    else if (this.mode === 'down') { this.downFor += dt; this.rig.orbit(pilot.center(new THREE.Vector3()), pilot.camera.distance * 2.2, this.rig.yaw + Math.PI + this.downFor * 0.12, pilot.camera.distance * 0.7, this.world); }
    else this.showroom(dt);

    // Things that happened belong to the moment they happened in, and that is only now on the screen.
    if (this.late.length) {
      const due = this.late.filter((x) => x.t <= now.t);
      this.late = this.late.filter((x) => x.t > now.t);
      for (const x of due) {
        if (now.t - x.t > 1.5 || !this.near) continue; // the tab was asleep, or all of this is somewhere else
        if ('cues' in x) for (const c of x.cues) this.cues.play(c);
        else { const { damage, from, shake, push } = x.wound; this.wound(damage, new THREE.Vector3(...from), shake); if (this.pilot.alive) { const k = onFoot(pilot.craft) && pilot.craft !== 'dreadmech' ? 1 : 0.35; pilot.shove(push[0] * k, push[1] * k, push[2] * k); } }
      }
    }
    this.foes.update(dt, this.near ? now : { ...now, foes: [] });
    const seen = new Set<number>();
    for (const [a, b] of now.players) { const g = this.ghosts.get(a.id); if (g && !g.fallen) { seen.add(a.id); g.update(dt, this.local(a), this.local(b), now.k); } }
    for (const [id, g] of this.ghosts) if (g.here && !seen.has(id)) g.hide();
    this.cues.update(dt);
    this.world.update(dt);
    this.climate.update(dt);
    this.beacon();
    this.shots.update(dt);
    this.debris.update(dt);
    this.smoulder(dt); this.brood(dt);
    this.gatherCells(dt);
    this.sound.listen(view.camera, onFoot(pilot.craft) && pilot.craft !== 'dreadmech' ? 38 : 60);
    link.report(dt, this.state);
    this.draw(dt);
    this.input.settle();
  }

  /** What somebody says who is on another map, in the numbers of this one. */
  private local(s: PlayerState): PlayerState {
    const { orb } = this.view, { charts } = orb.globe;
    if (s.site === orb.here || !charts[s.site]) return s;
    const p = new THREE.Vector3(...s.pos), h = orb.hop(s.site, orb.here).here(p), vel = h.along(new THREE.Vector3(...s.vel)).toArray();
    return { ...s, site: orb.here, pos: h.point(p).toArray(), vel, aim: h.point(new THREE.Vector3(...s.aim)).toArray(), yaw: s.yaw + h.turn };
  }

  /** A pillar of light over the front, for those who are not there. */
  private beacon() {
    const { view: { orb, sprites, time, camera } } = this, high = this.out ? this.pilot.pos.y : 0, k = clamp(Math.max((this.distance - 230) / 160, (high - 150) / 150), 0, 1);
    if (!k || !this.out || this.flight.mode === 'warp') return;
    const at = new THREE.Vector3(0, orb.globe.heightAt(this.base, 0, 0), 0), h = orb.hop(this.base, orb.here), top = new THREE.Vector3(0, at.y + 520, 0);
    if (!this.near) { h.point(at); h.point(top); }
    const wide = 0.7 + camera.position.distanceTo(at) * 0.0028, beat = 0.75 + 0.25 * Math.sin(time * 4);
    top.sub(at);
    sprites.draw('beam', at, wide * 2.6, v.copy(ALARM).multiplyScalar(0.22 * k), 0.5, top);
    sprites.draw('beam', at, wide * 0.5, v.copy(ALARM).multiplyScalar(0.75 * k * beat), 0.35, top);
  }

  /** How far away the camera stands in the hangar, and how far it would like to. */
  private stand = 0;
  private wanted = 0;
  private showroom(dt: number) {
    const { pilot, view } = this, ship = !onFoot(pilot.craft);
    this.turntable += dt * (this.mode === 'join' ? 0.05 : 0.22);
    pilot.arms.L = pilot.arms.R = 0;
    if (ship) { pilot.pos.y = this.world.height(0, 0) + this.berth + Math.sin(view.time * 0.5) * 0.7; pilot.throttle = 0.35; pilot.actor.pose.attitude = [Math.sin(view.time * 0.31), 0, Math.sin(view.time * 0.23) * 1.6]; }
    else pilot.move(dt, STILL, this.world, v.set(0, pilot.pos.y + pilot.size.y * 0.72, 60));
    pilot.pos.x = pilot.pos.z = 0;
    pilot.events = [];
    pilot.actor.update(dt, view.time, { deploy: 0, aim: null, throttle: pilot.throttle, power: 1, idle: true });
    // Before somebody has a name they get to see what they are in for.
    if (this.mode === 'join') { this.rig.orbit(new THREE.Vector3(0, 16, 0), 92, this.turntable + 0.5, 34, this.world); return; }
    // Half of the length of an animal is a thin tail.
    const long = pilot.craft === 'animech', r = pilot.bulk * (long ? 0.9 : 1), tall = pilot.pos.y + (ship ? 0 : pilot.size.y * 0.47);
    // On a phone that is held upright the panels take the lower part, so the machine moves up and further away.
    const { aspect } = view.camera, tallScreen = aspect < 0.8, far = tallScreen ? Math.min(2.2, 1 / aspect) : 1;
    const angle = this.turntable + 0.5, center = new THREE.Vector3(0, tall, 0), want = r * (ship ? 2.6 : 3.1) * far, slope = ship ? 0.29 : long && tallScreen ? 0.35 : 0.039, steep = Math.hypot(1, slope);
    // Nobody wants to look at it from inside a house. The camera comes closer before one gets in the way.
    const free = ship ? want : Math.min(...[-0.04, 0, 0.05, 0.11, 0.18, 0.26, 0.35, 0.45].map((a) => this.world.cast(center, v.set(Math.sin(angle + a), slope, Math.cos(angle + a)).normalize().clone(), want * steep + 2, 1.5) / steep - 2));
    this.stand = Math.abs(want - this.wanted) > 0.5 ? Math.min(want, free) : Math.min(want, free) + (this.stand - Math.min(want, free)) * Math.exp(-4 * dt);
    this.wanted = want;
    this.rig.orbit(center, this.stand, angle, this.stand * slope, this.world, tallScreen ? 0.56 : 0);
  }

  private fight(dt: number) {
    const { pilot, input, rig, arsenal, world, view, effects, sound } = this, mech = onFoot(pilot.craft), on = this.mode === 'fight';
    this.safe -= dt;
    const l = input.look(dt);
    if (on) rig.turn(l.yaw, l.pitch);
    if (input.hit('KeyM')) sound.mute();
    if (on && input.hit('Escape', 'KeyP')) { this.toMenu(); return; }
    if (on && input.hit('KeyB')) { this.toHangar(); return; }

    if (input.hit('KeyQ') && this.sync >= 100) { this.sync = 0; pilot.overdrive = DRIVE.time; pilot.energy = 100; sound.play('drive', null, 1.4); rig.shake(0.4); effects.explode(pilot.center(new THREE.Vector3()), mech ? 4 : 10, pilot.coat.color('glow'), { smoke: false }); this.onBanner('OVERDRIVE', '限界突破', 'good'); }
    pilot.overdrive = Math.max(0, pilot.overdrive - dt);
    const dash = input.hit('ShiftLeft', 'ShiftRight'), before = pilot.actor.yaw, { dashes } = pilot;
    this.slip -= dt;
    const c: Controls = { x: input.axis('KeyA', 'KeyD') || input.stick.x, z: input.axis('KeyS', 'KeyW') || input.stick.z, up: input.held('Space'), down: input.held('KeyC'), boost: input.held('ShiftLeft', 'ShiftRight'), dash, jump: input.hit('Space'), yaw: rig.yaw, pitch: rig.pitch, busy: this.busy > 0 }, { flight, climate } = this;
    climate.press(dt, !flight.on || flight.mode === 'free');
    const had = pilot.energy;
    if (!flight.update(dt, c)) pilot.move(dt, c, world, this.aim);
    if (pilot.energy > had) pilot.energy = had + Math.min(100 - had, (pilot.energy - had) * climate.charge);
    if (flight.mode !== 'warp') this.follow(this.view.orb.chart.toPlanet(pilot.pos, new THREE.Vector3()));
    if (on && input.hit('KeyG')) { if (flight.ready) { this.toMap(); return; } if (this.climbing) this.onNews(`Jump drive at ${Math.floor(flight.spool * 100)}%. Keep climbing.`); else if (this.stray) { this.safe = Math.max(this.safe, 6); flight.hop(); } }
    // Only a dash that really happened gets it past a blow.
    if (mech && pilot.craft !== 'dreadmech' && pilot.dashes !== dashes) { this.safe = Math.max(this.safe, 0.24); this.slip = 0.24; }
    // Two hundred tons do not walk around a parked car.
    if ((pilot.craft === 'mecha' || pilot.craft === 'animech') && pilot.pos.y < world.height(pilot.pos.x, pilot.pos.z) + 3 && Math.hypot(pilot.vel.x, pilot.vel.z) > 2) world.trample(pilot.pos, pilot.craft === 'mecha' ? 1.5 : 2.4);
    else if (pilot.craft === 'dreadmech') { if (pilot.pos.y < world.height(pilot.pos.x, pilot.pos.z) + 3) world.trample(pilot.pos, 4.6); }
    else if (pilot.craft === 'dreadnought') world.trample(v.copy(pilot.pos).setY(pilot.pos.y + pilot.box.min.y), pilot.size.x * 0.3);
    // The view comes along when a ship turns.
    if (!mech && !flight.on) rig.turn(pilot.actor.yaw - before, 0);
    if (pilot instanceof AnimechPilot) this.stampede(pilot);
    if (pilot instanceof DreadmechPilot) this.overrun(pilot);
    this.react(pilot, true);
    rig.follow(pilot, dt, this.world);
    this.takeAim();
    const change = this.shield.update(dt, on && input.held('KeyV'));
    if (change) { sound.play(change === 'up' ? 'guard' : change === 'whole' ? 'ready' : 'lower'); if (change === 'up') this.view.spark(pilot.center(v), pilot.scale * 3, pilot.coat.color('glow').clone().multiplyScalar(0.25), 0.2); }
    const still = this.hitch > 0 ? 0.05 : 1;
    this.hitch = Math.max(0, this.hitch - dt);
    pilot.actor.update(dt * still, view.time, { deploy: 1, aim: this.aim, throttle: pilot.throttle, power: pilot.overdrive > 0 ? 1.6 : 1, idle: true });
    pilot.placeBalls();
    this.shield.draw(this, this.aim, true);
    this.firing = input.held('Mouse0', 'KeyJ') && this.flight.mode !== 'warp' && this.flight.mode !== 'hop';
    this.busy = this.firing || input.held('Mouse2', 'KeyR') ? 0.45 : Math.max(0, this.busy - dt);
    // Held down, a blade keeps cutting. The heavy blows of a mech and the big gun of a ship want to be asked every time.
    // Whoever holds a shield up has no hand free for a blade.
    const open = !(mech && this.shield.up), fresh = open && (mech ? input.hit('KeyE') : input.hit('KeyE', 'KeyF'));
    arsenal.update(dt * still, { main: this.firing, salvo: input.hit('Mouse2', 'KeyR'), melee: fresh || (mech && open && input.held('KeyE')), fresh, heavy: mech && open && input.hit('KeyF', 'Mouse1'), down: input.held('KeyC') }, this.aim);
    this.wash(pilot, dt);
    sound.engine(pilot.throttle, !mech);
  }

  /** On the way up. A key for the jump that comes a moment too early must not send anybody back down. */
  get climbing() { return this.flight.mode === 'free' && !this.flight.ready && this.input.held('Space'); }

  /** Far enough from the front to need a way back. */
  get stray() { const { mode } = this.flight; return this.out && this.pilot.alive && mode !== 'hop' && mode !== 'warp' && (this.distance > 270 || (mode === 'free' && this.pilot.pos.y > 150)); }

  /** What a heavy mech lands on. Nobody is careful with two hundred tons. */
  private crush(at: THREE.Vector3, force: number) {
    const { tuning, craft } = this.pilot, giant = craft === 'dreadmech', r = giant ? 9 + force * 9 : 5 + force * 6, weight = giant ? 0.6 + tuning.heft * 0.5 : tuning.heft;
    for (const f of [...this.foes.live]) if (f.solid && !f.kind.boss && f.center.distanceTo(at) - f.reach < r) this.strike(f, tuning.damage * weight * force * 1.5, f.center.clone(), v.subVectors(f.center, at).normalize().clone(), false, { shock: 2 });
  }

  /** When each monster was last run over. */
  private ran = new WeakMap<Foe, number>();
  /** A gallop does not stop for anything small. Whoever is in the way gets a hundred tons of it. */
  private stampede(pilot: AnimechPilot) {
    const { vel, tuning, balls } = pilot, { time } = this.view, fast = Math.hypot(vel.x, vel.z);
    if (!pilot.alive || (fast < tuning.speed * 1.35 && !(pilot.dashing > 0))) return;
    for (const f of [...this.foes.live]) {
      if (!f.solid || f.kind.boss || time - (this.ran.get(f) ?? -9) < 0.6 || !balls.some((b) => b.p.distanceTo(f.center) < b.r + f.reach * 0.85 + 0.6)) continue;
      this.ran.set(f, time);
      const dir = vel.clone().normalize(), at = pilot.center(new THREE.Vector3()).lerp(f.center, 0.6);
      this.bite(f, tuning.damage * (0.32 + 0.85 * tuning.heft) * Math.min(1.3, fast / (tuning.speed * 1.8)), at, dir, new THREE.Vector3(0, 1, 0), 2.2, pilot.coat.color('glow'), false, true, { shock: 1 + tuning.heft * 1.6 }, false, 0.03);
      this.effects.puff(at, 1.4, 5); this.sound.play('punch', at, 1.1); this.rig.shake(0.12 + tuning.heft * 0.12);
    }
  }

  /** What a dreadmech walks into. Small ones end up under a foot. In a charge it takes on anything, and once each is enough. */
  private overrun(pilot: DreadmechPilot) {
    const { vel, tuning, pos, charging } = pilot, { time } = this.view, fast = Math.hypot(vel.x, vel.z);
    if (!pilot.alive || (!charging && (!pilot.grounded || fast < 2.5))) return;
    const dir = new THREE.Vector3(vel.x, 0, vel.z).normalize(), foot = pos.clone().addScaledVector(dir, 2.5);
    for (const f of [...this.foes.live]) {
      if (!f.solid || time - (this.ran.get(f) ?? -9) < (charging ? 1.2 : 0.8)) continue;
      if (charging ? !pilot.balls.some((b) => f.balls.some((o) => o.p.distanceTo(b.p) < b.r + o.r + 1.2)) : f.kind.boss || !f.balls.some((o) => o.p.y - o.r < pos.y + 5 && Math.hypot(o.p.x - foot.x, o.p.z - foot.z) < o.r + 4.2)) continue;
      this.ran.set(f, time);
      const at = f.center.clone().lerp(pilot.center(new THREE.Vector3()), 0.3), power = charging ? 1.35 + tuning.heft * 0.7 : 0.45 + tuning.heft * 0.3;
      this.bite(f, tuning.damage * power, at, dir, new THREE.Vector3(0, 1, 0), charging ? 7 : 3.4, pilot.coat.color('glow'), charging, true, { shock: 1.6 + tuning.heft }, false, charging ? 0.09 : 0.02);
      this.effects.puff(at, 2.6, 6); this.sound.play('punch', at, 1.6); this.sound.boom(at, charging ? 4 : 2); this.rig.shake(charging ? 0.45 : 0.16);
    }
  }

  /** Dust, noise and shaking for what a machine does. Only the own one shakes the camera. */
  react(pilot: MechPilot | ShipPilot, mine: boolean) {
    const { effects, sound, view } = this, c = pilot.coat.color('glow'), small = pilot.craft === 'exo', giant = pilot.craft === 'dreadmech', k = small ? 0.3 : giant ? 2.6 : 1, shake = (n: number) => { if (mine) this.rig.shake(small ? n * 0.5 : giant ? n * 1.7 : n); };
    for (const e of pilot.events) {
      if (e.kind === 'step' && giant) { sound.play('step', pilot.pos, 1.5 + e.force * 0.6); sound.boom(pilot.pos, 1.1 + e.force * 0.5); effects.puff(pilot.pos, 2.8, 6); shake(0.075 * e.force); if (!mine) this.rig.shake(Math.max(0, 0.12 - pilot.pos.distanceTo(this.pilot.pos) / 500)); }
      else if (e.kind === 'step') { sound.play('step', pilot.pos, (0.5 + e.force * 0.4) * (small ? 0.35 : 1)); effects.puff(pilot.pos, small ? 0.03 : 0.9, small ? 2 : 3); if (!small) shake(0.035 * e.force); }
      else if (e.kind === 'land') { sound.play('land', pilot.pos, (0.6 + e.force) * (small ? 0.6 : 1)); effects.shockwave(pilot.pos, (3 + e.force * 6) * k); shake(0.12 + e.force * 0.3); if (mine) this.rig.push(new THREE.Vector3(0, -5 - e.force * 17, 0)); if (e.force > 0.8) effects.scorch(pilot.pos, 3.4 * k, effects.dust); if (giant) sound.boom(pilot.pos, 3 + e.force * 4); if (mine && !small && e.force > (giant ? 0.28 : 0.5) && (giant || pilot.tuning.heft > 0.4)) this.crush(pilot.pos, e.force); }
      else if (e.kind === 'jump') { sound.play('jump', pilot.pos, e.force); effects.puff(pilot.pos, giant ? 3.6 : 1.8 * k * k, small ? 6 : 9); if (mine) this.rig.push(new THREE.Vector3(0, -5, 0)); }
      else if (e.kind === 'hop') {
        // The wings beat once, and the air under them takes it.
        const feet = pilot.pos.clone();
        sound.play('jump', feet, 0.7); view.spark(feet, 9, c, 0.16);
        view.sprites.emit('wave', feet, { size: 0.5, grow: 3.4, color: c, life: 0.24, axis: { x: 1, y: 0, z: 0 }, side: { x: 0, y: 0, z: 1 } });
        for (let i = 0; i < 9; i++) view.sprites.emit('spark', feet.clone().addScaledVector(scatter(), 0.5), { size: 0.05, color: c, life: 0.26, vel: { x: pilot.vel.x * 0.3 + (Math.random() - 0.5) * 6, y: -9 - Math.random() * 12, z: pilot.vel.z * 0.3 + (Math.random() - 0.5) * 6 } });
        if (mine) this.rig.push(new THREE.Vector3(0, -7, 0));
      } else if (e.kind === 'kick') {
        // The wall pays for it.
        const back = pilot.vel.clone().setY(0).normalize(), at = pilot.center(new THREE.Vector3()).addScaledVector(back, -2.4 * k);
        sound.play('kick', at, 1.2); shake(0.16); effects.impact(at, back, 2.4 * k, c);
        view.sprites.emit('pulse', at, { size: 1.6 * k, grow: 3, color: c, life: 0.26, ...across(back) });
        for (let i = 0; i < 8; i++) view.sprites.emit('smoke', at.clone().addScaledVector(scatter(), 1.4 * k), { size: 0.8 * k, grow: 2.4, color: effects.dust, life: 0.7, vel: back.clone().multiplyScalar((4 + Math.random() * 6) * k), drag: 3 });
      } else {
        sound.play('dash', pilot.pos, e.force); shake(0.08);
        const back = pilot.vel.clone().normalize(), p = pilot.center(new THREE.Vector3());
        view.sprites.emit('ring', p.clone().addScaledVector(back, -2 * k), { size: pilot.scale * 0.5, grow: 2, color: c, life: 0.28 });
        for (let i = 0; i < 12; i++) view.sprites.emit('spark', p.clone().addScaledVector(scatter(), pilot.scale * 0.5), { size: small ? 0.03 : 0.12, color: c, life: small ? 0.14 : 0.3, vel: back.clone().multiplyScalar((-20 - Math.random() * 26) * (small ? 0.4 : 1)) });
        if (onFoot(pilot.craft)) {
          // Cones of thrust behind it, and the camera has to catch up.
          for (const n of [1, 2.2]) view.sprites.emit('pulse', p.clone().addScaledVector(back, (-1.5 - n * 1.6) * k), { size: (2.2 / n) * k, grow: 1.8, color: c.clone().multiplyScalar(0.45), life: 0.16 + n * 0.05, ...across(back) });
          view.sprites.emit('beam', p, { size: 0.8 * k, color: c.clone().multiplyScalar(0.6), life: 0.14, axis: back.clone().multiplyScalar(small ? -2.6 : -9 * k) });
          view.spark(p, small ? 10 : 22, c.clone().multiplyScalar(0.6), 0.16);
          if (mine) this.rig.push(back.clone().multiplyScalar(-8));
        }
        if (pilot.grounded) effects.puff(pilot.pos, small ? 0.07 : giant ? 4 : 2, small ? 5 : 8);
        if (giant) sound.play('heave', pilot.pos, 2);
      }
    }
    pilot.events = [];
  }

  /** Thrusters stir up what lies under them, and overdrive throws sparks. */
  wash(pilot: MechPilot | ShipPilot, dt: number) {
    const { world, effects, view } = this, small = pilot.craft === 'exo', giant = pilot.craft === 'dreadmech', k = small ? 0.3 : giant ? 2.4 : 1, h = small ? world.floor(pilot.pos.x, pilot.pos.z, pilot.pos.y, true) : world.height(pilot.pos.x, pilot.pos.z), low = pilot.pos.y - h;
    if (pilot.overdrive > 0 && Math.random() < dt * 40) view.sprites.emit('spark', pilot.center(new THREE.Vector3()).addScaledVector(scatter(), pilot.size.y * 0.5), { size: small ? 0.05 : 0.12, color: pilot.coat.color('glow'), life: 0.5, vel: { x: 0, y: 12, z: 0 }, gravity: -10 });
    if (pilot instanceof ExoPilot) this.ribbons(pilot);
    if (walks(pilot)) {
      // A machine that moves faster than the eye leaves its outline behind.
      if (!giant && (pilot.dashing > 0 || pilot.lunge > 0.02 || pilot.diving) && (this.echoes.get(pilot) ?? 0) < view.time - 0.045) { this.echoes.set(pilot, view.time); effects.echo(pilot.actor.unit, pilot.coat.color('glow').clone().multiplyScalar(small ? 0.34 : 0.42), 0.24, small ? 0.17 : 1); }
      const fast = Math.hypot(pilot.vel.x, pilot.vel.z);
      if (pilot.grounded && fast > 13 && (pilot.skid > 0.3 || (pilot.boosting && !small)) && Math.random() < dt * (pilot.skid > 0.3 ? 90 : 46)) {
        // Steel on stone.
        const side = (Math.random() < 0.5 ? -1 : 1) * 1.3 * k * 0.7, at = v.set(pilot.pos.x + Math.cos(pilot.actor.yaw) * side, pilot.pos.y + 0.3 * k, pilot.pos.z - Math.sin(pilot.actor.yaw) * side);
        view.sprites.emit('spark', at, { size: small ? 0.03 : 0.13, color: SPARK, life: (0.3 + Math.random() * 0.3) * (small ? 0.6 : 1), vel: { x: pilot.vel.x * (small ? 0.6 : 0.25) + (Math.random() - 0.5) * 9 * k, y: (5 + Math.random() * 9) * k, z: pilot.vel.z * (small ? 0.6 : 0.25) + (Math.random() - 0.5) * 9 * k }, gravity: 34 * k });
        if (pilot.skid > 0.3) { if (Math.random() < 0.5) effects.puff(pilot.pos, small ? 0.05 : 1.6, 2); this.sound.play('skid', pilot.pos, small ? 0.5 : 1); }
      }
      if ((pilot.boosting || (!pilot.grounded && pilot.throttle > 0.9)) && low < 7 * (small ? 0.5 : giant ? 2 : 1) && Math.random() < dt * (small ? 20 : 34)) effects.puff(v.set(pilot.pos.x + (giant ? (Math.random() - 0.5) * 12 : 0), h, pilot.pos.z + (giant ? (Math.random() - 0.5) * 12 : 0)), small ? 0.05 : giant ? 3.4 : 1.5, 2);
    } else if (low < pilot.scale * 1.8 && Math.random() < dt * 16) effects.puff(v.set(pilot.pos.x + (Math.random() - 0.5) * Math.max(12, pilot.size.x * 0.65), h, pilot.pos.z + (Math.random() - 0.5) * Math.max(20, pilot.size.z * 0.65)), 3, 3);
  }

  /** Fast wings leave a line in the air behind each tip. */
  private ribbons(pilot: ExoPilot) {
    // They end before they reach the camera, however fast it goes.
    const { rush } = pilot, show = Math.max(pilot.dashing > 0 ? 1 : 0, pilot.grounded ? rush * 0.5 : rush), fast = pilot.vel.length() + 1, color = pilot.coat.color('glow').clone().multiplyScalar(0.2 + show * 0.35);
    for (const { at, was } of pilot.tips()) {
      if (show > 0.12 && was.distanceToSquared(at) < 64) this.view.sprites.emit('beam', was, { size: 0.02 + show * 0.022, color, life: Math.min(0.3, 2.6 / fast), axis: at.clone().sub(was) });
      was.copy(at);
    }
  }

  private draw(dt: number) {
    const { pilot, view, foes, mode } = this, lights = pilot.actor.unit.object.visible ? pilot.actor.lights() : [], show = mode === 'hangar' || mode === 'join';
    for (const f of foes.live) lights.push(...f.actor.lights());
    for (const g of this.ghosts.values()) if (g.here) lights.push(...g.pilot.actor.lights());
    // The camera carries a lamp, or a dark machine in front of a dark town would be a hole in the picture.
    const lamp = pilot.center(new THREE.Vector3()), to = new THREE.Vector3().setFromMatrixPosition(view.camera.matrixWorld).sub(lamp).normalize();
    lights.push({ pos: lamp.addScaledVector(to, pilot.scale * 2.2).setY(lamp.y + pilot.scale * 1.3), radius: pilot.scale * (pilot.craft === 'exo' ? 7 : 5.5), color: pilot.craft === 'exo' ? BRIGHT : LAMP });
    const focus = show ? pilot.center(new THREE.Vector3()) : pilot.center(new THREE.Vector3()).addScaledVector(this.rig.dir, clamp(pilot.scale * 6, 16, 90));
    const shade = mode === 'join' ? 110 : show ? pilot.bulk * 1.5 : clamp(pilot.scale * 14, 42, 210);
    // The star map covers all of it.
    if (this.mode !== 'map') view.render(dt, {
      lights, focus, shade, scale: pilot.scale, power: pilot.overdrive > 0 ? 1.6 : 1,
      // The camera hangs so low behind an exo that every monster in between would fill the picture.
      ...(pilot.craft === 'exo' && (mode === 'fight' || mode === 'menu') ? { clear: { near: pilot.center(v).sub(this.rig.eye).dot(this.rig.dir) * 0.8, mine: pilot.coat } } : {}),
      // The outline of a target also tints it. On a kaiju that would cover the paint, and nobody loses sight of one.
      selected: mode === 'hangar' && this.picked !== null ? pilot.actor.unit.byPath.get(this.picked)?.index ?? 0 : this.lock && !this.lock.kaiju ? this.lock.index : 0,
    });
  }
}
