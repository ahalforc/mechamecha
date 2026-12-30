import * as THREE from 'three';
import type { Swing } from '#engine';
import { bladeOf, movesOf, type Blade } from '../content/blades.ts';
import { clips, type Blow, type ClipName, type Move, type Moveset, type Giant, type School, type Style, type Wild } from '../content/melee.ts';
import { SALVO } from '../content/weapons.ts';
import type { FxMount, Instance } from '../engine/assembly/unit.ts';
import type { Gun, Shooter, Trigger } from './arsenal.ts';
import { scatter } from './effects.ts';
import type { Foe } from './foes.ts';
import type { Game } from './game.ts';
import { MIGHT, type MechPilot } from './pilot.ts';
import { across } from './ray.ts';
import type { Extra } from './shots.ts';

/** What strikes: a blade, or a bare fist. An animal strikes with all of itself, and has no `limb`. */
interface Hand { limb: Instance | null; side: 'L' | 'R'; mount: FxMount | null; len: number; color: THREE.Vector3 }
/** Something that is due at a moment of a move. */
interface Due { at: number; move: Move; blow?: Blow; last?: boolean; /** Which bite of a grinding blow this is, and how many there are. */ bite?: number; bites?: number }
/** A weapon on its way out and back. */
interface Disc { inst: Instance; age: number; life: number; apex: THREE.Vector3; at: THREE.Vector3; dir: THREE.Vector3; damage: number; hits: Map<Foe, { n: number; at: number }>; whirr: number }

/** Clips that say what the legs do in the air. With any other one they just hang there. */
const AIRBORNE = new Set<string>(['slant', 'rebound', 'corkscrew', 'wheel', 'perch', 'crash', 'drill', 'knee', 'roundhouse', 'heel', 'dropkick', 'vault', 'riser', 'upper']);
const bare = (rest: Swing['rest']) => rest && Object.fromEntries(Object.entries(rest).filter(([k]) => !/hip|knee|ankle/i.test(k)));
/** These go well with another blade in the other hand. */
const PAIRS = new Set<Style>(['sword', 'katana', 'twin']);

/** Seconds that a press which came too early still counts, the most it waits for a slow move to end, and how long a run waits for the next one. */
const EAGER = 0.42, QUEUE = 0.9, PATIENCE = 0.5;
/** A second blade does not double the damage. It would be the only choice there is. */
const SPARE = 0.12;
/** Up close everything opens up to a blade. This keeps guns worth having. */
const EDGE = 0.8;
/**
 * A dreadmech strikes where its chest points, and does not follow anybody with it. `arc` and `fist` are how far to each side a blow reaches, in radians, `stride` the
 * most it moves in one, in metres per second, and `tip` how far up or down it can aim.
 */
const GIANT = { size: 2.6, arc: 0.95, fist: 0.5, stride: 24, tip: 1.05 };
/** A blade that glows white would hide everything behind its own light. */
const tame = (c: THREE.Vector3) => c.clone().multiplyScalar(Math.min(1, 0.5 / Math.max(0.01, c.x * 0.3 + c.y * 0.59 + c.z * 0.11)));
/** Bites of a grinding blow, and seconds between them. */
const BITES = 4, CHEW = 0.055;
/** What the arm does while a wave leaves the blade, and what an animal does. */
const SENDS: Record<Blade['wave']['way'], ClipName> = { cuts: 'level', quake: 'overhead', lance: 'stab', shell: 'stab', ring: 'whirl' };
const HOWLS: Record<Blade['wave']['way'], ClipName> = { cuts: 'beast.rake', quake: 'beast.stomp', lance: 'beast.roar', shell: 'beast.roar', ring: 'beast.spin' };
/** A dreadmech has to swing all the way before anything comes of it. */
const HEAVES: Record<Blade['wave']['way'], ClipName> = { cuts: 'dread.swath', quake: 'dread.quake', lance: 'dread.drive', shell: 'dread.jab', ring: 'dread.carousel' };
const WHITE = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);

/** The blade that leads, and the school that goes with what a mech holds. */
export function schoolOf(blades: readonly Pick<Gun, 'mount' | 'arm' | 'size'>[]): { style: Style; lead: number } {
  const held = blades.map((b, i) => ({ b, i })).filter(({ b }) => b.arm), rank = ({ b }: { b: Pick<Gun, 'mount' | 'arm' | 'size'> }) => (b.mount.inst.def.kind === 'weapon' || b.mount.inst.def.kind === 'melee' ? 100 : 0) + b.size + (b.arm === 'R' ? 0.5 : 0);
  const best = held.sort((x, y) => rank(y) - rank(x))[0];
  if (!best) return { style: 'fist', lead: -1 };
  const style = (best.b.mount.def.style as Style | undefined) ?? 'sword', other = held.some(({ b }) => b.arm !== best.b.arm);
  return { style: other && PAIRS.has(style) ? 'twin' : style, lead: best.i };
}

/** What an animal would rather fight with, best first. Claws and teeth most of them have, so those come last. */
const FAVOURED: readonly Wild[] = ['blade', 'tail', 'horn', 'tusk', 'wing', 'beak', 'talon', 'fang', 'claw'];
/** The same for an animal. One that has nothing of the kind still has a hard head. */
export function natureOf(blades: readonly Pick<Gun, 'mount' | 'size'>[]): { style: Wild; lead: number } {
  const rank = (b: Pick<Gun, 'mount' | 'size'>) => { const i = FAVOURED.indexOf(b.mount.def.style as Wild); return i < 0 ? 99 : i; };
  const lead = blades.reduce((best, b, i) => (best < 0 || rank(b) < rank(blades[best]!) ? i : best), -1), style = blades[lead]?.mount.def.style as Wild | undefined;
  return { style: style ?? 'horn', lead };
}

/** What a dreadmech leads with: the biggest thing it holds. With nothing at all it still has two fists. */
export function mightOf(blades: readonly Pick<Gun, 'mount' | 'size'>[]): { style: Giant; lead: number } {
  const rank = (b: Pick<Gun, 'mount' | 'size'>) => (b.mount.inst.def.kind === 'weapon' ? 100 : 0) + b.size - (b.mount.inst.def.id === 'weapon.pavise' ? 50 : 0);
  const lead = blades.reduce((best, b, i) => (best < 0 || rank(b) > rank(blades[best]!) ? i : best), -1);
  return { style: (blades[lead]?.mount.def.style as Giant | undefined) ?? 'crush', lead };
}

