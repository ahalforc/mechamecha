# Adding parts to models-kaiju

Drop a file in `src/parts/<folder>/`, export a `definePart(...)`, save. The part registers itself, gets a catalogue
thumbnail, sliders, joints and stats, and joins the randomiser. No other file needs to change, unless you invent a new kind.

```ts
import { definePart, range } from '#engine';
import { FLESH, flesh, horn } from '../_shape.ts';

export const lanceHorn = definePart({
  id: 'horn.lance',                // kind.name, never change it once shared: blueprints store it
  kind: 'horn',                    // fits every socket that accepts 'horn'
  name: 'LANCE',
  blurb: 'One opinion, held firmly.',
  tags: ['saurian', 'charge'],     // style family, plus what it lets the kaiju do in a fight
  stats: { mass: 1, fury: 10 },
  params: { length: range('Length', 0.5, 2, 1) },
  build(b, p) {
    flesh(b, () => {               // hide has no panel lines
      b.loft(FLESH, [[-0.4, 1.4, 1.4], [0.4, 1.0, 1.0]], { mat: 'secondary' });
      horn(b, [[0, 0.2, 0, 0.5], [0.2, 2 * p.length, 0.6, 0.3], [0, 4 * p.length, 1.8, 0.03]], { mat: 'white', steps: 3 });
    });
  },
});
```

Check it with `npm run dev` and `http://localhost:5184/?solo=horn.lance`, then `npm test`, which checks the types and
builds every part at every slider extreme. It rejects misspelled names, NaNs, broken sockets and missing joints. A part that fails to build
shows up in the browser as a striped crate, with the reason in a message.

## Space

- +Y up, **+Z forward**, +X is the unit's **left**. A kaiju stands about 26 units tall: a mech comes up to its hip.
- Limbs are written once for the **+X side**. The assembler reflects them for the other side.
- Rotations are degrees. `rot: [x, y, z]` applies X, then Y, then Z.
- `at`/`rot`/`scale`/`mat`/`bias`/`circuit`/`panel`/`crease` work on every shape. `bevel` works on `box`, `prism` and `cyl`.
- A `range` slider moves in whole numbers when min, max and default are all whole and the ends are 2 to 24 apart,
  otherwise in hundredths. Pass a step to choose: `range('Lean', 10, 50, 30, 1)`.

## Kinds, sockets and origins

A part's origin is the point where it grows from. Keep to these and everything fits everything.

| kind | mounted on | origin and direction | rough size |
| --- | --- | --- | --- |
| `body` | root | the hips; the waist bends about 1.3 above | 6 to 10 wide, 10 tall |
| `head` | body `head` | end of the neck, faces +Z | 3 wide, 3 tall, 4 long |
| `horn` | head `horn.L/R` | side of the skull; build up and out | 3 to 5 long |
| `arm` | body `arm.L/R` | shoulder ball; hangs down -Y | 3 to 5 upper, 5 to 8 below the elbow |
| `leg` | body `leg.L/R`, `rearleg.L/R` | hip ball; hangs down -Y | 8 to 13 tall |
| `tail` | body `tail` | rump; build toward -Z | 12 to 22 long |
| `dorsal` | body `dorsal1` to `dorsal3` | on the spine; +Y away from the back, +Z toward the head | 4 wide, 4.5 long |
| `wing` | body `wing.L/R` | shoulder blade; spread out +X, stay behind z = 0 | up to 15 out |
| `core` | body `core` | on the hide of the chest, faces +Z | radius 1.3 |

New kinds are free: put a socket on any part that `accepts` your kind, and name it in `kinds` in `src/main.ts`.

The style families are `saurian` `primal` `carapace` `abyssal` `umbral`. The randomiser picks a body and prefers parts that
share its family, so give every part at least one. A new family exists once a body carries its tag and `styles` in
`src/main.ts` lists it.

### What the tags do in a fight

In the playground a kaiju can only do what its parts allow. These tags decide it:

