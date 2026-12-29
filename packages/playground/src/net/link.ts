import { DELAY, PATH, VERSION, decodeSnapshot, encodePlayer, type FoePose, type Hit, type PlayerState, type Snapshot, type ToPlayer, type ToServer } from './protocol.ts';

/** What was going on at one moment: for everybody and everything the word before it, the word after it, and how far in between. */
export interface Moment { t: number; k: number; players: readonly (readonly [PlayerState, PlayerState])[]; foes: readonly (readonly [FoePose, FoePose])[] }

const NOTHING: Moment = { t: 0, k: 0, players: [], foes: [] };
/** Seconds between two words about the own machine. */
const PACE = 0.05;

/**
 * The line to the server. Snapshots come in at an uneven pace, so they are kept for a moment and played back evenly, a
 * little late. How late depends on the line: a shaky one gets more slack.
 */
export class Link {
  /** Server time that the page shows right now. */
  time = 0;
  open = false;
  /** Seconds since the last word from the server. */
  quiet = 0;
  onMessage: (m: ToPlayer) => void = () => {};
  onOpen: () => void = () => {};
  /** `why` is set if trying again would not help. */
  onLost: (why: 'full' | 'version' | null) => void = () => {};
  private ws: WebSocket | null = null;
  private snaps: (Snapshot & { off: number })[] = [];
  private slack = DELAY;
  private wait = 0.5;
  private since = 0;
  private hits: Hit[] = [];
  private props = new Map<number, [amount: number, x: number, z: number]>();
  private refused: 'full' | 'version' | null = null;

  constructor(private url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${PATH}`, private key = '') {}

  connect() {
    const ws = new WebSocket(this.url);
    ws.binaryType = 'arraybuffer';
    this.ws = ws;
    ws.onopen = () => { this.open = true; this.quiet = 0; this.snaps = []; this.say({ k: 'hello', v: VERSION, key: this.key, ...(this.planet ? { planet: this.planet } : {}) }); this.onOpen(); };
    ws.onmessage = (e: MessageEvent<string | ArrayBuffer>) => {
      this.quiet = 0;
      if (typeof e.data !== 'string') { this.take(decodeSnapshot(e.data)); return; }
      this.wait = 0.5;
      for (const m of JSON.parse(e.data) as ToPlayer[]) { if (m.k === 'full') this.refused = 'full'; this.onMessage(m); }
    };
    ws.onclose = (e) => {
      if (this.ws !== ws) return;
      this.open = false; this.ws = null; this.hits = []; this.props.clear();
      if (e.reason === 'version') this.refused = 'version';
      this.onLost(this.refused);
      if (this.refused) return;
      setTimeout(() => this.connect(), this.wait * 1000 * (0.8 + Math.random() * 0.4));
      this.wait = Math.min(8, this.wait * 1.7);
    };
  }

  /** Another battle has another clock. */
  fresh() { this.snaps = []; this.time = 0; this.hits = []; this.props.clear(); }
  /** The planet to ask for when the line comes back. */
  planet: string | null = null;

  /** Asks for a place in the battle of another planet. If the line is dead, or dies now, the next hello asks for it. */
  jump(planet: string) { this.planet = planet; this.say({ k: 'jump', planet }); }

  /** Tries again after the server said no. */
  retry() { this.refused = null; this.wait = 0.5; if (!this.ws) this.connect(); }

  say(m: ToServer) { if (this.open && this.ws!.readyState === WebSocket.OPEN) this.ws!.send(JSON.stringify(m)); }

  private take(s: Snapshot) {
    const off = s.t - performance.now() / 1000, last = this.snaps.at(-1);
    if (last && s.t < last.t) { this.snaps = []; this.time = 0; } // the battle started over
    this.snaps.push({ ...s, off });
    if (this.snaps.length > 60) this.snaps.shift();
  }

  /** Moves the shown time on and returns what there is to see at it. */
  advance(dt: number): Moment {
    const { snaps } = this;
    this.quiet += dt;
    // A line that has died does not always say so.
    if (this.open && this.quiet > 6) { this.ws?.close(); this.quiet = 0; }
    if (!snaps.length) return NOTHING;
    // The snapshot that took the shortest way tells what time it is over there, the longest how much slack is needed.
    let best = -Infinity, worst = Infinity;
    for (const s of snaps) { best = Math.max(best, s.off); worst = Math.min(worst, s.off); }
    const need = Math.min(0.4, Math.max(DELAY, 0.06 + best - worst));
    this.slack += (need - this.slack) * Math.min(1, dt * (need > this.slack ? 4 : 0.3));
    const goal = performance.now() / 1000 + best - this.slack, gap = goal - (this.time + dt);
    this.time = Math.abs(gap) > 0.6 ? goal : Math.max(this.time, this.time + dt + gap * Math.min(1, dt * 3));

    let i = snaps.length - 1;
    while (i > 0 && snaps[i]!.t > this.time) i--;
    const a = snaps[i]!, b = snaps[i + 1] ?? a, k = b === a ? 0 : Math.min(1, Math.max(0, (this.time - a.t) / (b.t - a.t)));
    const pair = <T extends { id: number }>(from: readonly T[], to: readonly T[]) => { const next = new Map(to.map((x) => [x.id, x])); return from.map((x) => [x, next.get(x.id) ?? x] as const); };
    return { t: this.time, k, players: pair(a.players, b.players), foes: pair(a.foes, b.foes) };
  }

  /** The newest place the server knows for a player. For the map, not for drawing. */
  get latest(): Snapshot | null { return this.snaps.at(-1) ?? null; }

  /* ---- what the own machine does, collected and sent in one go ---- */

  hit(foe: number, amount: number, weak: boolean, x: number, y: number, z: number, shock = amount) {
    const i = this.hits.findIndex((h) => h[0] === foe && !!h[2] === weak), round = (v: number) => Math.round(v * 100) / 100, old = this.hits[i];
    const now: Hit = [foe, round((old?.[1] ?? 0) + amount), weak ? 1 : 0, round(x), round(y), round(z), round((old?.[6] ?? 0) + shock)];
    if (old) this.hits[i] = now; else this.hits.push(now);
  }
  break(prop: number, amount: number, x: number, z: number) { this.props.set(prop, [(this.props.get(prop)?.[0] ?? 0) + amount, x, z]); }

  report(dt: number, state: PlayerState | null) {
    if ((this.since += dt) < PACE || !this.open || this.ws!.readyState !== WebSocket.OPEN) return; // a line can be on its way out for a while before it says so
    this.since = Math.min(PACE, this.since - PACE);
    // The machine first, so that a hit never comes from somebody who is not there yet.
    if (state) this.ws!.send(encodePlayer(state));
    if (this.hits.length) { this.say({ k: 'hits', hits: this.hits }); this.hits = []; }
    if (this.props.size) { this.say({ k: 'props', props: [...this.props].slice(0, 150).map(([n, [a, x, z]]) => [n, Math.round(Math.min(4000, a)), Math.round(x), Math.round(z)] as const) }); this.props.clear(); }
  }
}

const TURN = Math.PI * 2;
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** Between two angles, the short way around. */
export const mixTurn = (a: number, b: number, k: number) => a + (((((b - a) % TURN) + TURN * 1.5) % TURN) - Math.PI) * k;
