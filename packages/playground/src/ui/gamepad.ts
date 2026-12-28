import { PAD, brandOf, padIndex, padName, type PadButton } from '../content/controls.ts';
import { h } from '../engine/ui/dom.ts';
import type { Game } from '../game/game.ts';

/** How far a stick has to go before it counts, since none rests exactly in the middle, and from where on it is all the way over. */
const DEAD = 0.15, FULL = 0.95;
/** How far a trigger has to be pulled. */
const PULL = 0.3;
/** A stick that wobbles does not take over from the mouse. This much of a push does. */
const STIR = 0.5;
/** The view turns as if a mouse had moved this many pixels a second, so that "Aim speed" counts for both. */
const TURN = 1250;
/** Up and down is slower than round and round, and with something in the sights everything is, short of a full push. */
const TILT = 0.7, CALM = 0.6;
/** Up and down stay in their column. Whoever holds down in a list would otherwise end up on the other side of the screen. */
const COLUMN = 160;
/** Seconds until a direction that is held moves on, the first time and after that. */
const WAIT = 0.36, AGAIN = 0.1;

/** A stick without its dead zone: a direction whose length goes from 0 to 1. */
export function tilt(x = 0, y = 0) {
  const d = Math.hypot(x, y);
  if (!(d > DEAD)) return { x: 0, y: 0, far: 0 };
  const far = Math.min(1, (d - DEAD) / (FULL - DEAD));
  return { x: (x / d) * far, y: (y / d) * far, far };
}

/** Which buttons are down, and after them whether each stick is pushed. */
export function doing({ buttons, axes }: Pick<Gamepad, 'buttons' | 'axes'>) {
  const pushed = (i: number) => Math.hypot(axes[i] ?? 0, axes[i + 1] ?? 0) > STIR;
  return [...PAD.map((_, i) => { const b = buttons[i]; return !!b && (b.pressed || b.value > PULL); }), pushed(0), pushed(2)];
}
/** Something new happened. A trigger that is stuck, or a stick that something lies on, counts once and not in every frame. */
export const woke = (now: readonly boolean[], was: readonly boolean[] = []) => now.some((is, i) => is && !was[i]);

const long = (e: Element) => e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY);
/** The list around a control that scrolls, if there is one. */
function listOf(e: Element, layer: Element) {
  for (let box = e.parentElement; box && box !== layer; box = box.parentElement) if (long(box)) return box;
  return null;
}

export interface Box { left: number; right: number; top: number; bottom: number }
/** The box to go to from another one in a direction: near, and as straight ahead as possible. -1 if there is none. */
export function ahead(from: Box, all: readonly Box[], dx: number, dy: number) {
  const mid = (b: Box) => ({ x: (b.left + b.right) / 2, y: (b.top + b.bottom) / 2 }), a = mid(from);
  let best = -1, least = Infinity;
  all.forEach((b, i) => {
    const m = mid(b), gap = dx > 0 ? b.left - from.right : dx < 0 ? from.left - b.right : dy > 0 ? b.top - from.bottom : from.top - b.bottom;
    if ((m.x - a.x) * dx + (m.y - a.y) * dy < 1 || gap < -6) return;
    const aside = dx ? Math.max(0, b.top - from.bottom, from.top - b.bottom) : Math.max(0, b.left - from.right, from.left - b.right), off = dx ? Math.abs(m.y - a.y) : Math.abs(m.x - a.x);
    if (dy && aside > COLUMN) return;
    const cost = Math.max(0, gap) + aside * 3 + off * 0.1;
    if (cost < least) { least = cost; best = i; }
  });
  return best;
}

/** What the page around the game does for the two buttons that are not about a single control. */
export interface Page {
  /** Whatever is in front and has controls to choose from. */
  layer(): HTMLElement | null;
  /** MENU: launch, resume, join. */
  start(): void;
  /** B: one step back. */
  back(): void;
  /** What the buttons do right now, for the line at the bottom. */
  hint(): readonly (readonly [button: string, does: string])[];
  /** The controller was picked up or put down, or it is another one. */
  changed(): void;
}

/**
 * A controller. In a fight its buttons press the keys they stand for, and the sticks move and aim. Everywhere else it
 * goes from control to control. It is in use from the first button until somebody touches the keyboard, mouse or screen.
 */