/** Everything a mech does up close: which move comes next, how it gets there, and what it hits. */
export class Melee {
  readonly set: Moveset;
  readonly style: School;
  /** What sets this blade apart, and what its hits do besides hurting. */
  readonly kind: Blade;
  private readonly extra: Extra;
  /** The move that was started last, as its place in `set.all`, and how many there have been. Other pages play the same. */
  move = 0;
  used = 0;
  /** What to print, and how old that is. */
  flair: { name: string; heavy: boolean; step: number; age: number } | null = null;
  private hand: Hand | null;
  private power: number;
  private clock = 0;
  /** Moment at which the next move may start, and how long the wait was. */
  private free = 0;
  private wait = 1;
  /** Moves of the run so far, and whether it is one off the ground. */
  private run = 0;
  private aloft = false;
  private want: { heavy: boolean; down: boolean; until: number } | null = null;
  private due: Due[] = [];
  private discs: Disc[] = [];
  /** Parts of a wave that are still to come. */
  private later: { at: number; act: () => void }[] = [];
  private dashes: number;
  private dashed = -9;
  private dive: { from: number; age: number } | null = null;
  private fell = 0;
  private swings = new Map<string, Swing>();
  /** How big all of this is. An exo cuts through more air than its blade is long, or nobody would see it. */
  private readonly k: number;
  /** Fights with its whole body, which is long, so everything starts further out. */
  private readonly beast: boolean;
  /** Too heavy to be anywhere in time. Its blows go where the body faces. */
  private readonly giant: boolean;
  /** Small enough to pick its spot: whatever weak point a blow can reach, it finds, and it closes in from further away. */
  private readonly keen: boolean;
  /** Where the sights are, in this frame. */
  private readonly mark = new THREE.Vector3();

  constructor(private g: Game, private pilot: MechPilot, private by: Shooter, blades: readonly Gun[], armed: ReadonlySet<string>) {
    this.beast = pilot.craft === 'animech';
    this.giant = pilot.craft === 'dreadmech'; this.keen = pilot.craft === 'exo';
    const { style, lead }: { style: School; lead: number } = this.beast ? natureOf(blades) : this.giant ? mightOf(blades) : schoolOf(blades), gun = blades[lead], arms = pilot.actor.unit.instances.filter((i) => i.limb === i && i.def.kind === 'arm');
    const id = gun?.mount.inst.def.id, own = (gun?.mount.def.style as School | undefined) ?? style;
    this.style = style; this.kind = bladeOf(id, style); this.set = movesOf(id, style, own); this.k = pilot.craft === 'exo' ? 0.4 : this.giant ? GIANT.size : 1;
    // Bare hands: the one that does not hold a gun hits first.
    const arm = gun?.mount.inst.limb ?? arms.find((a) => a.side === 'R' && !armed.has('R')) ?? arms.find((a) => !armed.has(a.side)) ?? arms[0];
    if (this.beast) this.hand = { limb: null, side: 'R', mount: gun?.mount ?? null, len: gun?.size ?? 3.6, color: tame(gun?.color ?? pilot.coat.color('glow')) };
    else this.hand = arm ? { limb: arm, side: arm.side === 'L' ? 'L' : 'R', mount: gun?.mount ?? null, len: style === 'fist' || !gun ? Math.max(this.giant ? 1.9 : 2.8, gun?.size ?? 0) : gun.size, color: tame(gun?.color ?? pilot.coat.color('glow')) } : null;
    // An animal is armed from its teeth to its tail. For that it gets nothing extra.
    this.power = pilot.tuning.damage * EDGE * MIGHT[pilot.craft] * (this.beast ? 1 : 1 + SPARE * Math.min(2, Math.max(0, blades.length - 1)));
    this.dashes = pilot.dashes;
    const { crit, shock, burn, chain } = this.kind;
    this.extra = { crit, shock, burn, chain, color: this.hand?.color };
  }

  /** 0..1, ready at 1. */
  get ready() { return Math.min(1, Math.max(0, 1 - (this.free - this.clock) / this.wait)); }
  get pause() { return this.wait; }

  update(dt: number, t: Trigger, aim: THREE.Vector3) {
    const { pilot } = this;
    this.clock += dt; this.mark.copy(aim);
    if (this.flair) this.flair.age += dt;
    // A dash gets out of anything, and the run goes on after it.
    if (pilot.dashes !== this.dashes) { this.dashes = pilot.dashes; this.dashed = this.clock; this.drop(); }
    if (this.dive) this.plunge(dt, aim);

    if (t.move !== undefined) this.start(t.move, aim);
    else if (this.by.mine) {
      // What a press means is settled when it comes, not when its turn does. Holding the key only fills in where nothing was pressed.
      if (t.heavy || t.fresh) this.want = { heavy: !!t.heavy, down: !!t.down, until: Math.max(this.clock + EAGER, Math.min(this.free + 0.05, this.clock + QUEUE)) }; else if (t.melee && !this.want) this.want = { heavy: false, down: !!t.down, until: this.clock + 0.02 };
      if (this.want && this.clock > this.want.until) this.want = null;
      if (this.want && this.clock >= this.free && !this.dive) { const { heavy, down } = this.want; this.want = null; this.start(this.choose(heavy, down), aim); }
    }
    pilot.rooted = this.clock < this.free && !this.dive ? 1 : 0;

    const now = this.due.filter((d) => this.clock >= d.at);
    if (now.length) { this.due = this.due.filter((d) => this.clock < d.at); for (const d of now) if (d.blow) this.land(d.move, d.blow, !!d.last, aim, d.bite, d.bites); else this.leap(d.move); }
    const sent = this.later.filter((l) => this.clock >= l.at);
    if (sent.length) { this.later = this.later.filter((l) => this.clock < l.at); for (const l of sent) l.act(); }
    this.discs = this.discs.filter((d) => this.fly(d, dt));
  }

  /** Forgets what was about to happen. */
  private drop() {
    this.due = []; this.dive = null; this.pilot.diving = false; this.free = Math.min(this.free, this.clock);
    if (this.hand) this.pilot.actor.unit.still(this.hand.limb);
  }

