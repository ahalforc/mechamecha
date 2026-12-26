# Adding parts to models-exo

Drop a file in `src/parts/<folder>/`, export a `definePart(...)`, save. The part registers itself, gets a catalogue
thumbnail, sliders, joints and stats, and joins the randomiser. No other file needs to change, unless you invent a new kind.

```ts
import { definePart, range, strip, toggle } from '#engine';

export const halberd = definePart({
  id: 'melee.halberd',             // kind.name, never change it once shared: blueprints store it
  kind: 'melee',                   // fits every socket that accepts 'melee'
  name: 'HALBERD',
  blurb: 'Long reach, slow recovery.',
  tags: ['moroi', 'blade'],         // style family, plus free words to filter by
  stats: { mass: 5, firepower: 38 },
  params: { length: range('Haft', 2, 6, 4, 0.05), lit: toggle('Energised', true) },
  build(b, p) {
    b.cyl(0.05, p.length, { axis: 'z', mat: 'dark' });
    b.blade([[0, -0.1, 0.4, 0.1], [1, 0, 0.05, 0.01]], { at: [0, 0, p.length / 2], rot: [90, 0, 0], mat: 'steel' });
    strip(b, [0.6, 0.03], { at: [0, 0.06, 0.4], rot: [0, 90, 0] });   // details are functions that take the builder
    if (p.lit) b.flare({ at: [0, 0, p.length / 2], r: 0.3 });
  },
});
```

Check it with `npm run dev` and `http://localhost:5186/?solo=melee.halberd`, then `npm test`, which checks the types and
builds every part at every slider extreme. It rejects misspelled names, NaNs, broken sockets and missing joints. A part that fails to build
shows up in the browser as a striped crate, with the reason in a message.

## Space

- +Y up, **+Z forward**, +X is the unit's **left**. An exo is about 8.5 units tall. That is its size in
  here only: the playground draws it at 0.15 of that, next to mechs of 9 to 13.
- Limbs are written once for the **+X side**. The assembler reflects them for the other side.
- Rotations are degrees. `rot: [x, y, z]` applies X, then Y, then Z.
- `at`/`rot`/`scale`/`mat`/`bias`/`circuit`/`panel`/`crease` work on every shape. `bevel` works on `box`, `prism` and `cyl`.
- A `range` slider moves in whole numbers when min, max and default are all whole and the ends are 2 to 24 apart,
  otherwise in hundredths. Pass a step to choose: `range('Tilt', 0, 90, 18, 1)`.

## Kinds, sockets and origins

A part's origin is the point where it is bolted on. Keep to these and everything fits everything.

| kind | mounted on | origin and direction | rough size |
| --- | --- | --- | --- |
| `suit` | root | centre of the chest; waist 1.3 below, neck 1.04 above | 2 wide, 1.1 deep |
| `helm` | suit `helm` | base of the neck, build up +Y | 0.8 wide, 1.1 tall |
| `horn` | helm `horn.L/R` | side of the skull, build up and out | 0.4 to 1.6 long |
| `plume` | helm `plume` | top of the skull; build up +Y and back | 1 to 2 tall |
| `core` | suit `core` | centre of the reactor, faces +Z | radius 0.25 |
| `arm` | suit `arm.L/R` | shoulder ball; hangs down -Y | 1.32 upper, 1.28 fore, then the hand |
| `pauldron` | arm `pauldron` | shoulder ball; build out +X and over the top | 0.8 to 1.6 wide |
| `melee` | arm `hand` | centre of the grip; business end toward **+Z**, up is +Y | 1 to 6 long |
| `belt` | suit `belt` | waist joint; build down -Y | hips at x ±0.47, y -0.56 |
| `tasset` | belt `tasset.L/R` | side of the hip; hang down and out +X | 0.8 to 1.5 long |
| `cloth` | belt `front`, `rear` | the belt; hangs down -Y, faces +Z on both sides | 1 to 4 long |
| `leg` | belt `leg.L/R` | hip ball; hangs down -Y | 1.95 thigh, 2 shin, foot |
| `pack` | suit `back` | contact face on the back; build toward **-Z** | 0.9 wide, 1.2 tall |
| `cape` | suit `back` | between the shoulder blades; hangs down -Y | up to 5 long |
| `wing` | pack `wing.L/R` | wing root; spread out +X, stay behind z = 0 | up to 4.5 out |
| `gun` | suit `mount1` to `mount3`, `.L/R` | the point it floats around; aims +Z | 0.6 wide, 1 to 3 long |

The editor works out by itself what a part does (gun, beam, homing, missile, pulse, melee, shield) from its muzzles and
shields, and uses that for card labels and filters.

**Energy.** A `core` has the stat `output`, a `gun` has the stat `power`, below zero. The playground hands the output out from
the top mounting points down, and a gun that asks for more than is left stays cold. Cores give 70 to 215, guns take 14 to 46.

**No guns anywhere else.** Only a `gun` may have a muzzle that shoots. A `melee` part has a `slash` one, made by `slash()`.

New kinds are free: put a socket on any part that `accepts` your kind, and name it in `kinds` in `src/main.ts`.

