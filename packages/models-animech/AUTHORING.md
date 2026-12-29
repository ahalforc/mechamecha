# Adding parts to models-animech

Drop a file in `src/parts/<folder>/`, export a `definePart(...)`, save. The part registers itself, gets a catalogue
thumbnail, sliders, joints and stats, and joins the randomiser. No other file needs to change, unless you invent a new kind.

```ts
import { definePart, range } from '#engine';
import { SHELL, cap } from '../_shape.ts';

export const lampPod = definePart({
  id: 'pod.lamp',                  // kind.name, never change it once shared: blueprints store it
  kind: 'pod',                     // fits every socket that accepts 'pod'
  name: 'HIGH BEAMS',
  blurb: 'Dazzles whatever it does not melt.',
  tags: ['feline', 'hulk'],        // style family, plus free words to filter by
  stats: { mass: 2.5, firepower: 15 },
  params: { length: range('Length', 0.8, 2, 1.3) },
  build(b, p) {
    cap(b, 0.36, { at: [0.1, 0, 0], depth: 0.45, mat: 'joint' });   // details are functions that take the builder
    b.joint('podPitch', { at: [0.5, 0, 0], axis: 'x', min: -40, max: 30, aim: 'pitch', label: 'Pod pitch' }, () => {
      b.loft(SHELL, [[-0.8, 0.5, 0.6], [0, 0.75, 0.85], [p.length, 0.5, 0.55]], { axis: 'z', mat: 'primary' });
      b.muzzle({ at: [0, 0, p.length], shot: 'beam', rate: 0.6, size: 0.6 });
    });
  },
});
```

Check it with `npm run dev` and `http://localhost:5187/?solo=pod.lamp`, then `npm test`, which checks the types and
builds every part at every slider extreme. It rejects misspelled names, NaNs, broken sockets and missing joints. A part that
fails to build shows up in the browser as a striped crate, with the reason in a message.

Then run `npm run engine:sync` in the root, or the playground will not know about it. A new gun, launcher or set of teeth also
needs an entry in the playground: guns and launchers in `src/content/weapons.ts`, everything with a `slash` in `src/content/beasts.ts`.
Its tests say which one is missing.

## Space

- +Y up, **+Z forward**, +X is the unit's **left**. The origin of a body is level with its shoulders and hips, 6 units above
  the ground. An animal is 10 to 14 units tall and 17 to 27 long with its tail, about as heavy as the mechs next to it.
- Limbs are written once for the **+X side**. The assembler reflects them for the other side.
- Rotations are degrees. `rot: [x, y, z]` applies X, then Y, then Z.
- `at`/`rot`/`scale`/`mat`/`bias`/`circuit`/`panel`/`crease` work on every shape. `bevel` works on `box`, `prism` and `cyl`.
- A `range` slider moves in whole numbers when min, max and default are all whole and the ends are 2 to 24 apart,
  otherwise in hundredths. Pass a step to choose: `range('Tilt', 0, 90, 18, 1)`.

## Kinds, sockets and origins

A part's origin is the point where it is bolted on. Keep to these and everything fits everything.

| kind | mounted on | origin and direction |
| --- | --- | --- |
| `beast` | root | the middle of the body, level with shoulders and hips. The nose points to +Z |
| `head` | beast `head` | the end of the neck; build toward +Z, with the lower jaw inside `skull` |
| `foreleg` | beast `foreleg.L/R`, only on four legs | shoulder ball; hangs down -Y to the ground |
| `hindleg` | beast `hindleg.L/R` | hip ball; hangs down -Y to the ground |
| `arm` | beast `arm.L/R`, only on two legs | shoulder ball; hangs down -Y and never touches the ground |
| `wing` | beast `arm.L/R`, in place of an arm | shoulder; spread out +X, flat in the XZ plane |
| `tail` | beast `tail` | base of the tail; build toward **-Z** |
| `pack` | beast `pack` | contact face on the back; build up +Y, guns aim +Z |
| `pod` | beast `pod.L/R` | contact face on the flank; build out +X, guns aim +Z |

**All legs are equally long.** `REACH` in `_rig.ts` is the way from the ball of the hip to the ground, and `leg` stretches
whatever you draw until the sole is there. That is why a raptor can walk on the legs of an elephant. The `length` of a leg is a slider for
people who want it otherwise.

**Animals fight with what has grown on them.** Heads, claws, horns, tails and wings have a `slash` muzzle, and its `style`
decides how the whole body moves. If a build has several, the playground takes the most striking one: blade, tail, horn, tusk,
wing, beak, talon, fang, claw, in this order.

New kinds are free: put a socket on any part that `accepts` your kind, and name it in `kinds` in `src/main.ts`.

The style families are `feline` `canine` `saurian` `tyrant` `hulk` `swift` `winged`. The randomiser picks a body and prefers
parts that share its family, so give every part at least one. A new family exists once a body carries its tag and `styles` in
`src/main.ts` lists it.

