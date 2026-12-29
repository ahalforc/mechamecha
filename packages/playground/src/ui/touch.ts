import { h } from '../engine/ui/dom.ts';
import type { Game } from '../game/game.ts';
import { onFoot } from '../game/hull.ts';

/** How far the stick goes, in pixels, and how far it has to go before it counts. */
const THROW = 52, DEAD = 0.16;
/** The view turns this much more for a finger than for a mouse, which has a whole table to move on. */
const QUICK = 2.3;
/** Buttons by their place: the key that each one stands for, and what fills it up. */
const BUTTONS = [['fire', 'KeyJ'], ['salvo', 'KeyR'], ['blade', 'KeyE'], ['heavy', 'KeyF'], ['shield', 'KeyV'], ['dash', 'ShiftLeft'], ['up', 'Space'], ['down', 'KeyC'], ['drive', 'KeyQ'], ['jump', 'KeyG']] as const;
type Name = (typeof BUTTONS)[number][0];

/**
 * Controls for a screen without keys. The left half is a stick that appears under the thumb, the right half turns the
 * view, and the buttons are in reach of the right thumb. A finger that slides off a button goes on turning the view, so
 * that one thumb can shoot and aim.
 */
export class Touch {
  private knob = h('i');
  private stick = h('div', { class: 'stick' }, this.knob);
  private buttons = new Map<Name, HTMLElement>(BUTTONS.map(([name]) => [name, h('div', { class: `pad ${name}` }, h('span', {}, name.toUpperCase()))]));
  private menu = h('button', { class: 'pad-menu', 'aria-label': 'Menu' }, 'MENU');
  readonly el = h('div', { class: 'touch', hidden: true }, this.stick, [...this.buttons.values()], this.menu);
  /** What every finger is doing. */
  private fingers = new Map<number, { what: 'stick' | 'look' | Name; x: number; y: number }>();
  /** Fingers are in use on this device. */
  on = false;

  constructor(private game: Game, private root: HTMLElement, on: boolean) {
    this.el.addEventListener('pointerdown', (e) => this.start(e));
    this.el.addEventListener('pointermove', (e) => this.drag(e));
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) this.el.addEventListener(end, (e) => this.end(e.pointerId));
    // Without this the browser would send a mouse click after every tap, zoom on a double one, and select text.
    for (const kind of ['touchstart', 'touchmove'] as const) this.el.addEventListener(kind, (e) => { if (e.target !== this.menu) e.preventDefault(); }, { passive: false });
    this.el.addEventListener('contextmenu', (e) => e.preventDefault());
    this.menu.onclick = () => game.toMenu();
    this.use(on);
  }

  use(on: boolean) { this.on = on; this.game.input.touch = on; this.root.classList.toggle('touch-on', on); if (!on) this.clear(); }

  private key(name: Name) { return BUTTONS.find(([n]) => n === name)![1]; }

  private start(e: PointerEvent) {
    const { input } = this.game, el = (e.target as HTMLElement).closest('.pad'), name = el && [...this.buttons].find(([, b]) => b === el)?.[0];
    if (e.target === this.menu) return;
    // The left half of the screen is for the stick. A second finger there turns the view.
    const left = e.clientX < this.root.clientWidth * 0.45 && ![...this.fingers.values()].some((f) => f.what === 'stick'), what = name ?? (left ? 'stick' : 'look');
    this.fingers.set(e.pointerId, { what, x: e.clientX, y: e.clientY });
    try { this.el.setPointerCapture(e.pointerId); } catch { /* the finger is gone already */ }
    if (name) { input.press(this.key(name)); el!.classList.add('held'); }
    else if (what === 'stick') { this.stick.classList.add('held'); this.stick.style.left = `${e.clientX}px`; this.stick.style.top = `${e.clientY}px`; this.stick.style.bottom = 'auto'; }
  }

  private drag(e: PointerEvent) {
    const f = this.fingers.get(e.pointerId), { input } = this.game;
    if (!f) return;
    const dx = e.clientX - f.x, dy = e.clientY - f.y;
    if (f.what !== 'stick') { input.turn(dx * QUICK, dy * QUICK); f.x = e.clientX; f.y = e.clientY; return; }
    const d = Math.hypot(dx, dy) || 1, far = Math.min(1, d / THROW), push = far < DEAD ? 0 : (far - DEAD) / (1 - DEAD);
    input.stick.x = (dx / d) * push; input.stick.z = (-dy / d) * push;
    this.knob.style.transform = `translate(${((dx / d) * far * THROW).toFixed(1)}px, ${((dy / d) * far * THROW).toFixed(1)}px)`;
  }

  private end(id: number) {
    const f = this.fingers.get(id), { input } = this.game;
    if (!f) return;
    this.fingers.delete(id);
    if (f.what === 'stick') this.center();
    else if (f.what !== 'look') { this.buttons.get(f.what)!.classList.remove('held'); input.lift(this.key(f.what)); }
  }

  private center() { const { stick } = this.game.input; stick.x = stick.z = 0; this.knob.style.transform = ''; this.stick.classList.remove('held'); this.stick.removeAttribute('style'); }
  clear() { for (const id of [...this.fingers.keys()]) this.end(id); this.center(); }

  /** Call when a sortie starts: not every machine has all the buttons. */
  begin() {
    const { game } = this, { craft } = game.pilot, foot = onFoot(craft);
    this.buttons.get('heavy')!.hidden = !foot;
    this.buttons.get('blade')!.firstChild!.textContent = foot ? 'BLADE' : craft === 'swarm' ? 'FORM' : 'PROW';
  }

  update() {
    const { game: { arsenal, shield, sync, pilot, mode, input, flight, stray } } = this, show = this.on && mode === 'fight' && !input.pad;
    if (this.el.hidden === show) { this.el.hidden = !show; if (!show) this.clear(); }
    if (!show) return;
    const fill = (name: Name, v: number, off = v < 1) => { const b = this.buttons.get(name)!; b.style.setProperty('--v', v.toFixed(2)); b.classList.toggle('wait', off); };
    fill('salvo', arsenal.salvo); fill('shield', shield.charge, shield.broken); if (!onFoot(pilot.craft)) fill('blade', arsenal.special);
    this.buttons.get('salvo')!.hidden = !arsenal.hasSalvo;
    this.buttons.get('drive')!.hidden = sync < 100;
    this.buttons.get('jump')!.hidden = !flight.ready && !stray; this.buttons.get('jump')!.firstChild!.textContent = flight.ready ? 'FTL' : 'FRONT';
  }
}
