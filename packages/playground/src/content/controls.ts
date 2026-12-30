import type { Craft } from '../roster.ts';

/** One thing a player can do: the key, the button on a controller and on a touch screen, and what happens. */
export interface Bind {
  keys: readonly string[];
  /** By the names on an Xbox controller. `padName` turns them into those of another make. */
  pad: readonly string[];
  touch: string;
  does: string;
  /** Two or three words for the line at the bottom of the screen when a sortie starts. Left out, it is not shown there. */
  tip?: string;
}
export interface Section { name: string; binds: readonly Bind[] }

const bind = (keys: string, pad: string, touch: string, does: string, tip?: string): Bind => ({ keys: keys.split(' + '), pad: pad.split(' / '), touch, does, ...(tip ? { tip } : {}) });

/**
 * The buttons of a controller in the order of the browser's standard layout, and the key that each one stands for in a
 * fight. Whatever has to be held while aiming is under a finger that is not on the right stick: up on RB, down on L3.
 */
export const PAD = [
  ['A', 'Space'], ['B', 'KeyC'], ['X', 'KeyE'], ['Y', 'KeyF'], ['LB', 'ShiftLeft'], ['RB', 'Space'], ['LT', 'KeyV'], ['RT', 'KeyJ'],
  ['VIEW', 'Tab'], ['MENU', 'Escape'], ['L3', 'KeyC'], ['R3', 'KeyR'], ['D-PAD UP', 'KeyQ'], ['D-PAD DOWN', 'KeyG'], ['D-PAD LEFT', ''], ['D-PAD RIGHT', ''],
] as const;
export type PadButton = (typeof PAD)[number][0];
export const padIndex = (name: PadButton) => PAD.findIndex(([n]) => n === name);

/** Who made a controller decides what is printed on it. The places of the buttons are the same. */
export type Brand = 'xbox' | 'sony' | 'nintendo';
const PRINT: Record<Brand, Record<string, string>> = {
  xbox: {},
  sony: { A: '×', B: '○', X: '□', Y: '△', LB: 'L1', RB: 'R1', LT: 'L2', RT: 'R2', VIEW: 'CREATE', MENU: 'OPTIONS' },
  nintendo: { A: 'B', B: 'A', X: 'Y', Y: 'X', LB: 'L', RB: 'R', LT: 'ZL', RT: 'ZR', VIEW: 'MINUS', MENU: 'PLUS' },
};
export const padName = (text: string, brand: Brand) => text.replace(/\b(?:A|B|X|Y|LB|RB|LT|RT|VIEW|MENU)\b/g, (name) => PRINT[brand][name] ?? name);
/** From what the browser calls it: a name, or the numbers of maker and product. */
export function brandOf(id: string): Brand {
  if (/xbox|xinput|045e/i.test(id)) return 'xbox';
  if (/057e|nintendo|joy-con|pro controller/i.test(id)) return 'nintendo';
  return /054c|playstation|dualshock|dualsense|wireless controller/i.test(id) ? 'sony' : 'xbox';
}

const LOOK = bind('MOUSE', 'right stick', 'drag the right half', 'Aim. The arrow keys work too', 'aim');
const GENERAL: Section = {
  name: 'GENERAL', binds: [
    bind('Q', 'D-PAD UP', 'DRIVE', 'Overdrive, once SYNC is at 100%. More damage and speed for a few seconds', 'overdrive'),
    bind('B', 'MENU', 'MENU', 'Back to the hangar'), bind('TAB', 'VIEW', 'MENU', 'Scores'), bind('M', 'MENU', 'MENU', 'Sound on or off'), bind('ESC', 'MENU', 'MENU', 'Menu. The battle keeps running', 'menu'),
  ],
};
/** The same for every machine: nothing that flies up long enough stays down here. */
const TRAVEL: Section = {
  name: 'TRAVEL', binds: [
    bind('SPACE at the ceiling', 'A / RB at the ceiling', 'UP', 'Keep holding it where the thrusters give out, and you break through into open sky. There you fly to where you look'),
    bind('G', 'D-PAD DOWN', 'JUMP', 'Far from the kaiju: fly back to the front in one arc'),
    bind('G in space', 'D-PAD DOWN in space', 'JUMP', 'FTL jump, once the drive has loaded. Climb for a few seconds to load it, then pick a planet from the star map'),
    bind('C', 'B / L3', 'DOWN', 'Back down to the ground'),
  ],
};
const SHIELD: Section = {
  name: 'DEFENSE', binds: [
    bind('V', 'LT', 'SHIELD', 'Hold to raise the shield. It drains while it is up and recharges while it is down', 'shield'),
    bind('V at the last moment', 'LT at the last moment', 'SHIELD', 'Parry. A hit within a quarter second of raising the shield does no damage and hurts the attacker'),
  ],
};
const MELEE = [
  bind('E', 'X', 'BLADE', 'Light attack. Press again or hold to continue the combo', 'light attack'),
  bind('F', 'Y', 'HEAVY', 'Heavy attack. It changes with the number of light attacks before it. Middle click works too', 'heavy attack'),
];