  /** Which move it is depends on where the mech is, what it just did, and what came before. */
  private choose(heavy: boolean, down: boolean): number {
    const { set, pilot } = this, air = !pilot.grounded, place = (m: Move) => set.all.indexOf(m), low = pilot.pos.y - this.g.world.height(pilot.pos.x, pilot.pos.z);
    if (this.clock - this.free > PATIENCE || air !== this.aloft) this.run = 0;
    this.aloft = air;
    if (down && (!air || low > 4)) { this.run = 0; this.aloft = true; return place(air ? set.dive : set.rise); }
    if (this.clock - this.dashed < 0.3) { this.dashed = -9; return place(set.dash); }
    if (heavy) { const m = air ? set.airHeavy : set.heavy[Math.min(this.run, set.heavy.length - 1)]!; this.run = 0; return place(m); }
    const list = air ? set.air : set.light, m = list[this.run % list.length]!;
    this.run = (this.run + 1) % list.length;
    return place(m);
  }

  private swing(m: Move, air: boolean): Swing {
    const key = `${m.clip}:${m.time}:${air}`, known = this.swings.get(key), clip: Swing = clips[m.clip];
    if (known) return known;
    const { rest, ...others } = clip, kept = air && !clip.relative && !AIRBORNE.has(m.clip) ? bare(rest) : rest, made: Swing = { ...others, time: m.time, ...(kept ? { rest: kept } : {}) };
    this.swings.set(key, made);
    return made;
  }

  private start(i: number, aim: THREE.Vector3) {
    const { g, pilot, set, hand, by } = this, m = set.all[i], { unit } = pilot.actor;
    if (!m || !hand) return;
    this.move = i; this.used++;
    const n = [...set.light, ...set.air].indexOf(m);
    this.flair = { name: m.name, heavy: m.heavy, step: n < 0 ? 0 : (n < set.light.length ? n : n - set.light.length) + 1, age: 0 };
    this.wait = m.next; this.free = this.clock + m.next;
    this.due = [];
    // First one side, then the other.
    if (this.beast) hand.side = this.used % 2 ? 'R' : 'L';
    unit.act(this.swing(m, !pilot.grounded), hand.limb, hand.side);
    if (m === set.dive) { this.dive = { from: pilot.pos.y, age: 0 }; pilot.diving = true; this.free = this.clock + 9; g.sound.play('heave', pilot.pos, 1.2); return; }

    const hits = [clips[m.clip].hit].flat().map((k) => k * m.time);
    const bites = m.quirk === 'grind' ? BITES : 1;
    m.blows.forEach((blow, k) => { for (let bite = 0; bite < bites; bite++) this.due.push({ at: this.clock + (hits[k] ?? hits.at(-1)!) + bite * CHEW, move: m, blow, last: k === m.blows.length - 1, bite, bites }); });
    if (m.rise) this.due.push({ at: this.clock + hits[0]! * 0.72, move: m });
    const dir = this.lunge(m, hits[0]!, aim);
    g.sound.play(m.heavy ? 'heave' : 'swing', pilot.pos, 0.7 + hand.len * 0.09);
    if (m.step > 12) this.trail(dir);
    if (by.mine) g.rig.brace(m.heavy ? 1 : 0.4);
  }

  /** Off to the target, to be there when the blade comes through. */
  private lunge(m: Move, first: number, aim: THREE.Vector3) {
    const { pilot, by } = this, { lock } = by, c = pilot.center(new THREE.Vector3()), long = this.reach(m.blows[0]!), mark = lock ? this.nearest(lock, c) : null, gap = mark?.gap ?? Infinity;
    if (this.giant) return this.stride(m, first);
    const near = gap < (m.through ? 48 : m.heavy ? 42 : 34) * (this.keen || this.beast ? 1 : 0.82) + long * 0.3, dir = new THREE.Vector3().subVectors(near ? mark!.p : aim, c).normalize(), time = Math.min(0.34, Math.max(0.1, first * 0.95));
    pilot.hang = pilot.grounded ? 0.1 : m.next + 0.12;
    if (!by.mine) { pilot.lunge = m.step > 12 ? time : 0; return dir; } // others come with their speed already
    if (!m.step || (near && gap < long * 0.35 && !m.through)) { pilot.vel.multiplyScalar(0.35); return dir; }
    // Just far enough to have it in front of the blade, however far that is. Or a good way past it.
    // Something that gallops bites on the run.
    const run = this.beast && !near ? (pilot.vel.x * dir.x + pilot.vel.z * dir.z) * 0.95 : 0, speed = near ? Math.min(m.through ? 96 : 74, Math.max(6, (m.through ? gap + lock!.reach * 2 + long * 0.7 : gap - long * 0.3) / time)) : Math.max(m.step, run);
    pilot.vel.x = dir.x * speed; pilot.vel.z = dir.z * speed;
    if (!pilot.grounded || dir.y * gap > 7) { pilot.vel.y = dir.y * speed * 0.9; pilot.grounded = false; }
    pilot.lunge = time; pilot.stop = near ? 0.18 : run > m.step ? 0.92 : 0.55;
    return dir;
  }

  /** One step into the blow, straight ahead. Whoever has moved since is lucky. */
  private stride(m: Move, first: number) {
    const { pilot } = this, dir = new THREE.Vector3(Math.sin(pilot.heading), 0, Math.cos(pilot.heading)), run = pilot.vel.x * dir.x + pilot.vel.z * dir.z, speed = Math.max(Math.min(GIANT.stride, m.step * 0.6), run * 0.9);
    pilot.hang = pilot.grounded ? 0.1 : m.next + 0.12;
    pilot.lunge = m.step ? Math.min(0.65, first * 0.9) : 0;
    if (this.by.mine) { pilot.vel.x = dir.x * speed; pilot.vel.z = dir.z * speed; pilot.stop = 0.3; }
    return dir;
  }

  /** Where a blow of a dreadmech goes: the way its chest points, and as far up or down as what it is after. */
  private bearing(at: THREE.Vector3, aim: THREE.Vector3) {
    const { pilot, by: { lock } } = this, goal = lock && lock.center.distanceTo(at) < 90 ? this.nearest(lock, at).p : aim, up = Math.min(GIANT.tip, Math.max(-GIANT.tip, Math.atan2(goal.y - at.y, Math.max(0.1, Math.hypot(goal.x - at.x, goal.z - at.z)))));
    return new THREE.Vector3(Math.sin(pilot.heading) * Math.cos(up), Math.sin(up), Math.cos(pilot.heading) * Math.cos(up));
  }

