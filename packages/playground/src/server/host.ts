import type { IncomingMessage, Server } from 'node:http';
import type { Duplex } from 'node:stream';
import { WebSocketServer, type WebSocket } from 'ws';
import { PATH } from '../net/protocol.ts';
import { Battle, type Line } from './battle.ts';

/** Bytes that may wait for a slow reader before snapshots are skipped, and before we give up on them. */
const SLOW = 256 * 1024, HOPELESS = 8 * 1024 * 1024;

/** Runs the battle and connects it to the network. Hangs onto any HTTP server, the one of Vite as well as our own. */
export class Host {
  readonly battle = new Battle();
  private sockets = new WebSocketServer({ noServer: true, maxPayload: 192 * 1024 });
  private timers: NodeJS.Timeout[] = [];
  private quiet = new WeakSet<WebSocket>();
  private last = performance.now();

  constructor() {
    // For trying things out: `WAVE=5 npm run dev` starts right before the first kaiju.
    const wave = Number(process.env.WAVE);
    if (wave > 0) this.battle.skipTo(Math.floor(wave));
    this.sockets.on('connection', (ws: WebSocket) => this.welcome(ws));
    this.timers.push(setInterval(() => this.tick(), 12), setInterval(() => this.check(), 15_000));
  }

  /** Takes over upgrades on our path and leaves all others alone, such as Vite's own. */
  readonly upgrade = (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    if (new URL(req.url ?? '/', 'http://x').pathname === PATH) this.sockets.handleUpgrade(req, socket, head, (ws) => this.sockets.emit('connection', ws, req));
  };
  attach(server: Pick<Server, 'on'>) { server.on('upgrade', this.upgrade); return this; }

  private welcome(ws: WebSocket) {
    const line: Line = {
      send: (data, eager) => {
        if (ws.readyState !== ws.OPEN || (!eager && ws.bufferedAmount > SLOW)) return;
        if (ws.bufferedAmount > HOPELESS) { ws.terminate(); return; }
        ws.send(data);
      },
      close: (reason) => ws.close(4000, reason),
    };
    const seat = this.battle.join(line);
    if (!seat) return;
    let strikes = 0;
    ws.on('message', (data: Buffer, binary: boolean) => {
      this.quiet.delete(ws);
      // A message that makes no sense costs its sender the line, sooner or later. It must never cost everybody the battle.
      try { this.battle.hear(seat, binary ? data : data.toString('utf8')); } catch { if (++strikes > 20) ws.terminate(); }
    });
    ws.on('pong', () => this.quiet.delete(ws));
    ws.on('close', () => this.battle.leave(seat));
    ws.on('error', () => ws.terminate());
  }

  private tick() {
    const now = performance.now(), dt = (now - this.last) / 1000;
    this.last = now;
    // Nobody is watching, so the monsters hold their breath. It all goes on when the next player connects.
    if (this.battle.seats.size) this.battle.run(dt);
  }

  /** Finds lines that broke without a word. */
  private check() { for (const ws of this.sockets.clients) { if (this.quiet.has(ws)) { ws.terminate(); continue; } this.quiet.add(ws); ws.ping(); } }

  get health() { const { battle } = this; return { ok: true, players: battle.seats.size, wave: battle.level, front: battle.front.sector }; }

  close() { for (const t of this.timers) clearInterval(t); for (const ws of this.sockets.clients) ws.close(4001, 'restart'); this.sockets.close(); }
}
