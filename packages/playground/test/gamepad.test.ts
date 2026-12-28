import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CONTROLS, PAD, brandOf, keyName, padIndex, padName, tipsOf } from '../src/content/controls.ts';
import { CRAFTS } from '../src/roster.ts';
import { ahead, doing, tilt, woke, type Box } from '../src/ui/gamepad.ts';

const box = (left: number, top: number, width = 100, height = 20): Box => ({ left, top, right: left + width, bottom: top + height });

describe('a controller', () => {
  it('only presses keys that the game listens to, and reaches all that matter', () => {
    const game = readFileSync(new URL('../src/game/game.ts', import.meta.url), 'utf8') + readFileSync(new URL('../src/ui/hud.ts', import.meta.url), 'utf8'), keys = PAD.map(([, k]) => k).filter((k) => k !== '');
    for (const key of keys) expect(game, key).toContain(`'${key}'`);
    for (const key of ['KeyJ', 'KeyR', 'KeyE', 'KeyF', 'KeyV', 'ShiftLeft', 'Space', 'KeyC', 'KeyQ', 'Tab', 'Escape']) expect(keys, key).toContain(key);
    // The browser's standard layout: 9 is the menu button, 12 to 15 are the directions.
    expect([padIndex('A'), padIndex('RT'), padIndex('MENU'), padIndex('D-PAD UP'), padIndex('D-PAD RIGHT')]).toEqual([0, 7, 9, 12, 15]);
  });

  it('is on the controls page with buttons that exist, on the button that does it', () => {
    const names = new Set<string>([...PAD.map(([n]) => n), 'left stick', 'right stick', 'automatic']), codes: Record<string, string> = { Q: 'KeyQ', TAB: 'Tab', ESC: 'Escape', V: 'KeyV', E: 'KeyE', F: 'KeyF', SHIFT: 'ShiftLeft', SPACE: 'Space', C: 'KeyC', 'LEFT CLICK': 'KeyJ', 'RIGHT CLICK': 'KeyR' };
    for (const craft of CRAFTS) for (const b of CONTROLS[craft].flatMap((s) => s.binds)) for (const text of b.pad) {
      const name = text.replace(/ [a-z ]+$/, ''), code = codes[b.keys[0]!];
      expect(names.has(text) || names.has(name), `${craft} ${text}`).toBe(true);
      if (code) expect(PAD.find(([n]) => n === name)?.[1], `${craft} ${b.keys[0]} on ${name}`).toBe(code);
    }
  });

  it('goes by the names that are printed on it', () => {
    expect(brandOf('Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)')).toBe('xbox');
    expect(brandOf('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)')).toBe('sony');
    expect(brandOf('Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)')).toBe('sony');
    expect(brandOf('Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)')).toBe('nintendo');
    expect(brandOf('8BitDo something')).toBe('xbox');
    // A and B trade places, and must not be traded back.
    expect(padName('A / B', 'nintendo')).toBe('B / A');
    expect(padName('LB in the air', 'sony')).toBe('L1 in the air');
    expect(padName('D-PAD UP', 'sony')).toBe('D-PAD UP');
    expect([keyName('C + E', null), keyName('C + E', 'xbox'), keyName('C + E', 'sony')]).toEqual(['C + E', 'L3 + X', 'L3 + □']);
    for (const craft of CRAFTS) expect(tipsOf(craft, 'xbox').map(([, tip]) => tip)).toEqual(tipsOf(craft).map(([, tip]) => tip));
  });

  it('ignores a stick at rest and never pushes further than all the way', () => {
    expect(tilt(0.1, -0.08).far).toBe(0);
    expect(tilt(undefined, undefined).far).toBe(0);
    expect(tilt(0, 1)).toEqual({ x: 0, y: 1, far: 1 });
    const corner = tilt(1, 1);
    expect(Math.hypot(corner.x, corner.y)).toBeCloseTo(1);
    // It starts from nothing at the edge of the dead zone, without a jump.
    expect(tilt(0.16, 0).far).toBeLessThan(0.02);
  });

  it('takes over from the keyboard with something new, not with something stuck', () => {
    const state = (trigger: number, stick = 0) => doing({ buttons: PAD.map((_, i) => ({ pressed: false, touched: false, value: i === padIndex('RT') ? trigger : 0 })), axes: [0, 0, stick, 0] });
    expect(woke(state(0))).toBe(false);
    expect(woke(state(0.1, 0.2), state(0))).toBe(false);
    expect(woke(state(0.8), state(0))).toBe(true);
    expect(woke(state(0.8), state(0.8))).toBe(false);
    expect(woke(state(0.8, 1), state(0.8))).toBe(true);
    expect(woke(state(0, 1), state(0, 1))).toBe(false);
  });

  it('goes to the control that lies ahead', () => {
    const list = [box(0, 0), box(0, 30), box(0, 60), box(300, 200), box(110, 30, 20)];
    expect(ahead(list[0]!, list, 0, 1)).toBe(1);
    expect(ahead(list[2]!, list, 0, -1)).toBe(1);
    // The small button next to a row, and from there on to the other side of the screen.
    expect(ahead(list[1]!, list, 1, 0)).toBe(4);
    expect(ahead(list[4]!, list, 1, 0)).toBe(3);
    expect(ahead(list[0]!, list, 0, -1)).toBe(-1);
    expect(ahead(list[0]!, list, -1, 0)).toBe(-1);
    // The end of a list is the end, whatever there is further down in another column.
    expect(ahead(list[2]!, list, 0, 1)).toBe(-1);
  });
});
