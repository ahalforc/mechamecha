import * as THREE from 'three';

type Wave = OscillatorType;
/** A tone that slides from one pitch to another, and a burst of filtered noise. Every sound here is made of those two. */
interface Recipe { tone?: readonly [wave: Wave, from: number, to: number, time: number, gain: number]; noise?: readonly [type: BiquadFilterType, from: number, to: number, time: number, gain: number]; second?: readonly [wave: Wave, from: number, to: number, time: number, gain: number]; gap: number }

const RECIPES = {
  gun: { tone: ['square', 420, 90, 0.07, 0.1], noise: ['bandpass', 2600, 700, 0.07, 0.22], gap: 0.05 },
  flak: { noise: ['bandpass', 3200, 1200, 0.04, 0.09], gap: 0.05 },
  rattle: { tone: ['square', 300, 80, 0.045, 0.09], noise: ['bandpass', 1900, 900, 0.045, 0.2], gap: 0.06 },
  scatter: { noise: ['lowpass', 5200, 300, 0.22, 0.55], tone: ['sine', 230, 50, 0.16, 0.34], gap: 0.07 },
  snipe: { noise: ['highpass', 5200, 1800, 0.16, 0.24], tone: ['sawtooth', 2600, 160, 0.17, 0.12], gap: 0.05 },
  rail: { noise: ['bandpass', 6200, 240, 0.5, 0.5], tone: ['sawtooth', 3400, 60, 0.34, 0.2], second: ['sine', 130, 30, 0.6, 0.5], gap: 0.08 },
  lob: { tone: ['sine', 240, 58, 0.2, 0.42], noise: ['lowpass', 900, 200, 0.16, 0.3], gap: 0.07 },
  flame: { noise: ['bandpass', 420, 1100, 0.24, 0.24], gap: 0.09 },
  spark: { noise: ['highpass', 3800, 7200, 0.09, 0.26], tone: ['square', 140, 1200, 0.07, 0.07], gap: 0.05 },
  gather: { tone: ['sine', 210, 1500, 0.42, 0.08], second: ['triangle', 420, 2900, 0.42, 0.03], gap: 0.15 },
  reload: { tone: ['square', 210, 340, 0.05, 0.06], noise: ['bandpass', 2400, 1200, 0.09, 0.14], gap: 0.12 },
  rocket: { noise: ['bandpass', 240, 1900, 0.75, 0.46], tone: ['sine', 90, 44, 0.5, 0.36], gap: 0.12 },
  cannon: { tone: ['sine', 170, 38, 0.32, 0.5], noise: ['lowpass', 2400, 200, 0.3, 0.4], gap: 0.07 },
  bolt: { tone: ['sawtooth', 1500, 240, 0.13, 0.12], second: ['square', 760, 120, 0.12, 0.06], gap: 0.05 },
  beam: { tone: ['sawtooth', 1900, 420, 0.22, 0.1], second: ['sine', 320, 90, 0.26, 0.2], noise: ['highpass', 4000, 1500, 0.14, 0.06], gap: 0.06 },
  pulse: { tone: ['sine', 620, 110, 0.24, 0.25], second: ['triangle', 910, 180, 0.2, 0.12], gap: 0.06 },
  missile: { noise: ['bandpass', 700, 2600, 0.34, 0.2], gap: 0.05 },
  homing: { tone: ['triangle', 900, 2100, 0.18, 0.09], gap: 0.05 },
  swing: { noise: ['bandpass', 700, 3400, 0.13, 0.26], gap: 0.06 },
  heave: { noise: ['bandpass', 260, 2900, 0.36, 0.34], tone: ['sawtooth', 90, 340, 0.34, 0.08], gap: 0.1 },
  slash: { noise: ['highpass', 7200, 1600, 0.15, 0.32], tone: ['sawtooth', 3100, 420, 0.12, 0.08], second: ['triangle', 5200, 2600, 0.1, 0.04], gap: 0.04 },
  cleave: { noise: ['highpass', 5200, 500, 0.42, 0.42], tone: ['sawtooth', 1700, 70, 0.4, 0.17], second: ['sine', 160, 34, 0.4, 0.42], gap: 0.08 },
  bite: { noise: ['bandpass', 5200, 900, 0.11, 0.42], tone: ['square', 1500, 130, 0.09, 0.12], second: ['triangle', 4100, 3300, 0.22, 0.05], gap: 0.04 },
  thrust: { noise: ['bandpass', 1800, 6200, 0.12, 0.34], tone: ['sawtooth', 520, 1900, 0.09, 0.09], gap: 0.04 },
  punch: { tone: ['sine', 190, 46, 0.16, 0.5], noise: ['lowpass', 3200, 300, 0.1, 0.46], second: ['square', 320, 70, 0.06, 0.12], gap: 0.05 },
  crack: { noise: ['highpass', 9000, 3000, 0.07, 0.6], tone: ['square', 4200, 300, 0.045, 0.2], second: ['sine', 240, 60, 0.16, 0.26], gap: 0.06 },
  kick: { noise: ['bandpass', 500, 2600, 0.22, 0.34], tone: ['sine', 210, 50, 0.18, 0.4], gap: 0.1 },
  skid: { noise: ['bandpass', 1500, 700, 0.2, 0.12], gap: 0.09 },
  dash: { noise: ['bandpass', 380, 1900, 0.34, 0.34], tone: ['sine', 130, 60, 0.26, 0.2], gap: 0.1 },
  jump: { noise: ['bandpass', 600, 1500, 0.2, 0.18], gap: 0.1 },
  land: { tone: ['sine', 95, 34, 0.24, 0.4], noise: ['lowpass', 900, 120, 0.22, 0.28], gap: 0.1 },
  step: { tone: ['sine', 88, 38, 0.13, 0.22], noise: ['lowpass', 620, 160, 0.09, 0.14], gap: 0.09 },
  hit: { tone: ['square', 1250, 620, 0.035, 0.05], gap: 0.045 },
  crit: { tone: ['square', 1900, 1250, 0.06, 0.08], gap: 0.06 },
  hurt: { tone: ['sawtooth', 210, 55, 0.24, 0.26], noise: ['bandpass', 1400, 300, 0.2, 0.3], gap: 0.12 },
  charge: { tone: ['sawtooth', 70, 720, 0.85, 0.12], second: ['sine', 140, 1450, 0.85, 0.09], gap: 0.3 },
  lance: { tone: ['sawtooth', 210, 44, 1.6, 0.34], second: ['square', 96, 58, 1.5, 0.14], noise: ['bandpass', 1600, 260, 1.5, 0.4], gap: 0.4 },
  hiss: { noise: ['highpass', 2600, 5200, 0.22, 0.12], tone: ['sawtooth', 720, 1100, 0.12, 0.05], gap: 0.1 },
  spit: { tone: ['sine', 260, 90, 0.18, 0.2], noise: ['bandpass', 900, 300, 0.16, 0.14], gap: 0.1 },
  zap: { tone: ['square', 880, 240, 0.11, 0.06], gap: 0.06 },
  roar: { tone: ['sawtooth', 125, 46, 1.25, 0.34], second: ['sawtooth', 93, 39, 1.35, 0.26], noise: ['bandpass', 520, 190, 1.1, 0.3], gap: 0.5 },
  pickup: { tone: ['square', 660, 1320, 0.16, 0.08], second: ['square', 990, 1980, 0.24, 0.05], gap: 0.1 },
  ready: { tone: ['square', 880, 1180, 0.07, 0.045], gap: 0.1 },
  wave: { tone: ['square', 220, 440, 0.4, 0.08], second: ['square', 330, 660, 0.5, 0.06], gap: 0.3 },
  over: { tone: ['sawtooth', 440, 55, 1.5, 0.16], second: ['square', 330, 41, 1.7, 0.1], gap: 1 },
  graze: { tone: ['sine', 1200, 2600, 0.22, 0.12], second: ['triangle', 1800, 3900, 0.3, 0.06], gap: 0.2 },
  shatter: { noise: ['highpass', 6200, 700, 0.8, 0.5], tone: ['square', 1900, 70, 0.5, 0.18], second: ['sine', 110, 28, 1.1, 0.6], gap: 0.5 },
  drive: { tone: ['sawtooth', 110, 880, 0.55, 0.16], second: ['square', 220, 1760, 0.6, 0.07], noise: ['bandpass', 500, 3800, 0.5, 0.16], gap: 0.5 },
  guard: { tone: ['triangle', 180, 620, 0.22, 0.16], second: ['sine', 360, 1240, 0.26, 0.07], noise: ['bandpass', 900, 3200, 0.2, 0.1], gap: 0.15 },
  lower: { tone: ['triangle', 520, 190, 0.18, 0.08], gap: 0.15 },
  block: { tone: ['triangle', 940, 420, 0.12, 0.16], noise: ['bandpass', 3000, 1200, 0.1, 0.22], gap: 0.06 },
  parry: { tone: ['triangle', 1560, 3100, 0.26, 0.2], second: ['sine', 2340, 4700, 0.32, 0.08], noise: ['highpass', 5200, 8000, 0.12, 0.3], gap: 0.1 },
  launch: { noise: ['bandpass', 180, 1500, 1.9, 0.6], tone: ['sine', 60, 150, 1.6, 0.5], second: ['sawtooth', 48, 96, 1.7, 0.14], gap: 0.5 },
  spooled: { tone: ['triangle', 440, 880, 0.5, 0.16], second: ['sine', 660, 1760, 0.7, 0.12], gap: 0.5 },
  jump_in: { tone: ['sawtooth', 40, 1700, 1.35, 0.2], second: ['sine', 80, 3400, 1.35, 0.14], noise: ['bandpass', 200, 5200, 1.4, 0.4], gap: 1 },
  jump_out: { noise: ['lowpass', 7000, 90, 1.7, 0.7], tone: ['sine', 420, 30, 1.4, 0.6], second: ['triangle', 1900, 120, 0.7, 0.12], gap: 1 },
  alarm: { tone: ['square', 520, 500, 0.32, 0.09], second: ['square', 780, 750, 0.5, 0.06], gap: 1 },
  thunder: { noise: ['lowpass', 2600, 60, 1.9, 0.8], tone: ['sine', 74, 26, 1.5, 0.55], gap: 0.25 },
  click: { tone: ['square', 760, 940, 0.04, 0.05], gap: 0.03 },
} satisfies Record<string, Recipe>;
export type SoundName = keyof typeof RECIPES;