The style families are `archon` `warden` `moroi` `templar` `gryphon` `strix`. The randomiser picks a suit and prefers parts
that share its family, so give every part at least one. A new family exists once a suit carries its tag and `styles` in `src/main.ts`
lists it.

`b.mirror((s) => b.socket(`arm.${s}`, ...))` makes a linked left/right pair. A socket on the centre line has a plain id.
Sockets that belong together take a `group`, which gives the editor a "copy to all" button. `handed: true` lets the
randomiser fill the left and right of the unit differently: use it on a hand, or on a mirrored pair itself.
`room: [2.8, 5, 3.8]` (width, height, length) tells it to skip parts bigger than that. People can still mount them by hand.
`trails: true` is for tails: what hangs there swings up instead of going through the deck.

## Joints

`b.joint(channel, options, () => { ...everything inside moves... })`. Joints nest, like a puppet.

Poses speak in channel names, so use the standard ones and your limb can already walk, aim and kneel:

- belt: `waistYaw` `waistPitch`, both from `waist` in `belts/_waist.ts`. A suit must not add them, or the turn counts twice
- helm: `neckYaw` (with `aim: 'yaw'`) `neckPitch` (`aim: 'pitch'`)
- arm: `shoulderPitch` `shoulderRoll` `armTwist` `elbow` `wristTwist` `wrist` `grip` `weaponPitch`
- leg: `hipPitch` `hipRoll` `hipTwist` `knee` `ankle`

The playground moves these by itself, with the speed of the exo and the wind:

- wing: `wingYaw` sweeps it back, `wingFan` opens it from 0 (folded) to 100 (wide open)
- cloth: `cape` and `train` at the back, `cloth` `clothB` `veilL` `veilR` in front and at the sides, `rag1` and up for loose strips
- gun: `gunYaw` `gunPitch` `gunRoll`, all from `hover`. In the playground the whole gun flies, and these only give it its middle

Signs: **negative pitch swings a limb forward**, `elbow` bends 0 to -145, `knee` bends 0 to +145, positive roll moves a
limb away from the body.

Files starting with `_` are shared helpers, not parts. Look there first:

- `arms/_rig.ts` `armRig(b, { up, upper, fore })`: the whole arm joint chain, you draw only the looks
- `arms/_hand.ts` `hand(b)`: fingers, `grip` and the weapon socket
- `_armour.ts`: `lame` (one curved band of armour), `undersuit`, `fittings` (all sockets of a suit), `drape` (cloth on a chain
  of joints), `tuft` (hair and feathers), and `FRAME`, where the joints of every suit sit
- `helms/_neck.ts` `neck` `crown`, `belts/_waist.ts` `waist`, `belts/_belt.ts` `hips` `hang`: ready-made joints and sockets
- `guns/_hover.ts` `hover(b, { back }, fn)`: makes a gun float and aim, with the ring that takes in the power
- `wings/_plumage.ts` `plumage` (feathers that open like a fan), `wings/_film.ts` `film` (a thin sheet of light)
- `melee/_kit.ts`: `edge` (curved blades), `horn`, `grip`, `gunLoop`, `slash` (makes FIRE swing the weapon, in the style you name)
- `legs/_rig.ts`: the leg joint chain, for legs that only want to draw their looks
- `_shapes.ts`: `sweep`, `shell`, `lames`, `rope`, `spine`

Legs nest `hipPitch` (x, -120..60) > `hipRoll` (z, -20..80) > `hipTwist` (y, -45..60) > `knee` (x, -5..145) > `ankle`
(x, -70..70).

| option | effect |
| --- | --- |
| `axis` + `min`/`max`/`rest` | hinge in degrees |
| `slide` + `min`/`max`/`rest` | sliding joint in units |
| `deploy: value` | goes there in COMBAT mode: unfolding cannons, opening binders |
| `aim: 'yaw'` / `'pitch'` | follows the cursor in TRACK mode |
| `spin: deg/s` | always turning: gyros, radar |
| `fireSpin: deg/s` | turns while firing: gatling barrels |
| `recoil: amount` | kicks back on every shot (use a `slide: 'z'` joint and a negative value) |
| `sway: [amplitude, hz, phase]` | idle motion |
| `follow: [channel, ratio]` | geared to another joint of the same part |
| `hidden: true` | no slider in the RIG tab, no dot in PUPPET |

Channels must be unique inside a part. In a loop or a `mirror`, add the index or side: `` `flap${i}` ``.

## Shapes

`box` `loft` `prism` `cyl` `pipe` `lathe` `sphere` `torus` `tube` `blade` `mesh` (any BufferGeometry, for example from
glTF) on the builder, plus `group` `mirror` `radial` `row` for layout.

Mechanical detail is ready-made too, as functions that you import and pass the builder to, like
`vent(b, [0.4, 0.3], { at: [0, 1, 0.5] })`: `vent` `bolts` `piston` `hose` `bellows` `nozzle` `strip` `plate` `hatch`
`greeble` `windows` `antenna` `hub` `barrel` `lens`. Doc comments in `src/engine/model/builder.ts`, `solids.ts` and `details.ts` give every parameter.

