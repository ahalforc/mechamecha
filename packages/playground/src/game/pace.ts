/**
 * Decides which refreshes of the screen are worth a frame.
 *
 * A browser asks for a picture as often as the screen can show one. On a screen with 240 Hz that is four times the work of
 * one with 60, for the processor as much as for the graphics card, and nobody aims four times better. So the game draws
 * every second, third or fourth refresh there. Always the same number of them, because an even beat matters more to the eye
 * than a few frames more.
 */
export class Pace {
  /** Frames per second to stay close to. 0 draws every refresh. */
  most = 60;
  /** Seconds between two refreshes of this screen. */
  refresh = 1 / 60;
  private gaps: number[] = [];
  private asked = 0;
  private drawn = -Infinity;

  /** How many refreshes one frame stays on the screen. A little above `most` is fine: 144 Hz becomes 72, not 48. */
  get every() { return this.most ? Math.max(1, Math.round(1 / this.refresh / (this.most * 1.1))) : 1; }
  /** Frames per second that come out of that. */
  get goal() { return 1 / this.refresh / this.every; }

  /** Call for every refresh, with its time in seconds. True if this one gets a frame. */
  ready(now: number) {
    const gap = now - this.asked;
    this.asked = now;
    if (gap > 0 && gap < 0.25) this.gaps.push(gap);
    // A frame that takes too long makes some gaps longer, but never shorter. So the short ones tell how fast the screen is.
    if (this.gaps.length >= 40) { this.refresh = this.gaps.sort((a, b) => a - b)[8]!; this.gaps = []; }
    if (now - this.drawn < (this.every - 0.5) * this.refresh) return false;
    this.drawn = now;
    return true;
  }
}

/** Notices when a computer cannot keep up, and only then. Loading a city or building a kaiju also takes a moment. */
export class Strain {
  private time = 0;
  private frames = 0;
  private bad = 0;

  /** Call for every frame that was drawn. True once it has been far too slow for a good while. */
  add(dt: number, goal: number) {
    if (dt > 1) { this.time = this.frames = this.bad = 0; return false; } // the tab was asleep
    this.time += dt; this.frames++;
    if (this.time < 2) return false;
    this.bad = this.frames / this.time < Math.min(goal, 60) * 0.65 ? this.bad + 1 : 0;
    this.time = this.frames = 0;
    return this.bad >= 4;
  }
}

/** What the driver calls itself when there is no graphics card behind it, and the processor has to paint every pixel. */
export const isSoftware = (driver: string) => /swiftshader|llvmpipe|softpipe|lavapipe|basic render|software/i.test(driver);
