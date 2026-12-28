import type { Brand } from '../content/controls.ts';

/** Keyboard, mouse, touch and controller, read once per frame. */
export class Input {
  private down = new Set<string>();
  private fresh = new Set<string>();
  private dx = 0;
  private dy = 0;
  /** While off, keys go to the page as usual. */
  enabled = false;
  /** The browser let go of the mouse, for example because Escape was pressed. */
  onRelease: () => void = () => {};
  /** Fingers instead of a mouse. Then nothing takes the pointer. */
  touch = false;
  /** A controller instead of a mouse. Then nothing takes the pointer either. */
  pad = false;
  /** What is printed on the buttons of the controller that was used last. */
  brand: Brand = 'xbox';
  /** Where the thumb stick is, right and forward, -1..1. */
  readonly stick = { x: 0, z: 0 };
  /** Radians per pixel. */
  sensitivity = 0.0024;

  constructor(private canvas: HTMLCanvasElement) {
    addEventListener('keydown', (e) => {
      if (!this.enabled || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      if (!e.repeat) this.press(e.code);
    });
    addEventListener('keyup', (e) => this.down.delete(e.code));
    // A key that goes up while another window has the focus is never heard of.
    addEventListener('blur', () => this.down.clear());
    canvas.addEventListener('pointerdown', (e) => {
      if (!this.enabled || e.pointerType === 'touch') return;
      this.capture();
      this.press(`Mouse${e.button}`);
    });
    addEventListener('pointerup', (e) => this.down.delete(`Mouse${e.button}`));
    // Works without the lock too: then the view turns until the pointer leaves the window.
    addEventListener('mousemove', (e) => { if (this.enabled) { this.dx += e.movementX; this.dy += e.movementY; } });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => { if (!this.locked && this.enabled) this.onRelease(); });
  }

  get locked() { return document.pointerLockElement === this.canvas; }

  /** Takes the pointer. Some places, such as an embedded browser, refuse. The game plays without it. */
  capture() {
    if (this.locked || this.touch || this.pad) return;
    try { void Promise.resolve(this.canvas.requestPointerLock()).catch(() => {}); } catch { /* same as above */ }
  }

  release() { this.down.clear(); this.fresh.clear(); this.stick.x = this.stick.z = 0; if (this.locked) document.exitPointerLock(); }

  press(code: string) { this.down.add(code); this.fresh.add(code); }
  lift(code: string) { this.down.delete(code); }

  held(...codes: string[]) { return codes.some((c) => this.down.has(c)); }
  /** Went down since the last frame. */
  hit(...codes: string[]) { return codes.some((c) => this.fresh.has(c)); }
  axis(less: string, more: string) { return (this.down.has(more) ? 1 : 0) - (this.down.has(less) ? 1 : 0); }

  /** A finger has moved this many pixels, or a stick as good as. */
  turn(dx: number, dy: number) { this.dx += dx; this.dy += dy; }

  /** How far the view should turn, in radians. */
  look(dt: number) {
    const k = this.sensitivity, keys = 1.9 * dt;
    const out = { yaw: -this.dx * k - this.axis('ArrowLeft', 'ArrowRight') * keys, pitch: this.dy * k + this.axis('ArrowUp', 'ArrowDown') * keys * 0.7 };
    this.dx = this.dy = 0;
    return out;
  }

  /** Call when a frame has read everything it needs. */
  settle() { this.fresh.clear(); }
}