export class Gamepads {
  /** A line that says what the buttons do outside of a fight. */
  readonly el = h('div', { class: 'pad-help', hidden: true });
  private index = -1;
  /** What every controller was doing in the last frame. */
  private last = new Map<number, readonly boolean[]>();
  /** Buttons that went down during this fight. The one that started it does not count, or everybody would begin with a jump. */
  private held = new Set<number>();
  private keys = new Set<string>();
  private steers = false;
  /** Where the focus was, for finding the way back after the controls have been redrawn. */
  private spot: Box | null = null;
  private layer: HTMLElement | null = null;
  private push = { x: 0, y: 0, left: 0 };
  private told = '';

  constructor(private game: Game, private root: HTMLElement, private page: Page) {
    const leave = () => this.use(false);
    addEventListener('keydown', leave, { capture: true });
    addEventListener('pointerdown', leave, { capture: true });
  }

  get on() { return this.game.input.pad; }

  /** A page that is not on https or localhost gets no controllers from some browsers. */
  private connected() {
    let all: (Gamepad | null)[] = [];
    try { all = [...(navigator.getGamepads?.() ?? [])]; } catch { /* a frame that is not allowed to */ }
    // Without the standard layout nobody knows which number is which button.
    return all.filter((p): p is Gamepad => !!p?.connected && p.mapping === 'standard');
  }

  private use(on: boolean) {
    const { input, sound, mode } = this.game;
    if (input.pad === on) return;
    input.pad = on;
    if (!on) {
      this.drop(); this.push.x = this.push.y = 0;
      // Not every browser lets a controller start the sound. A key or a click may.
      if (mode !== 'join') sound.start();
    }
    this.spot = null; this.layer = null;
    this.root.classList.toggle('pad-on', on);
    this.page.changed();
  }

  /** Lets go of everything it holds in the game. */
  private drop() {
    const { input } = this.game;
    for (const key of this.keys) input.lift(key);
    if (this.steers) input.stick.x = input.stick.z = 0;
    this.keys.clear(); this.held.clear(); this.steers = false;
  }

  /** Call once a frame, before the game reads its input. */
  poll(dt: number) {
    const { game, last } = this, all = this.connected().map((p) => { const now = doing(p); return { p, now, was: last.get(p.index) ?? [], woke: woke(now, last.get(p.index)) }; });
    last.clear();
    for (const { p, now } of all) last.set(p.index, now);
    let one = all.find(({ p }) => p.index === this.index);
    if (!one && this.index >= 0) {
      // Batteries run out in the middle of a battle.
      this.index = -1;
      if (this.on) { this.use(false); game.toMenu(); }
    }
    // With two of them on one computer the one that was picked up last counts.
    const next = one?.woke ? one : all.find((a) => a.woke), other = !!next && next !== one;
    if (other) { one = next; this.index = one.p.index; this.drop(); game.input.brand = brandOf(one.p.id); }
    if (!one) return;
    if (!document.hasFocus()) { this.drop(); return; }
    // The first press only says that somebody is there.
    if (!this.on) { if (one.woke) this.use(true); return; }
    if (other) { this.page.changed(); return; }

    const { p: pad, now, was } = one;
    const fresh = (name: PadButton) => { const i = padIndex(name); return !!now[i] && !was[i]; }, left = tilt(pad.axes[0], pad.axes[1]), right = tilt(pad.axes[2], pad.axes[3]);
    if (game.mode === 'fight') this.play(dt, now, was, left, right);
    else { this.drop(); this.choose(dt, now, fresh, left, right); }
    this.help();
  }

  private play(dt: number, now: readonly boolean[], was: readonly boolean[], left: ReturnType<typeof tilt>, right: ReturnType<typeof tilt>) {
    const { game: { input, lock }, held } = this;
    now.slice(0, PAD.length).forEach((is, i) => { if (!is) held.delete(i); else if (!was[i]) held.add(i); });
    // Two buttons can stand for one key. It stays down until both are up.
    const keys = new Set([...held].map((i) => PAD[i]![1]).filter((k) => k !== ''));
    for (const key of this.keys) if (!keys.has(key as never)) input.lift(key);
    for (const key of keys) if (!this.keys.has(key)) input.press(key);
    this.keys = keys;
    if (left.far || this.steers) { input.stick.x = left.x; input.stick.z = -left.y; this.steers = left.far > 0; }
    if (right.far) {
      const speed = TURN * right.far * (lock && right.far < 0.95 ? CALM : 1) * dt;
      input.turn(right.x * speed, right.y * speed * TILT);
    }
  }

  /* ---- everywhere else ---- */

  /** Text and colours need a keyboard and a mouse, so those fields are passed over. */
  private controls(layer: HTMLElement) {
    return [...layer.querySelectorAll<HTMLElement>('button:not(:disabled), input[type=range]')].filter((e) => e.getClientRects().length > 0);
  }