  private leap(m: Move) {
    const { pilot, g } = this;
    if (this.by.mine) { pilot.lunge = 0; pilot.vel.y = m.rise; pilot.vel.x *= 0.3; pilot.vel.z *= 0.3; pilot.grounded = false; }
    this.aloft = true;
    g.effects.shockwave(pilot.pos, 6 * this.k, this.hand!.color, 0.3);
  }

  /** Straight down, until something is in the way. */
  private plunge(dt: number, aim: THREE.Vector3) {
    const { pilot, g, dive, by } = this, d = dive!, c = pilot.center(new THREE.Vector3()), { lock } = by;
    d.age += dt;
    if (by.mine) {
      // A breath at the top, then all of it.
      const fast = d.age < 0.16 ? 4 : -88, near = lock && lock.center.distanceTo(c) < 60 ? lock.center : null, drop = Math.max(0.12, (pilot.pos.y - g.world.height(pilot.pos.x, pilot.pos.z)) / 88);
      pilot.vel.y = fast;
      const goal = near ? { x: near.x - c.x, z: near.z - c.z } : { x: aim.x - c.x, z: aim.z - c.z }, far = Math.hypot(goal.x, goal.z), go = d.age < 0.16 ? 0 : Math.min(this.giant ? 26 : near ? 58 : 26, far / drop);
      pilot.vel.x = far > 0.5 ? (goal.x / far) * go : 0; pilot.vel.z = far > 0.5 ? (goal.z / far) * go : 0;
      if (d.age > 0.16) g.view.sprites.emit('beam', c.clone().addScaledVector(scatter(), 2.4 * this.k), { size: 0.12 * this.k, color: this.hand!.color, life: 0.16, axis: { x: 0, y: 7 + Math.random() * 6, z: 0 } });
      const back = !this.giant && d.age > 0.2 && g.foes.live.some((f) => f.solid && f.balls.some((b) => b.p.distanceTo(pilot.pos) < b.r + 2.2));
      if (!pilot.grounded && !back && d.age < 2.2) return;
      this.fell = Math.max(0, d.from - pilot.pos.y);
      if (back) { pilot.vel.y = 14; pilot.grounded = false; } else pilot.vel.set(0, 0, 0);
      this.dive = null; pilot.diving = false;
      this.start(this.set.all.indexOf(this.set.land), aim);
    } else { pilot.diving = true; if (d.age > 3 || pilot.grounded) { this.dive = null; pilot.diving = false; } }
  }

  /** Air that is torn along by a lunge. */
  private trail(dir: THREE.Vector3) {
    const { pilot, g, k } = this, c = pilot.center(new THREE.Vector3()), color = pilot.coat.color('glow').clone().multiplyScalar(0.6);
    for (let i = 0; i < 9; i++) {
      const p = c.clone().add(new THREE.Vector3((Math.random() - 0.5) * pilot.size.x, (Math.random() - 0.5) * pilot.size.y, (Math.random() - 0.5) * pilot.size.z).multiplyScalar(0.9));
      g.view.sprites.emit('beam', p.addScaledVector(dir, (-5 - Math.random() * 4) * k), { size: (0.07 + Math.random() * 0.07) * k, color, life: 0.12 + Math.random() * 0.14, axis: dir.clone().multiplyScalar((4 + Math.random() * 6) * k), vel: pilot.vel });
    }
    if (pilot.grounded) g.effects.puff(pilot.pos, k < 1 ? 0.06 : 1.4, 5);
  }

  /** The part of somebody big that is closest. A weak spot is worth a small detour. */
  private nearest(foe: Foe, c: THREE.Vector3) {
    let p = foe.center, gap = Math.max(0, p.distanceTo(c) - foe.reach), least = Infinity;
    for (const b of foe.balls) { const d = b.p.distanceTo(c) - b.r, score = d - (b.weak ? (this.keen ? 9 : 5) : 0); if (score < least) { least = score; p = b.p; gap = Math.max(0, d); } }
    return { p, gap };
  }

  /** Metres from the middle of the mech. */
  private reach(b: Blow) { return ((this.beast ? 6.4 : 4.6) + this.hand!.len * 1.3) * this.k * (b.shape === 'punch' ? 1.05 : this.set.reach) * b.reach; }

  /* ---- a blow ---- */

  /** Monsters that a blow finds, each with the place where it does. */
  private caught(b: Blow, at: THREE.Vector3, dir: THREE.Vector3, far: number) {
    const out: { foe: Foe; at: THREE.Vector3; d: number; weak: boolean }[] = [], fine = this.keen || b.shape === 'thrust' || b.shape === 'punch' || b.shape === 'crack', to = new THREE.Vector3(), wide = b.shape === 'crack' ? 0.6 : b.shape === 'punch' ? (this.giant ? GIANT.fist : 0.85) : this.giant ? GIANT.arc : 1.4, thick = this.giant ? 5 : 2.4;
    for (const foe of this.g.foes.live) {
      if (!foe.solid || foe.center.distanceTo(at) - foe.reach > far * 1.4) continue;
      let best: { at: THREE.Vector3; d: number; weak: boolean } | null = null, sore = false;
      for (const { p, r, weak } of foe.balls) {
        const d = to.subVectors(p, at).length(), along = to.dot(dir);
        const hit = b.shape === 'thrust' ? along > -r && along < far * 1.3 + r && Math.sqrt(Math.max(0, d * d - along * along)) < r + thick
          : d - r < far && (b.shape === 'spin' || b.shape === 'slam' || d < r + 2.5 || Math.acos(Math.min(1, Math.max(-1, along / d))) - Math.asin(Math.min(1, r / d)) < wide);
        if (hit && weak) sore = true;
        if (hit && (!best || d - r < best.d)) best = { d: d - r, weak: !!weak, at: at.clone().addScaledVector(to, Math.max(0.15, (d - r * 0.6) / Math.max(d, 0.01))) };
      }
      // Something with a point goes where it hurts. An edge only does if that is what it meets first.
      if (best) out.push({ foe, ...best, weak: best.weak || (fine && sore) });
    }
    // A fist stops at whatever it meets first, and what stands right next to that.
    return b.shape === 'punch' ? out.sort((x, y) => x.d - y.d).slice(0, 2) : out;
  }