`b.mirror((s) => b.socket(`pod.${s}`, ...))` makes a linked left/right pair. A socket on the centre line has a plain id.
`handed: true` lets the randomiser fill the left and right of the unit differently. `room: [7, 5, 9]` (width, height, length)
tells it to skip parts bigger than that. People can still mount them by hand. `trails: true` is for tails: what hangs there swings up
instead of going through the ground.

## Joints

`b.joint(channel, options, () => { ...everything inside moves... })`. Joints nest, like a puppet.

Gaits, poses and attacks speak in channel names, so use the standard ones and your limb can already walk, gallop, pounce and bite:

- beast: `chestYaw` `chest` in front, `rump` behind (only on four legs), `neckYaw` (with `aim: 'yaw'`) `neckPitch` (`aim: 'pitch'`)
- head: `headPitch` `headRoll` `jaw`
- foreleg: `forePitch` `foreRoll` `foreKnee` `foreAnkle`, and `foreToe` for a leg with three segments
- hindleg: `hipPitch` `hipRoll` `knee` `ankle`, and `toe`
- arm: `shoulderPitch` `shoulderRoll` `elbow`
- wing: `wingSweep` `flap` `wingFold` `wingTip`
- tail: `tailLift`, then `tail0` and up, one for each link

Front and hind legs have different names on purpose. With the same ones a gallop would move all four alike.

Signs: **negative pitch swings a limb forward**. A foreleg bends at `foreKnee` with negative angles, a hind leg at `knee` with
positive ones. Positive roll moves a limb away from the body. Positive `jaw` opens the mouth.

Files starting with `_` are shared helpers, not parts. Look there first:

- `_rig.ts`: `quad` and `biped` are whole bodies with all their joints and sockets, `leg` is a leg down to the ground. You draw only the looks
- `_shape.ts`: `horn` (anything curved and pointed), `cap` (the round caps on the joints), `strut` (a bone with a piston),
  `slab` (a side plate), `eye`, `toes`, `sideTeeth`, `chain` and `link` (tails), and the profiles `SHELL` and `ROUND`
- `beasts/_cat.ts` `beasts/_hulk.ts` `beasts/_saurian.ts`: bodies that several animals share
- `heads/_skull.ts`: `skull` (nod, tilt and jaw), `fangs`, `teeth`, and `bite`, which makes FIRE bite
- `heads/_cat.ts` `catHead`, `heads/_tyrant.ts` `throat` (the cannon in a mouth), `studs`
- `arms/_rig.ts` `arm`, `wings/_rig.ts` `wing`, `packs/_turret.ts` `turret`, `hindlegs/_feet.ts` `padFoot`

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
| `slash` | the whole animal strikes, which leaves a trail and throws a crescent. `len` is how far it reaches, `style` what it strikes with: `claw` `fang` `horn` `tusk` `beak` `tail` `talon` `wing` `blade` |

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

## Liveries, poses, gaits and factory builds

These live in `src/content/`, one entry each:

- `liveries.ts`: colours by slot. Slots you leave out use the defaults. It appears in PAINT and in the randomiser.
- `poses.ts`: joint angles by channel. `L.` or `R.` in front addresses one side. Angles are added to the way the animal stands,
  and `loop(t)` is added on top. `view` is the camera angle that suits the pose, `throttle` the engine setting, `suits` the
  kinds and tags a random unit needs to be given it (`[]` for any unit, leave it out for never). `grounded: true` stands on the
  ground, otherwise `height` is how far the lowest foot hovers above it.
- `gaits.ts`: how animals walk, trot, gallop and beat their wings. The editor and the playground both use it.
- `swings.ts`: how an animal strikes. A clip is a list of moments, each with angles that are added to whatever the body is
  doing, and how the whole animal is turned. `hit` says when it lands, once or several times. The playground builds its combos
  from the same `clips`, in its `src/content/beasts.ts`. Write them for the right side.
- `presets.ts`: a tree of socket ids and part ids. Emblems: serpent, star, delta, eclipse, cross, skull, wings, hex.

`npm test` checks every part, socket, slider, joint, slot and emblem named in them.

## Making it look right

1. **Shape first.** It has to be a lion from 100 m away. Start with the line of the back, the neck and the head.
2. **Three layers.** Dark `frame` inside, coloured armour over it, small bright accents on top. Leave gaps at the joints, so
   that the machine shows.
3. **Round caps on the joints** in a contrasting slot hold an animal together. `cap` draws them.
4. **Teeth and claws in `white`**, big enough to count. Small ones turn into noise.
5. **Give it something that moves or glows**, but keep glow small. One bright spot reads better than ten.
6. **Offer 3 to 6 parameters** that change the silhouette, not just the scale.