  private focus(el: HTMLElement) {
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    this.spot = el.getBoundingClientRect();
  }

  /** The control that has the focus. If it went away with a redraw, whatever stands in its place now. */
  private current(layer: HTMLElement) {
    const at = document.activeElement as HTMLElement | null, same = layer === this.layer;
    this.layer = layer;
    if (at && layer.contains(at) && at.matches('button:not(:disabled), input[type=range]')) { this.spot = at.getBoundingClientRect(); return at; }
    const all = this.controls(layer), { spot } = this, mid = (b: Box) => [(b.left + b.right) / 2, (b.top + b.bottom) / 2] as const;
    let to: HTMLElement | undefined;
    if (same && spot) {
      const [x, y] = mid(spot), away = (e: HTMLElement) => { const [a, b] = mid(e.getBoundingClientRect()); return Math.hypot(a - x, b - y); };
      to = all.map((e) => ({ e, d: away(e) })).sort((a, b) => a.d - b.d)[0]?.e;
    }
    to ??= all.find((e) => e.matches('.choices button, .launch')) ?? all[0];
    if (to) this.focus(to);
    return to;
  }

  private choose(dt: number, now: readonly boolean[], fresh: (name: PadButton) => boolean, left: ReturnType<typeof tilt>, right: ReturnType<typeof tilt>) {
    const { page, push } = this;
    if (fresh('MENU')) { page.start(); return; }
    if (fresh('B')) { page.back(); return; }
    const layer = page.layer();
    if (!layer) { if (fresh('A')) page.start(); return; }
    const at = this.current(layer);
    if (fresh('A')) { if (at?.matches('button')) at.click(); return; }
    const turn = Number(fresh('RB')) - Number(fresh('LB'));
    if (turn) {
      const tabs = [...(layer.querySelector('.tabs')?.children ?? [])] as HTMLElement[], i = tabs.findIndex((t) => t.classList.contains('on'));
      if (i >= 0) tabs[(i + turn + tabs.length) % tabs.length]!.click();
      return;
    }
    if (right.far) this.scroll(layer, at, right.y * 900 * dt);

    const is = (name: PadButton) => Number(now[padIndex(name)]), wide = Math.abs(left.x) > Math.abs(left.y), stick = left.far > 0.4;
    const x = is('D-PAD RIGHT') - is('D-PAD LEFT') || (stick && wide ? Math.sign(left.x) : 0), y = x ? 0 : is('D-PAD DOWN') - is('D-PAD UP') || (stick && !wide ? Math.sign(left.y) : 0);
    const turned = x !== push.x || y !== push.y;
    push.x = x; push.y = y;
    if (!x && !y) return;
    if (!turned && (push.left -= dt) > 0) return;
    push.left = turned ? WAIT : AGAIN;
    if (!at) return;
    if (x && at instanceof HTMLInputElement) {
      const min = Number(at.min), max = Number(at.max), step = Number(at.step) || 1;
      at.value = String(Number(at.value) + x * Math.max(step, Math.round((max - min) / 24 / step) * step));
      at.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    // Rows that are scrolled out of sight can only be reached from inside of their list.
    const near = (e: HTMLElement) => { const box = listOf(e, layer); if (!box || box.contains(at)) return true; const a = e.getBoundingClientRect(), b = box.getBoundingClientRect(), y = (a.top + a.bottom) / 2; return y > b.top && y < b.bottom; };
    const all = this.controls(layer).filter((e) => e !== at && near(e)), to = all[ahead(at.getBoundingClientRect(), all.map((e) => e.getBoundingClientRect()), x, y)];
    if (to) this.focus(to);
  }

  /** Moves the list around the focus, or else the longest one there is. */
  private scroll(layer: HTMLElement, at: HTMLElement | undefined, by: number) {
    const box = (at && listOf(at, layer)) ?? [...layer.querySelectorAll('*')].filter(long).sort((a, b) => b.scrollHeight - a.scrollHeight)[0] ?? null;
    if (box) box.scrollTop += by;
  }

  /** Says what the buttons do, where there is something to choose. */
  help() {
    const { game: { input, mode }, page, el } = this, show = input.pad && mode !== 'fight', hint = show ? page.hint() : [], text = hint.map(([b, does]) => `${padName(b, input.brand)} ${does}`).join('/');
    el.hidden = !hint.length;
    if (text === this.told) return;
    this.told = text;
    el.replaceChildren(...hint.map(([b, does]) => h('span', {}, h('kbd', {}, padName(b, input.brand)), does)));
  }
}