  private land(m: Move, b: Blow, last: boolean, aim: THREE.Vector3, bite = 0, bites = 1) {
    const { pilot, g, set, by, k: K } = this, hand = this.hand!, { color, len, side } = hand, { sprites } = g.view, { lock } = by, mine = by.mine, low = m === set.land;
    if (m.thrown) { this.hurl(m, aim); return; }
    const { giant } = this, at = pilot.center(new THREE.Vector3()), far = this.reach(b) * (low ? 1 + Math.min(0.5, this.fell / 70) : 1), mark = lock ? this.nearest(lock, at) : null, close = mark && mark.gap < far * 1.3, dir = giant ? this.bearing(at, aim) : new THREE.Vector3().subVectors(close ? mark.p : aim, at).normalize();
    const flat = new THREE.Vector3(dir.x, 0, dir.z).normalize(), right = new THREE.Vector3(-dir.z, 0, dir.x).normalize(), way = b.way * (side === 'L' ? -1 : 1);
    // Where the blade comes from. A left hand cuts the other way around.
    const from = right.clone().applyAxisAngle(dir, side === 'L' ? -Math.PI - b.tilt : b.tilt).multiplyScalar(b.way), end = m.heavy && last, strong = end || b.share > 0.4 && m.heavy;
    // What blows up or goes off with a blow is paid for by the edge.
    const whole = this.power * m.power * b.share, power = (whole / bites) * (m.quirk === 'blast' ? 0.68 : m.quirk === 'volley' ? 0.75 : 1) * (low ? 0.75 + Math.min(1.25, this.fell / 26) : 1), white = color.clone().lerp(WHITE, 0.3), ground = g.world.height(at.x, at.z), life = strong ? 0.34 : 0.24, size = (2.2 + len * 0.5) * K;
    const arc = (axis: THREE.Vector3, across: THREE.Vector3, k: number, slow = 1) => {
      sprites.emit('sweep', at, { size: far * k, grow: 1.12, color, life: life * slow, axis, side: across, vel: pilot.vel, drag: 4 });
      sprites.emit('sweep', at, { size: far * k * 0.72, grow: 1.2, color: white, life: life * 0.72 * slow, axis, side: across, vel: pilot.vel, drag: 4 });
    };

    // The first bite is a cut like any other. After that it only chews.
    if (bite) {
      for (const h of this.caught(b, at, dir, far)) {
        g.bite(h.foe, power, h.at, dir, from, size * 0.35, color, false, mine, this.extra, h.weak, 0.015);
        for (let i = 0; i < 5; i++) sprites.emit('spark', h.at, { size: 0.13 * Math.sqrt(K), color: i % 2 ? color : WHITE, life: 0.35, vel: dir.clone().multiplyScalar(-16).addScaledVector(scatter(), 15), gravity: 34, drag: 1.5 });
      }
      g.sound.play('hiss', at, 0.7); this.shake(0.07);
      return;
    }

    switch (b.shape) {
      case 'arc': arc(dir, from, strong ? 1.05 : 0.95); break;
      case 'crack': {
        arc(dir, from, 1, 0.8);
        const tip = at.clone().addScaledVector(dir, far * 0.92);
        sprites.emit('burst', tip, { size: 2.4 * K + size * 0.5, color: white, life: 0.11 }); sprites.emit('ring', tip, { size: 1.4 * K, grow: 4, color, life: 0.22 });
        g.sound.play('crack', tip, 1);
        break;
      }
      case 'spin': {
        // All the way around, tipped over if the body is.
        const axis = flat.clone().applyAxisAngle(right, -b.tilt * 0.5), over = new THREE.Vector3().crossVectors(axis, UP).normalize().applyAxisAngle(axis, b.tilt).multiplyScalar(way);
        arc(axis, over, 1); arc(axis.clone().negate(), over.clone().negate(), 1);
        break;
      }
      case 'thrust': {
        const long = dir.clone().multiplyScalar(far * 1.3), hip = at.clone().addScaledVector(right, (side === 'L' ? -1.4 : 1.4) * K), turn = across(dir);
        sprites.emit('beam', hip, { size: (1.05 + len * 0.1) * K, color, life: 0.2, axis: long }); sprites.emit('beam', hip, { size: 0.4 * K, color: WHITE, life: 0.14, axis: long });
        for (const k of [0.45, 0.8, 1.1]) sprites.emit('pulse', at.clone().addScaledVector(dir, far * k), { size: (1.1 + (1.2 - k) * 2.2) * K, grow: 1.9, color, life: 0.17 + k * 0.08, ...turn });
        break;
      }
      case 'punch': {
        const fist = at.clone().addScaledVector(dir, Math.min(far, 6.5 * Math.max(1, K))).addScaledVector(from, 0.6 * K * b.way), turn = across(dir);
        sprites.emit('burst', fist, { size: (strong ? 4.6 : 2.6) * K, color: white, life: 0.1 });
        for (const k of strong ? [1, 1.7, 2.6] : [1, 1.5]) sprites.emit('pulse', fist.clone().addScaledVector(dir, k * 1.6 * K), { size: 1.2 * k * K, grow: 2.4, color, life: 0.13 + k * 0.05, ...turn });
        for (let i = 0; i < (strong ? 14 : 6); i++) sprites.emit('spark', fist, { size: 0.1 * Math.sqrt(K), color, life: 0.2, vel: dir.clone().multiplyScalar(26 + Math.random() * 30).addScaledVector(scatter(), 12), drag: 3 });
        break;
      }
      case 'slam': arc(flat.clone().lerp(UP, 0.12).normalize(), UP, 1);
    }

    // What comes down on the ground breaks it.
    if (b.shape === 'slam' && at.y - ground < pilot.size.y + 6) {
      const p = new THREE.Vector3(at.x, ground, at.z).addScaledVector(flat, low ? 0 : far * 0.5);
      p.y = g.world.height(p.x, p.z);
      g.effects.shockwave(p, far * 1.25, color, 0.42); g.effects.shockwave(p, far * 0.8); g.effects.scorch(p, far * 0.42, color);
      // Cracks run on ahead, or in every direction after a fall.
      for (let i = 0, n = low ? 10 : 6; i < n; i++) {
        const a = low ? flat.clone().applyAxisAngle(UP, (i / n) * Math.PI * 2) : flat.clone().applyAxisAngle(UP, (Math.random() - 0.5) * 0.5), q = p.clone().addScaledVector(a, low ? far * 0.55 : far * (0.1 + i * 0.16));
        q.y = g.world.height(q.x, q.z) + 0.3;
        sprites.emit('burst', q, { size: (1.6 + Math.random() * 1.4) * K, color, life: 0.18, delay: low ? 0.05 : i * 0.03 });
        for (let k = 0; k < 3; k++) sprites.emit('spark', q, { size: 0.14 * Math.sqrt(K), color: k ? g.effects.dust : color, life: 0.7, delay: low ? 0.03 : i * 0.03, vel: { x: a.x * 9 + (Math.random() - 0.5) * 9, y: 14 + Math.random() * 18, z: a.z * 9 + (Math.random() - 0.5) * 9 }, gravity: 46 });
      }
      g.sound.boom(p, low ? 4 + Math.min(4, this.fell / 12) : 3.4);
      this.shake(low ? 0.6 : 0.42);
    }
    if (hand.mount && strong) this.trigger(hand.mount);
    if (m.quirk === 'volley') this.volley(at, dir, whole);

    // What a dreadmech brings down breaks one patch of ground, and only that.
    const hit = giant && b.shape === 'slam' ? this.caught(b, new THREE.Vector3(at.x, ground + 3, at.z).addScaledVector(flat, low ? 0 : far * 0.58), dir, far * (low ? 1 : 0.64)) : this.caught(b, b.shape === 'slam' ? at.clone().addScaledVector(flat, low ? 0 : far * 0.35).setY(at.y - 2) : at, dir, far), ram = m.quirk === 'ram' && strong;
    for (const { foe, at: spot, weak } of hit) g.bite(foe, power, spot, dir, b.shape === 'thrust' || b.shape === 'punch' ? dir : from, size * (b.shape === 'punch' ? 0.6 : 1), color, strong, mine, this.extra, weak || ram, strong ? 0.115 : 0.055 * Math.min(1, b.share * 2)); // many small cuts would stop the clock for longer than one big one
    if (m.quirk === 'blast') this.erupt(hit[0]?.at ?? at.clone().addScaledVector(b.shape === 'slam' ? flat : dir, low ? 0 : far * 0.7), whole);
    if (ram && hit[0]) this.stake(hit[0].at, dir);
    this.hew(at.clone().addScaledVector(b.shape === 'spin' ? flat : dir, far * 0.6), far * 0.3, power, color, dir);
    if (m.wave && last) this.crescent(at, dir, from, size * 1.35, power * 0.5, 0.75);

    g.view.spark(at.clone().addScaledVector(dir, far * 0.7), 13 * K + size, color.clone().multiplyScalar(0.45), 0.16);
    if (mine) { g.rig.swing(way * (strong ? 1.5 : 0.7), strong ? 1 : 0.35); g.rig.push(b.shape === 'thrust' || b.shape === 'punch' ? dir.clone().multiplyScalar(strong ? 9 : 5) : from.clone().multiplyScalar(strong ? -9 : -4)); }
    this.shake((strong ? 0.32 : 0.1) * (giant ? 1.6 : 1));
    if (giant) g.sound.boom(at.clone().addScaledVector(dir, far * 0.6), strong ? 3.4 : 2);
    g.sound.play(b.shape === 'punch' ? 'punch' : strong ? 'cleave' : b.shape === 'thrust' ? 'thrust' : 'slash', at, strong ? 1.4 : 0.8 + b.share * 0.3);
  }