export const CONTROLS: Record<Craft, readonly Section[]> = {
  mecha: [
    { name: 'MOVEMENT', binds: [
      bind('W A S D', 'left stick', 'left stick', 'Move', 'move'), LOOK, bind('SHIFT', 'LB', 'DASH', 'Tap to dash, hold to boost. Hits pass through you at the start of a dash', 'dash'),
      bind('SPACE', 'A / RB', 'UP', 'Tap to jump, hold to fly. Press it against a wall to kick off', 'jump, fly'), bind('C', 'B / L3', 'DOWN', 'Drop faster'),
    ] },
    { name: 'WEAPONS', binds: [bind('LEFT CLICK', 'RT', 'FIRE', 'Main guns. J works too', 'guns'), bind('RIGHT CLICK', 'R3', 'SALVO', 'Missiles, or a special cut if the build has no launchers. R works too', 'missiles'), ...MELEE] },
    SHIELD, TRAVEL, GENERAL,
  ],
  dreadmech: [
    { name: 'MOVEMENT', binds: [
      bind('W A S D', 'left stick', 'left stick', 'March. Slow to start, slow to stop. It walks through houses and crushes small enemies under its feet', 'march'),
      bind('MOUSE', 'right stick', 'drag the right half', 'Aim. The body follows in its own time, and blows only go where it faces. The arrow keys work too', 'aim, turn'),
      bind('SHIFT', 'LB', 'DASH', 'Tap to charge straight ahead, hold to march on boosters. A charge breaks through what it meets, but it dodges nothing', 'charge'),
      bind('SPACE', 'A / RB', 'UP', 'Tap for a heavy hop, hold for the lift engines', 'lift'), bind('C', 'B / L3', 'DOWN', 'Drop faster. Whoever is below will notice'),
    ] },
    { name: 'WEAPONS', binds: [
      bind('LEFT CLICK', 'RT', 'FIRE', 'Main guns. Few shots, a long wait, a big explosion. J works too', 'guns'), bind('RIGHT CLICK', 'R3', 'SALVO', 'Missiles, or a special attack if the build has no launchers. R works too', 'missiles'), ...MELEE,
      bind('E with C held', 'X with down held', 'BLADE', 'Stomp. Hits everything in front of its feet'),
    ] },
    SHIELD, TRAVEL, GENERAL,
  ],
  animech: [
    { name: 'MOVEMENT', binds: [
      bind('W A S D', 'left stick', 'left stick', 'Run. It goes nose first, and the camera is free to look elsewhere', 'run'), LOOK,
      bind('SHIFT', 'LB', 'DASH', 'Tap to pounce, hold to gallop. A gallop costs no energy and runs small enemies over', 'pounce, gallop'),
      bind('SPACE', 'A / RB', 'UP', 'Leap. Out of a gallop it goes far. Hold it to stay up on boosters, press it against a wall to kick off', 'leap'),
      bind('SPACE with wings', 'A / RB with wings', 'UP', 'Hold to climb, let go to glide. Gliding is free'), bind('SHIFT with wings', 'LB with wings', 'DASH', 'Hold in the air to fly to where you look'),
      bind('C', 'B / L3', 'DOWN', 'Drop faster'),
    ] },
    { name: 'WEAPONS', binds: [bind('LEFT CLICK', 'RT', 'FIRE', 'Main guns. The body turns to the target as far as its way allows. J works too', 'guns'), bind('RIGHT CLICK', 'R3', 'SALVO', 'Missiles, or a special attack if the build has no launchers. R works too', 'missiles'), ...MELEE] },
    SHIELD, TRAVEL, GENERAL,
  ],
  exo: [
    { name: 'MOVEMENT', binds: [
      bind('W A S D', 'left stick', 'left stick', 'Move', 'move'), LOOK, bind('SHIFT', 'LB', 'DASH', 'Tap to dash, hold to sprint. A sprint carries you along walls and up them', 'dash'),
      bind('SHIFT in the air', 'LB in the air', 'DASH', 'Dash to where you look. Hold to fly there'), bind('SPACE', 'A / RB', 'UP', 'Jump. Press again in the air for a hop, hold to rise', 'jump, hop'),
      bind('C', 'B / L3', 'DOWN', 'Slide on the ground, drop in the air. A jump out of a slide goes furthest', 'slide'),
    ] },
    { name: 'WEAPONS', binds: [bind('LEFT CLICK', 'RT', 'FIRE', 'Floating guns. J works too', 'guns'), bind('RIGHT CLICK', 'R3', 'SALVO', 'Missiles, or a special cut if the build has no launchers. R works too', 'missiles'), ...MELEE] },
    SHIELD, TRAVEL, GENERAL,
  ],
  dreadnought: [
    { name: 'MOVEMENT', binds: [bind('W S', 'left stick', 'left stick', 'Throttle. It stays where you leave it', 'throttle'), bind('A D', 'left stick', 'left stick', 'Turn', 'turn'), LOOK, bind('SPACE', 'A / RB', 'UP', 'Climb', 'climb'), bind('C', 'B / L3', 'DOWN', 'Dive', 'dive'), bind('SHIFT', 'LB', 'DASH', 'Afterburner', 'afterburner')] },
    { name: 'WEAPONS', binds: [bind('LEFT CLICK', 'RT', 'FIRE', 'All batteries that can turn to the target. J works too', 'batteries'), bind('RIGHT CLICK', 'R3', 'SALVO', 'Missiles, or fighters. R works too', 'missiles'), bind('E', 'X', 'PROW', 'The gun in the bow. Without one, a broadside. F works too', 'prow gun'), bind('no key', 'automatic', 'automatic', 'Flak fires at whatever comes close')] },
    SHIELD, TRAVEL, GENERAL,
  ],
  swarm: [
    { name: 'MOVEMENT', binds: [bind('W S', 'left stick', 'left stick', 'Throttle. It stays where you leave it', 'throttle'), bind('A D', 'left stick', 'left stick', 'Turn', 'turn'), LOOK, bind('SPACE', 'A / RB', 'UP', 'Climb', 'climb'), bind('C', 'B / L3', 'DOWN', 'Dive', 'dive'), bind('SHIFT', 'LB', 'DASH', 'Afterburner', 'afterburner')] },
    { name: 'WEAPONS', binds: [bind('LEFT CLICK', 'RT', 'FIRE', 'Hold to send the drones at the target, let go to call them back. At home they protect the core. J works too', 'send drones'), bind('RIGHT CLICK', 'R3', 'SALVO', 'Some drones dive in and explode. They are rebuilt over time. R works too', 'dive bombers'), bind('E', 'X', 'FORM', 'Formation attack. Which one depends on the emitter. F works too', 'formation')] },
    SHIELD, TRAVEL, GENERAL,
  ],
};

