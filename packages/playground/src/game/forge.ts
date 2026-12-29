import type { Order, Ware } from './smith.ts';

/** Sends orders for pieces of a planet to a few workers, the most urgent first. */
interface Job { order: Order; weight: number; done: (w: Ware) => void }

export class Forge {
  private idle: Worker[] = [];
  private all: Worker[] = [];
  private queue: Job[] = [];
  private open = new Map<number, Job>();
  private n = 0;

  constructor(hands = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 2))) {
    for (let i = 0; i < hands; i++) {
      const w = new Worker(new URL('./forge.worker.ts', import.meta.url), { type: 'module' });
      w.onmessage = ({ data }: MessageEvent<{ n: number; ware: Ware }>) => { const job = this.open.get(data.n); this.open.delete(data.n); this.idle.push(w); this.next(); job?.done(data.ware); };
      w.onerror = (e) => console.error('The forge broke down:', e.message);
      this.idle.push(w); this.all.push(w);
    }
  }

  get busy() { return this.queue.length + this.open.size; }
  /** Smaller weights go first. */
  ask(order: Order, weight: number, done: (w: Ware) => void) { this.queue.push({ order, weight, done }); this.next(); }
  /** Forgets everything that nobody has started on. What is on the anvil is thrown away when it comes. */
  drop() { this.queue = []; this.open.clear(); }

  private next() {
    while (this.idle.length && this.queue.length) {
      let best = 0;
      this.queue.forEach((j, i) => { if (j.weight < this.queue[best]!.weight) best = i; });
      const [job] = this.queue.splice(best, 1), n = ++this.n;
      this.open.set(n, job!);
      this.idle.pop()!.postMessage({ n, order: job!.order });
    }
  }
}