  private shake(v: number) { if (this.by.mine) this.g.rig.shake(v); }

  private crescent(at: THREE.Vector3, dir: THREE.Vector3, side: THREE.Vector3, size: number, damage: number, life: number, speed = 88) {
    this.g.shots.fire({ mine: this.by.mine, look: 'slash', p: at.clone().addScaledVector(dir, 3 * this.k), v: dir.clone().multiplyScalar(speed), damage, size, color: this.hand!.color, life, r: size * 0.75, pierce: true, side, extra: this.extra });
  }

  /** A blade that meets a wall leaves a mark on it. */
  private hew(at: THREE.Vector3, r: number, power: number, color: THREE.Vector3, dir: THREE.Vector3) {
    const { g } = this, prop = g.world.solidAt(at, r);
    if (this.by.mine) g.world.cut(at, at, r + 1.2 * this.k, power * 0.6);
    if (!prop) return;
    g.effects.impact(at, dir.clone().negate(), 2, color);
    if (this.by.mine) g.world.damage(prop, power * 0.6, this.pilot.pos);
  }

  /** A gun or a ram in the same weapon goes off with the heavy blows. */
  private trigger({ inst }: FxMount) {
    const at = new THREE.Vector3(), out = new THREE.Vector3();
    for (const f of inst.fx) if (f.def.kind === 'muzzle' && f.def.shot !== 'slash') {
      this.pilot.actor.unit.recoil(f);
      at.setFromMatrixPosition(f.object.matrixWorld); out.setFromMatrixColumn(f.object.matrixWorld, 2).normalize();
      this.g.effects.muzzle(at, out, 2.4, this.hand!.color); this.g.effects.explode(at.clone().addScaledVector(out, 2), 1.6, this.hand!.color, { smoke: false });
      this.g.sound.play('cannon', at, 1.2);
    }
  }

  /** The charge in a weapon that blows up where it lands. */
  private erupt(at: THREE.Vector3, whole: number) {
    const { g, k, hand } = this, r = 5 + 6 * k, color = hand!.color;
    g.effects.explode(at, r * 0.75, color); g.effects.shockwave(at.clone().setY(g.world.height(at.x, at.z)), r * 1.8, color, 0.35);
    g.sound.boom(at, r * 0.5); this.shake(0.3);
    if (this.by.mine) g.blast(at.clone(), r, whole * 0.45, null, this.kind.shock);
  }

  /** A handful of shot from the gun in the blade. It carries much further than the edge. */
  private volley(at: THREE.Vector3, dir: THREE.Vector3, whole: number) {
    const { g, hand, k } = this, { color } = hand!, from = at.clone().addScaledVector(dir, 4 * k);
    if (hand!.mount) this.trigger(hand!.mount);
    for (let i = 0; i < 6; i++) g.shots.fire({ mine: this.by.mine, look: 'bolt', p: from, v: dir.clone().addScaledVector(scatter(), 0.07).normalize().multiplyScalar(170), damage: whole * 0.065, size: 0.6 * Math.sqrt(k), color, life: 0.34, r: 0.5, range: 26, far: 0.4, extra: this.extra });
    g.sound.play('scatter', from, 1);
  }