/** All sound is synthesised, so there is nothing to load. */
export class Sound {
  muted = false;
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private noise!: AudioBuffer;
  private last = new Map<string, number>();
  private voices = 0;
  private hum: { gain: GainNode; filter: BiquadFilterNode; tone: OscillatorNode } | null = null;
  private ear = new THREE.Vector3();
  private right = new THREE.Vector3(1, 0, 0);
  /** Distance at which things are half as loud. */
  private range = 40;

  /** Browsers only allow sound after a click or a key. */
  start() {
    if (this.ctx) { void this.ctx.resume(); return; }
    try { this.ctx = new AudioContext(); } catch { return; }
    const { ctx } = this, squeeze = ctx.createDynamicsCompressor();
    this.out = ctx.createGain();
    this.out.gain.value = this.muted ? 0 : 0.55;
    this.out.connect(squeeze).connect(ctx.destination);
    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain(), tone = ctx.createOscillator(), low = ctx.createGain();
    src.buffer = this.noise; src.loop = true; filter.type = 'lowpass'; filter.frequency.value = 180; gain.gain.value = 0; tone.type = 'sawtooth'; tone.frequency.value = 42; low.gain.value = 0.3;
    src.connect(filter); tone.connect(low).connect(filter); filter.connect(gain).connect(this.out);
    src.start(); tone.start();
    this.hum = { gain, filter, tone };
  }

