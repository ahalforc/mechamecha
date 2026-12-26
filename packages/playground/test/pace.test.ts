import { describe, expect, it } from 'vitest';
import { Pace, Strain, isSoftware } from '../src/game/pace.ts';

/** Frames per second that a screen gets to see. `cost` is how long a frame takes to draw. */
function watch(hz: number, most: number, cost = 0) {
  const pace = new Pace(), steps: number[] = [];
  pace.most = most;
  let last = 0, tick = 0;
  for (let t = 1; t < 6; ) {
    const drew = pace.ready(t);
    if (drew) { if (t > 3) steps.push(t - last); last = t; }
    // The next refresh that is not over yet.
    tick = Math.max(tick + 1, Math.ceil((t + (drew ? cost : 0) - 1) * hz - 1e-6));
    t = 1 + tick / hz;
  }
  return { fps: steps.length / steps.reduce((a, b) => a + b, 0), uneven: Math.max(...steps) - Math.min(...steps) };
}

describe('pace', () => {
  it('draws every refresh of an ordinary screen', () => { for (const hz of [50, 60, 75]) expect(watch(hz, 60).fps).toBeCloseTo(hz, 0); });

  it('stays close to 60 on a fast one, and keeps an even beat', () => {
    for (const hz of [120, 144, 165, 240, 280, 360]) {
      const { fps, uneven } = watch(hz, 60);
      expect(fps, `${hz} Hz`).toBeGreaterThan(48); expect(fps, `${hz} Hz`).toBeLessThan(78);
      expect(uneven, `${hz} Hz`).toBeLessThan(1e-6);
    }
  });

  it('can be told to hurry or to take it easy', () => {
    expect(watch(144, 0).fps).toBeCloseTo(144, 0);
    expect(watch(60, 30).fps).toBeCloseTo(30, 0);
    expect(watch(144, 30).fps).toBeCloseTo(36, 0);
  });

  it('does not mistake a slow computer for a slow screen', () => {
    // 10 ms a frame fits between two frames at 72, but not between two refreshes at 144.
    expect(watch(144, 60, 0.01).fps).toBeCloseTo(72, 0);
    expect(watch(60, 60, 0.025).fps).toBeCloseTo(30, 0);
  });
});

describe('strain', () => {
  const run = (s: Strain, fps: number, seconds: number, goal = 60) => { let hit = false; for (let i = 0; i < fps * seconds; i++) hit = s.add(1 / fps, goal) || hit; return hit; };
  it('shows when it is slow for long', () => { expect(run(new Strain(), 25, 10)).toBe(true); });
  it('forgives a hiccup, a pause and a fast screen that is not kept up with', () => {
    const s = new Strain();
    expect(run(s, 60, 5) || run(s, 15, 4) || run(s, 60, 5) || run(s, 15, 4) || s.add(30, 60) || run(s, 60, 5)).toBe(false);
    expect(run(new Strain(), 60, 20, 144)).toBe(false);
    expect(run(new Strain(), 30, 20, 30)).toBe(false);
  });
});

it('knows drivers that have no graphics card', () => {
  for (const s of ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)', 'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)', 'llvmpipe (LLVM 15.0.7, 256 bits)']) expect(isSoftware(s)).toBe(true);
  for (const s of ['ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x00002504) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (Intel, Intel(R) UHD Graphics 630 Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Max, Unspecified Version)']) expect(isSoftware(s)).toBe(false);
});