  /** Something has gone all the way through, and out on the other side. */
  private stake(at: THREE.Vector3, dir: THREE.Vector3) {
    const { g, k, hand } = this, { sprites } = g.view, { color } = hand!, turn = across(dir);
    sprites.emit('beam', at.clone().addScaledVector(dir, -5 * k), { size: 1.1 * k, color: WHITE, life: 0.2, axis: dir.clone().multiplyScalar(26 * k) }); sprites.emit('beam', at.clone().addScaledVector(dir, -5 * k), { size: 2.6 * k, color, life: 0.26, axis: dir.clone().multiplyScalar(22 * k) });
    for (const n of [0, 1, 2]) sprites.emit('pulse', at.clone().addScaledVector(dir, (3 + n * 6) * k), { size: (4.4 - n) * k, grow: 2.2, color, life: 0.2 + n * 0.07, ...turn });
    g.sound.play('rail', at, 1.2); this.shake(0.4);
  }

  /** For a build without launchers: what leaves the blade and keeps going. Each kind of blade has its own, see `content/blades.ts`. */
  sever(aim: THREE.Vector3) {
    const { pilot, g, hand, kind: { wave, shock }, extra } = this, { mine } = this.by;
    if (!hand) return;
    const at = pilot.center(new THREE.Vector3()), dir = aim.clone().sub(at).normalize(), flat = new THREE.Vector3(dir.x, 0, dir.z).normalize(), side = new THREE.Vector3(-dir.z, 0, dir.x).normalize(), K = Math.sqrt(this.k), { color } = hand;
    const { n = 1, gap = 0, fan = 0, tilt = 0, big = 1, fast = 1 } = wave, total = (this.power / EDGE / Math.max(1, MIGHT[pilot.craft])) * SALVO * wave.load, size = (5 + hand.len * 0.8) * K * big, clip: ClipName = this.giant ? HEAVES[wave.way] : this.beast ? (wave.way === 'cuts' && gap ? 'beast.reel' : HOWLS[wave.way]) : this.style === 'fist' && wave.way !== 'quake' ? 'ram' : wave.way === 'cuts' && gap && n > 2 ? 'flurry' : SENDS[wave.way];
    // The arms of a dreadmech have to come around first, and only then does it know where that went.
    const lead = this.giant ? clips[clip].time * [clips[clip].hit].flat().at(-1)! : 0, then = (wait: number, act: () => void) => this.later.push({ at: this.clock + lead + wait, act });
    if (this.giant) {
      this.due = []; this.wait = clips[clip].time * 0.85; this.free = Math.max(this.free, this.clock + this.wait);
      then(0, () => { pilot.center(at); dir.copy(this.bearing(at, this.mark)); flat.set(dir.x, 0, dir.z).normalize(); side.set(-flat.z, 0, flat.x); if (mine) g.rig.swing(1.5, 1); this.shake(0.5); g.sound.boom(at, 3); });
    }
    pilot.actor.unit.act(clips[clip], hand.limb, hand.side);
    g.sound.play('cleave', at, 1.3);
    if (wave.way === 'cuts') for (let i = 0; i < n; i++) then(i * gap, () => {
      const from = pilot.center(new THREE.Vector3()), out = dir.clone().applyAxisAngle(UP, (i - (n - 1) / 2) * fan);
      this.crescent(from, out, side.clone().applyAxisAngle(UP, (i - (n - 1) / 2) * fan).applyAxisAngle(out, i * tilt), size, (total / n) * (fan ? 1.2 : 1), 1.15 / Math.sqrt(fast), 88 * fast);
      if (i) g.sound.play('swing', from, 1);
    });
    else if (wave.way === 'quake') {
      const hits = new Map<Foe, number>(), r = 9 * K * big;
      for (let i = 0; i < 8; i++) then(0.16 + i * 0.055, () => {
        const p = at.clone().addScaledVector(flat, (7 + i * 9) * K);
        p.y = g.world.height(p.x, p.z);
        g.effects.explode(p, r * 0.5, color); g.effects.shockwave(p, r * 1.3, color, 0.3); g.effects.scorch(p, r * 0.6, color); g.view.spark(p, 16, color, 0.12);
        g.sound.boom(p, 3); this.shake(0.2);
        if (!mine) return;
        // Whoever is wide stands on more than one crack, but only two of them count.
        for (const f of [...g.foes.live]) if (f.solid && (hits.get(f) ?? 0) < 2 && f.balls.some((b) => b.p.distanceTo(p) < b.r + r)) { hits.set(f, (hits.get(f) ?? 0) + 1); g.strike(f, total * 0.55, p.clone().lerp(f.center, 0.4), UP.clone(), false, extra); }
        g.world.blast(p, r * 0.6, total * 0.12);
      });
    } else if (wave.way === 'lance') for (let i = 0; i < n; i++) then(0.12 + i * 0.03, () => {
      const from = pilot.center(new THREE.Vector3()), out = dir.clone().applyAxisAngle(UP, (i - (n - 1) / 2) * fan);
      g.shots.beam(from.addScaledVector(out, 3 * this.k), out, 95 * K, (total * 1.1) / n, 2.2 * K * big, color, mine, { pierce: true, big: 1.5, extra });
      g.sound.play('rail', from, 1);
    });
    else if (wave.way === 'shell') then(0.14, () => {
      const from = pilot.center(new THREE.Vector3()).addScaledVector(dir, 4 * this.k);
      g.shots.fire({ mine, look: 'shell', p: from, v: dir.clone().multiplyScalar(105), damage: total * 0.9, size: 1.5 * K * big, color, life: 1.3, r: 1.2 * K, splash: 10 * K * big, turn: 1.6, top: 105, target: this.by.lock, extra });
      g.effects.muzzle(from, dir, 2.6 * K, color); g.sound.play('cannon', from, 1.4);
    });
    else then(0.2, () => {
      const heart = pilot.center(new THREE.Vector3()), r = (15 + hand.len * 1.2) * K * big, axis = flat.clone();
      for (const s of [1, -1]) for (const w of [1, 0.75]) g.view.sprites.emit('sweep', heart, { size: r * w * 0.8, grow: 1.35, color, life: 0.4, axis: axis.clone().multiplyScalar(s), side: new THREE.Vector3(-flat.z, 0, flat.x).multiplyScalar(s) });
      g.view.sprites.emit('ring', heart, { size: r * 0.5, grow: 2.4, color, life: 0.35 }); g.effects.shockwave(heart.clone().setY(g.world.height(heart.x, heart.z)), r * 1.5, color, 0.45);
      g.sound.play('cleave', heart, 1.6);
      if (mine) { g.blast(heart, r, total * 1.25, null, shock); for (const f of g.foes.live) if (f.solid && extra.burn && f.center.distanceTo(heart) - f.reach < r) g.ignite(f, total * 0.1 * extra.burn, extra.burn, color); }
    });
    if (mine) g.rig.swing(1.5, 1);
    this.shake(0.4);
  }