| tag | on | move |
| --- | --- | --- |
| `breath` | head | sweeps a beam from the first muzzle of the head |
| `barrage` | dorsal, arm, tail, wing | lobs shells or homing shots from every muzzle that carries it |
| `swipe` | arm | rakes whatever is in reach |
| `slam` | arm, tail | both fists down, with a ring of broken ground |
| `sweep` | tail | turns and clears everything behind it |
| `stomp` / `leap` | leg | a shockwave / a jump onto the target |
| `charge` | head, horn | runs straight through buildings |
| `gale` | wing | beats its wings and pushes everybody back |
| `brood` | dorsal, core | drops skitters |
| `nova` | core, dorsal | lights up and blows out everything around it, up to the height of its head |
| `rain` | core, horn | calls fire down from the sky on every player at once |
| `rupture` | core, dorsal, horn | splits the ground open in three lines, five when it is angry |

Every core carries one of the last three, so there is no kaiju without an attack that covers a wide area.

The core and the head are its weak spots.

`b.mirror((s) => b.socket(`horn.${s}`, ...))` makes a linked left/right pair. A socket on the centre line has a plain id.
Sockets that belong together take a `group`, which gives the editor a "copy to all" button.
`trails: true` is for tails: what hangs there swings up instead of going through the ground.

## Joints

`b.joint(channel, options, () => { ...everything inside moves... })`. Joints nest, like a puppet.

Poses and the playground speak in channel names, so use the standard ones and your limb can already walk and strike:

- body: `bodyYaw` `bodyPitch` from `waist`, `neckYaw` (with `aim: 'yaw'`) `neckPitch` (`aim: 'pitch'`) from `neck`
- head: `headPitch` from `skull`, `jaw` from `jaw`
- arm: `shoulderPitch` `shoulderRoll` `elbow` from `armRig`
- leg: `hipPitch` `hipRoll` `knee` `ankle` from `legRig`
- tail: `tailLift` `tail0` `tail1`... from `chain`
- wing: `wingYaw` (the beat) `wingRoll` (the lift) from `wingRig`

Signs: **negative pitch swings a limb or a neck up and forward**, `elbow` bends negative, `knee` bends positive, positive
roll moves a limb away from the body. Legs differ so much in shape that poses never set them: they stand at their `rest`
angles, and walking is added on top.

Files starting with `_` are shared helpers, not parts. Look there first:

- `_shape.ts`: `FLESH` and `PLATE` cross-sections, `horn` (anything that tapers), `talons`, `teeth`, `sideTeeth`, `eye`,
  `scute` (a ridged back plate), `fissure` (lit cracks), `chain` (tails), `skin`, `along`
- `bodies/_frame.ts`: `waist`, `neck`, `spine` (the three dorsal mounts), `pair`
- `heads/_skull.ts`: `skull`, `jaw`, `maw` (where the breath comes out)
- `arms/_rig.ts`: `armRig`, `rake` (makes FIRE swing the arm). `legs/_rig.ts`: `legRig`. `wings/_rig.ts`: `wingRig`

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
| `slash` | the arm swings the weapon, which leaves a trail and throws a crescent. `len` is how far the blade reaches along +Z |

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
  deck, otherwise `height` is how far the lowest foot hovers above it. Anything that hangs lower than that lifts the whole
  kaiju. `plant` is for lunges and only moves two-legged ones: with more legs, the legs stand still and the body leans.
- `swings` in the same file: what FIRE does with a blade, as evenly spaced joint angles. `hit` is when the blade comes through.
- `presets.ts`: a tree of socket ids and part ids. Emblems: serpent, star, delta, eclipse, cross, skull, wings, hex.
- `names.ts`: names for kaiju that nobody has met yet.
- `city.ts`: the waterfront. Written like a part, passed to `startLab` as `scenery`. Whatever sits in a joint called
  `reach` is pushed out by the width of the feet, so nothing gets stepped on. Yet.

`npm test` checks every part, socket, slider, joint, slot and emblem named in them.

## Making it look right

The whole kaiju is about 250 pixels tall, so silhouette beats detail.

1. **Shape first.** Tapered, bent, overlapping. Avoid plain boxes, straight limbs and even spacing.
2. **Three layers.** Dark `secondary` hide, `primary` plates over it, `white` bone and small lit accents on top.
3. **Break up big faces** with a second plate in another slot, a row of horns, a `fissure`.
4. **Give it something that moves or glows**, but keep glow small. One bright spot reads better than ten.
5. **Offer 3 to 6 parameters** that change the silhouette, not just the scale.