`loft` is the workhorse. Skin a profile (`squircle(2.6, 14)` for organic limbs, `PROFILE.plate` for armour) through
stations `[t, width, depth, offsetX, offsetZ]`. With `axis: 'z'` a station is `[z, width, height, offsetX, offsetY]`.
`prism` with `axis: 'x'` extrudes a side silhouette `(z, y)`: the quickest way to a good armour plate.

## Colour

Never pick a colour, pick a slot: `primary` `secondary` `tertiary` `trim` `frame` `joint` `steel` `dark` `gold` `glass`
`hazard` `white`, and the emissive `glow` `energy` `heat` `light`. `circuit: 1` runs light traces over a surface,
`bias: 0.5` nudges it up the ramp, `panel: 0` removes panel lines (do that on anything small).

## Effects

`b.flame` `b.orb` `b.beam` `b.halo` `b.flare` `b.arc` `b.shield` `b.motes`, and `b.muzzle({ shot, rate, delay, size })`
on anything that should respond to FIRE:

| `shot` | looks like |
| --- | --- |
| `beam` | a sustained lance of light |
| `bolt` `shell` | a quick bright streak, a slow heavy one |
| `missile` `homing` | flies out with a smoke trail, or as a laser that curves round and forward |
| `pulse` | an expanding ring across the line of fire |
| `slash` | the arm swings the weapon, which leaves a trail and throws a crescent. `len` is how far the blade reaches along +Z, `style` how it is used: `sword` `katana` `great` `spear` `scythe` `whip` `fist` `twin` `staff` `reaper` |

FIRE also unfolds the unit, and a muzzle in a part with a `deploy` joint waits until it is open. Any effect except `flame`
takes `deployed: true` to show only in combat mode.

A new kind of effect is one `registerFx` call, for example at the top of the part file that uses it:

```ts
import * as THREE from 'three';
import { BILLBOARD_VERT, FX_QUAD, registerFx } from '#engine';

registerFx('ping', (h) => ({
  object: new THREE.Mesh(FX_QUAD, h.material(
    `void main() {
      depthTest(0.);                                  // hide behind armour
      float d = abs(length(vUv) - fract(uTime));      // vUv is -1..1
      float i = smoothstep(.12, 0., d);
      if (i < .07) discard;
      o = vec4(heat(i), 1.);                          // banded light in the part's colour
    }`,
    { uR: { value: Number(h.def.r) } }, BILLBOARD_VERT)),
}));
// and in build():  b.fx('ping', { r: 0.6, color: 'glow' }, { at: [0, 1, 0] });
```

`BILLBOARD_VERT` faces the camera with half-size `uR`. `AXIAL_VERT` stretches along +Z and also needs `uLen` and `uBack`.
A new backdrop is one entry in `src/content/backdrops.ts`, next to the one already there. Its GLSL function must be called
`bg_` plus its key. A GLSL mistake in any backdrop hides the whole unit. A message on the page then shows the line that is wrong.

## Liveries, poses and factory builds

These live in `src/content/`, one entry each:

- `liveries.ts`: `make(name, { primary, secondary, tertiary, white, trim, glow, energy, heat }, { pattern, circuit, wear })`.
  Slots you leave out use the defaults. It appears in PAINT and in the randomiser.
- `poses.ts`: joint angles by channel. `L.` or `R.` in front addresses one side. Angles replace the joint's rest value and
  `loop(t)` is added on top. `view` is the camera angle that suits the pose, `throttle` the engine setting, `suits` the kinds
  and tags a random unit needs to be given it (`[]` for any unit, leave it out for never). `grounded: true` stands on the
  deck, otherwise `height` is how far the lowest foot hovers above it. A weapon that hangs lower than that lifts the whole
  suit. `plant` is for lunges.
- `swings.ts`: how a blade is swung. A clip is a list of moments, each with the arm, the chest and, if you like, the legs and
  the whole body. `hit` says when the blade comes through, once or several times. `swings` lists for each style what FIRE goes
  through. The playground builds its combos from the same `clips`, in its `src/content/melee.ts`. Write them for the right hand.
- `stunts.ts`: the same without a blade: darts, rolls, flips and landings. Written for a move to the right.
- `presets.ts`: a tree of socket ids and part ids. Emblems: serpent, star, delta, eclipse, cross, skull, wings, hex.
- `crew.ts`: the people on the deck. Written like a part, passed to `startLab` as `scenery`. Whatever sits in a joint called
  `reach` is pushed out by the width of the feet, so nobody gets stepped on.

`npm test` checks every part, socket, slider, joint, slot and emblem named in them.

## Making it look right

The whole suit is about 250 pixels tall in here, and 150 in the playground, so silhouette beats detail.

1. **Shape first.** Tapered, asymmetric, overlapping plates. Avoid plain boxes and even spacing.
2. **Three layers.** Dark `frame` inside, coloured armour over it, small bright accents on top.
3. **Break up big faces** with a second plate in another slot, a vent, a strip, a stencil (`b.decal`).
4. **Give it something that moves or glows**, but keep glow small. One bright spot reads better than ten.
5. **Offer 3 to 6 parameters** that change the silhouette, not just the scale.