  mute(on = !this.muted) { this.muted = on; if (this.ctx) this.out.gain.setTargetAtTime(on ? 0 : 0.55, this.ctx.currentTime, 0.02); }

  listen(camera: THREE.Camera, range: number) { this.ear.setFromMatrixPosition(camera.matrixWorld); this.right.setFromMatrixColumn(camera.matrixWorld, 0); this.range = range; }

  /** The engine of the player, 0 to be silent. */
  engine(level: number, heavy: boolean) {
    if (!this.hum || !this.ctx) return;
    const t = this.ctx.currentTime;
    this.hum.gain.gain.setTargetAtTime(level * 0.09, t, 0.08);
    this.hum.filter.frequency.setTargetAtTime(120 + level * (heavy ? 260 : 620), t, 0.1);
    this.hum.tone.frequency.setTargetAtTime((heavy ? 28 : 44) + level * 26, t, 0.1);
  }

  play(name: SoundName, at: THREE.Vector3 | null = null, size = 1) { this.make(name, RECIPES[name] as Recipe, at, size); }

  boom(at: THREE.Vector3, size: number) {
    const k = Math.min(1, size / 7), t = 0.28 + k * 0.9;
    this.make('boom', { tone: ['sine', 120 - k * 45, 26, t, 0.32 + k * 0.4], noise: ['lowpass', 2600 - k * 900, 90, t * 1.2, 0.34 + k * 0.4], gap: 0.05 }, at, 1);
  }