/** The few that matter in the first minute. With a controller in hand they name its buttons. */
export const tipsOf = (craft: Craft, brand: Brand | null = null): readonly (readonly [string, string])[] => CONTROLS[craft].flatMap((s) => s.binds).flatMap((b) => (b.tip ? [[brand ? padName(b.pad[0]!, brand) : b.keys.join(' + '), b.tip] as const] : []));

/** Keys to press for every move of a moveset, in the order in which they are easiest to learn. */
export interface Combo { keys: readonly string[]; when: string }
export const COMBO = {
  light: (n: number): Combo => ({ keys: Array.from({ length: n }, () => 'E'), when: '' }),
  heavy: (n: number): Combo => ({ keys: [...Array.from({ length: n }, () => 'E'), 'F'], when: '' }),
  air: (n: number): Combo => ({ keys: Array.from({ length: n }, () => 'E'), when: 'in the air' }),
  airHeavy: { keys: ['F'], when: 'in the air' } as Combo,
  dash: { keys: ['SHIFT', 'E'], when: 'right after a dash' } as Combo,
  rise: { keys: ['C + E'], when: 'on the ground' } as Combo,
  dive: { keys: ['C + E'], when: 'high in the air' } as Combo,
};

/** The keys of a fight on a controller. Down is L3 here, because in a combo B and X are too far apart for one thumb. */
const ON_PAD: Record<string, string> = { SPACE: 'A', G: 'D-PAD DOWN', E: 'X', F: 'Y', SHIFT: 'LB', C: 'L3', V: 'LT', 'L CLICK': 'RT', 'R CLICK': 'R3', 'RIGHT CLICK': 'R3' };
/** A key, or several with a plus in between, by its name on what the player holds. */
export const keyName = (keys: string, brand: Brand | null) => (brand ? padName(keys.split(' + ').map((k) => ON_PAD[k] ?? k).join(' + '), brand) : keys);
