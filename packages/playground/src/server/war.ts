import { HOME, planetOf, planets, wavesOf, type Planet } from '../content/planets.ts';
import { isKaijuWave, wavesToKaiju } from '../content/waves.ts';
import type { Score, WorldInfo } from '../net/protocol.ts';
import { Battle, siteOf, type Line, type Seat } from './battle.ts';

/** Seconds that a wave takes, and one with kaiju, where nobody but the locals is fighting. After `COLD` seconds without players a battle is only a number on a map. */
const WAVE = 70, HEAVY = 170, COLD = 45, GOSSIP = 2.5;

/** One planet. If somebody is there it has a battle, and if not the war goes on by the clock. */
interface Theatre { planet: Planet; battle: Battle | null; empty: number; wave: number; front: number; freed: number; clock: number }

/** Somebody's place in the war: which battle they are in, and which seat they have there. */
export interface Post { battle: Battle; seat: Seat; line: Line }

/** All battles, on all planets, at the same time. */
export class War {
  private readonly theatres = new Map<string, Theatre>();
  private readonly left = new Map<string, Score & { at: number }>();
  private readonly posts = new Map<Seat, Post>();
  private quiet = 0;

  constructor(private seed?: string) {
    for (const planet of planets) {
      const [first, last] = wavesOf(planet), home = planet.id === HOME;
      // Out there it has been going on for a while.
      const wave = home ? first : first + Math.floor(Math.random() * (last - first + 1));
      this.theatres.set(planet.id, { planet, battle: null, empty: 0, wave, front: 1 + Math.floor(Math.random() * planet.sites.length) * (home ? 0 : 1), freed: 0, clock: Math.random() * WAVE });
    }
  }

  battle(id: string): Battle {
    const t = this.theatres.get(id) ?? this.theatres.get(HOME)!;
    if (!t.battle) {
      const b = (t.battle = new Battle(this.seed, t.planet, this.left, t.front));
      b.freed = t.freed;
      if (t.wave !== wavesOf(t.planet)[0]) b.skipTo(t.wave);
      b.onJump = (seat, planet) => this.move(seat, planet);
      b.atlas = () => this.atlas;
      t.empty = 0;
    }
    return t.battle;
  }

  join(line: Line, id = HOME): Post | null {
    const battle = this.battle(id), seat = battle.join(line);
    if (!seat) return null;
    const post = { battle, seat, line };
    this.posts.set(seat, post);
    return post;
  }
  leave(post: Post) { this.posts.delete(post.seat); post.battle.leave(post.seat); }

  /** Takes somebody from one battle to another. If there is no room, they stay where they are. */
  private move(seat: Seat, id: string) {
    const post = this.posts.get(seat), to = this.battle(id);
    if (!post || to.full) { post?.battle.greet(seat); return; }
    post.battle.leave(seat, true);
    this.posts.delete(seat);
    post.battle = to; post.seat = to.join(post.line)!;
    this.posts.set(post.seat, post);
    to.receive(post.seat, seat);
  }

  get players() { return this.posts.size; }
  get atlas(): WorldInfo[] {
    return [...this.theatres.values()].map((t): WorldInfo => {
      if (t.battle) return t.battle.info;
      const heavy = isKaijuWave(t.wave);
      return { id: t.planet.id, wave: t.wave, kaiju: heavy ? Math.max(1, Math.ceil((Math.ceil(t.wave / 10)) * (1 - t.clock / HEAVY))) : 0, next: wavesToKaiju(t.wave), pilots: 0, site: siteOf(t.planet, t.front).id, storm: null, freed: t.freed };
    });
  }

  run(dt: number) {
    if (!this.posts.size) return; // nobody is there to ask how it goes
    for (const t of this.theatres.values()) {
      const { battle } = t, [first, last] = wavesOf(t.planet), home = t.planet.id === HOME;
      if (battle) {
        if (battle.seats.size) { t.empty = 0; battle.run(dt); t.wave = Math.max(first, battle.level); t.front = battle.front.n; t.freed = battle.freed; continue; }
        // At home the monsters hold their breath until somebody comes back, or nobody could ever start at the first wave.
        if (home || (t.empty += dt) < COLD) continue;
        t.battle = null; t.clock = 0;
      } else if (!home && (t.clock += dt) > (isKaijuWave(t.wave) ? HEAVY : WAVE)) {
        t.clock = 0;
        if (isKaijuWave(t.wave)) t.front++;
        if (t.wave >= last) { t.wave = first; t.freed++; } else t.wave++;
      }
    }
    if ((this.quiet += dt) > GOSSIP) { this.quiet = 0; for (const t of this.theatres.values()) if (t.battle?.seats.size) t.battle.gossip(); }
  }

  /** For trying things out. */
  skipTo(wave: number) { this.battle(HOME).skipTo(wave); }
  get health() { const b = this.battle(HOME); return { players: this.players, wave: b.level, front: b.front.site, planets: [...this.theatres.values()].filter((t) => t.battle?.seats.size).map((t) => planetOf(t.planet.id).name) }; }
}