  /* ---- a weapon that leaves the hand ---- */

  private hurl(m: Move, aim: THREE.Vector3) {
    const { pilot, g, by, hand } = this;
    if (!hand?.mount) return;
    let { inst } = hand.mount;
    while (inst.parent && inst.parent.def.kind !== 'arm') inst = inst.parent;
    const from = pilot.center(new THREE.Vector3()), { lock } = by, gap = lock ? lock.center.distanceTo(from) : Infinity, dir = new THREE.Vector3().subVectors(gap < 52 ? lock!.center : aim, from).normalize(), far = gap < 52 ? gap + 5 : 36;
    this.discs = [{ inst, age: 0, life: Math.max(0.62, m.next - [clips[m.clip].hit].flat()[0]! * m.time + 0.16), apex: from.clone().addScaledVector(dir, far), at: from.clone(), dir, damage: this.power * m.power * 0.45, hits: new Map(), whirr: 0 }];
    pilot.actor.thrown = () => { for (const d of this.discs) this.carry(d); };
    this.free = Math.max(this.free, this.clock + this.discs[0]!.life);
    g.sound.play('cleave', from, 1.2);
    if (by.mine) g.rig.swing(1.4, 0.8);
  }

  private fly(d: Disc, dt: number) {
    const { g, pilot, by } = this, color = this.hand!.color, { lock } = by, before = d.age / d.life;
    d.age += dt; d.whirr -= dt;
    const t = d.age / d.life, home = pilot.center(new THREE.Vector3());
    if (t >= 1) { pilot.actor.thrown = null; g.sound.play('bite', home, 0.6); g.view.sprites.emit('ring', home, { size: 2 * this.k, grow: 2, color, life: 0.18 }); return false; }
    if (lock?.solid && t < 0.55 && lock.center.distanceTo(d.apex) < 24) d.apex.lerp(lock.center, 1 - Math.exp(-7 * dt));
    // Out fast, a moment where it stays and grinds, and back in a curve.
    const k = Math.min(1, Math.sin(Math.PI * t) * 1.35), side = new THREE.Vector3(-d.dir.z, 0, d.dir.x), was = d.at.clone();
    d.at.copy(home).lerp(d.apex, k).addScaledVector(side, Math.sin(Math.PI * 2 * t) * (this.style === 'spear' ? 0 : 5));
    if (d.whirr <= 0) { d.whirr = 0.11; g.sound.play('swing', d.at, 1.2); }
    g.view.spark(d.at, 14, color.clone().multiplyScalar(0.5), 0.1);
    // A disc of light, so that it can be followed all the way out. A spear drags a line instead.
    if (this.style === 'spear') g.view.sprites.emit('beam', was, { size: 0.5 * this.k, color, life: 0.2, axis: d.at.clone().sub(was) });
    else { const a = d.age * 26, axis = new THREE.Vector3(Math.cos(a), 0.15, Math.sin(a)).normalize(); g.view.sprites.emit('sweep', d.at, { size: (3.4 + this.hand!.len * 0.7) * this.k, color, life: 0.13, axis, side: new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)) }); }
    if (before < 0.5 !== t < 0.5) this.shake(0.12);
    for (const foe of g.foes.live) {
      const h = d.hits.get(foe) ?? { n: 0, at: -9 };
      if (!foe.solid || h.n >= 3 || d.age - h.at < 0.13) continue;
      const ball = foe.balls.find((b) => b.p.distanceTo(d.at) < b.r + (3.4 + this.hand!.len * 0.45) * Math.sqrt(this.k));
      if (!ball) continue;
      d.hits.set(foe, { n: h.n + 1, at: d.age });
      g.bite(foe, d.damage, d.at.clone().lerp(ball.p, 0.6), d.at.clone().sub(was).normalize(), side, 3, color, false, by.mine, this.extra, !!ball.weak);
    }
    return true;
  }

  /** Takes the weapon out of the hand and puts it where it flies. Runs after the body has moved, and before anything is drawn. */
  private carry(d: Disc) {
    const hand = d.inst.object.matrixWorld, back = hand.clone().invert(), blade = this.hand!.mount!.object.matrixWorld;
    const tip = new THREE.Vector3().setFromMatrixPosition(blade).applyMatrix4(back), along = tip.clone().normalize(), edge = new THREE.Vector3().setFromMatrixColumn(blade, 2).transformDirection(back);
    let normal = new THREE.Vector3().crossVectors(along, edge);
    if (normal.lengthSq() < 0.02) normal = new THREE.Vector3().crossVectors(along, Math.abs(along.x) < 0.8 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1));
    normal.normalize();
    // Flat, and around itself. A spear flies straight.
    const spear = this.style === 'spear', turn = d.age * 26, ahead = new THREE.Vector3(d.dir.x, spear ? d.dir.y : 0, d.dir.z).normalize(), up = new THREE.Vector3(ahead.z * 0.25, 1, -ahead.x * 0.25).normalize(), out = spear ? ahead : ahead.clone().addScaledVector(up, -ahead.dot(up)).normalize().applyAxisAngle(up, turn);
    if (spear) up.addScaledVector(out, -up.dot(out)).normalize();
    const world = new THREE.Matrix4().makeBasis(out, up, new THREE.Vector3().crossVectors(out, up)), own = new THREE.Matrix4().makeBasis(along, normal, new THREE.Vector3().crossVectors(along, normal)).transpose();
    const size = Math.cbrt(Math.abs(hand.determinant())), place = new THREE.Matrix4().makeTranslation(d.at.x, d.at.y, d.at.z).multiply(world).multiply(new THREE.Matrix4().makeScale(size, size, hand.determinant() < 0 ? -size : size)).multiply(own).multiply(new THREE.Matrix4().makeTranslation(-tip.x * 0.55, -tip.y * 0.55, -tip.z * 0.55));
    place.multiply(back);
    d.inst.object.traverse((o) => { o.matrixWorld.premultiply(place); });
    if (this.hand!.limb) this.hand!.limb.edge = 1; // it cuts all the way
  }
}