  private make(key: string, r: Recipe, at: THREE.Vector3 | null, size: number) {
    const { ctx } = this;
    if (!ctx || this.muted || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (now - (this.last.get(key) ?? -1) < r.gap || this.voices > 40) return;
    this.last.set(key, now);
    let volume = Math.min(1.5, 0.6 + size * 0.4), pan = 0;
    if (at) {
      const to = at.clone().sub(this.ear), d = to.length();
      volume *= 1 / (1 + (d / this.range) ** 1.6);
      pan = Math.max(-0.8, Math.min(0.8, (to.dot(this.right) / Math.max(8, d)) * 0.8));
    }
    if (volume < 0.02) return;
    const side = ctx.createStereoPanner(), pitch = (0.94 + Math.random() * 0.12) / Math.max(0.6, Math.min(1.6, size)) ** 0.35;
    side.pan.value = pan; side.connect(this.out);
    const envelope = (gain: number, time: number) => { const g = ctx.createGain(); g.gain.setValueAtTime(gain * volume, now); g.gain.exponentialRampToValueAtTime(0.0008, now + time); g.connect(side); return g; };
    const live = (n: AudioScheduledSourceNode, time: number) => { this.voices++; n.onended = () => { this.voices--; }; n.start(now); n.stop(now + time + 0.02); };
    for (const v of [r.tone, r.second]) if (v) {
      const [wave, from, to, time, gain] = v, o = ctx.createOscillator();
      o.type = wave; o.frequency.setValueAtTime(from * pitch, now); o.frequency.exponentialRampToValueAtTime(to * pitch, now + time);
      o.connect(envelope(gain, time)); live(o, time);
    }
    if (r.noise) {
      const [type, from, to, time, gain] = r.noise, n = ctx.createBufferSource(), f = ctx.createBiquadFilter();
      n.buffer = this.noise; n.loop = true; f.type = type; f.Q.value = 0.8; f.frequency.setValueAtTime(from * pitch, now); f.frequency.exponentialRampToValueAtTime(to * pitch, now + time);
      n.connect(f).connect(envelope(gain, time)); live(n, time);
    }
  }
}
