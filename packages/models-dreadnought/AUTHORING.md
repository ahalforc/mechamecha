# Adding parts to models-dreadnought

Drop a file in `src/parts/<folder>/`, export a `definePart(...)`, save. The part registers itself, gets a catalogue
thumbnail, sliders, joints and stats, and joins the randomiser. No other file needs to change, unless you invent a new kind.

```ts
import { barrel, definePart, range } from '#engine';

export const howitzer = definePart({
  id: 'battery.howitzer',          // kind.name, never change it once shared: blueprints store it
  kind: 'battery',                 // fits every socket that accepts 'battery'
  name: 'SIEGE HOWITZER',
  blurb: 'One barrel, one city block.',
  tags: ['naval', 'shell'],        // style family, plus free words to filter by
  stats: { mass: 22, firepower: 55, power: -6 },
  params: { length: range('Barrel', 1, 3, 1.8) },
  build(b, p) {
    b.joint('traverse', { axis: 'y', min: -180, max: 180, aim: 'yaw' }, () => {
      b.box([1.2, 0.8, 1.5], { at: [0, 0.5, 0], mat: 'primary', bevel: 0.1 });
      barrel(b, 0.2, p.length, { at: [0, 0.6, 0.6] });
      b.muzzle({ at: [0, 0.6, 0.6 + p.length], shot: 'shell', rate: 0.5, size: 2.4, color: 'heat' });
    });
  },
});
```

Check it with `npm run dev` and `http://localhost:5182/?solo=battery.howitzer`, then `npm test`, which checks the types and
builds every part at every slider extreme. It rejects misspelled names, NaNs, broken sockets and missing joints. A part that fails to build
shows up in the browser as a striped crate, with the reason in a message.

## Space

- +Y up, **+Z toward the bow**, +X is port. One unit is roughly ten metres; a ship is 20 to 30 units long.
- Side-mounted parts are written once for the **+X side**. The assembler reflects them for the other side.
- Rotations are degrees. `rot: [x, y, z]` applies X, then Y, then Z.
- `at`/`rot`/`scale`/`mat`/`bias`/`circuit`/`panel`/`crease` work on every shape. `bevel` works on `box`, `prism` and `cyl`.
- A `range` slider moves in whole numbers when min, max and default are all whole and the ends are 2 to 24 apart,
  otherwise in hundredths. Pass a step to choose: `range('Tilt', 0, 90, 18, 1)`.

## Kinds, sockets and origins

A part's origin is the point where it is bolted on. Keep to these and everything fits everything.

| kind | origin and direction | rough size |
| --- | --- | --- |
| `hull` | root; centred near z = 0, bow toward +Z, stern toward -Z | 20 to 30 long, 5 to 17 wide |
| `prow` | where it leaves the bow; build toward +Z | 2 to 8 long, 2 wide |
| `bridge` | on the deck; build up +Y, windows face +Z | 2 wide, 2 to 5 tall |
| `engine` | stern face; build and blow toward **-Z** | 4 wide, 2.5 tall, 2 to 4 long |
| `reactor` | on the deck; build up +Y | 1.5 to 2.5 wide |
| `battery` | turret ring on a deck; build up +Y, guns toward +Z | ring radius 0.8, barrels 2 to 3 |
| `flak` | same as battery, tiny | 0.3 radius |
| `silo` | flush with a deck; build up +Y, no more than 0.4 | 1 by 2 |
| `sponson` | hull side; build out +X, keep it level | reach 1 to 4, length 3 to 9 |
| `wing` | hull side; span out +X, chord along Z | 2 to 6 span |
| `keel` | under the hull; build down -Y | 1 to 4 deep |
| `mast` | on the deck; build up +Y | 1 to 5 tall |
| `arm` | hull side or belly; reach out +X and forward | 3 to 7 long, folded at rest |
| `tool` | arm `tool` socket; build toward **-Y**, the way the arm points | 0.5 to 1.5 |
| `escort` | centre of the ship; craft orbit or hold station around it | radius 7 to 12 |

New kinds are free: put a socket on any part that `accepts` your kind, and name it in `kinds` in `src/main.ts`.

The editor works out by itself what a part does (gun, beam, homing, missile, pulse, melee, shield) from its muzzles and
shields, and uses that for card labels and filters.

The style families are `leviathan` `naval` `cathedral` `industrial` `alien`. The randomiser picks a hull and prefers parts
that share its family, so give every part at least one. A new family exists once a hull carries its tag and `styles` in
`src/main.ts` lists it.

`b.mirror((s) => b.socket(`fore.${s}`, ...))` makes a linked port/starboard pair. A socket on the centre line has a plain
id. Sockets that belong together take a `group` (`batteries`, `flak`, `silos`), which gives the editor a "copy to all"
button. `room: [5, 6, 9]` (width, height, length, before `scale`) tells the randomiser to skip parts bigger than that. To
hang something under the hull use `rot: [0, 0, 180]`, which points its up at the sea.

**Every hull must offer** `bridge`, `engine`, `prow`, `reactor`, `mast`, `keel`, `escort`, `sponson.L/R`, `wing.L/R`,
`arm.L/R`, `silo.L/R`, at least four `battery` sockets and four `flak` sockets, and should reuse the ids in
`hulls/leviathan.ts` (`fore.L`, `aft.L`, `ventral`, `flak1.L` ...). Swapping hulls then keeps the guns.

## Joints

`b.joint(channel, options, () => { ...everything inside moves... })`. Joints nest.

Standard channels: turrets use `traverse` (`aim: 'yaw'`) and `elevation` (`aim: 'pitch'`); arms use `armYaw`
`armShoulder` `armElbow` `armWrist` `clamp`; wings use `fold`. Poses address joints by channel name.
**Negative elevation raises the guns.**

Files starting with `_` are shared helpers, not parts. Look there first: `batteries/_mount.ts` (`turntable`, `trunnion`),
`hulls/_kit.ts` (`pair`, `inline` for guns in a row, `truss`, `barbette`, and `Skin`, which lays belts and windows on a
curved hull), `prows/_mount.ts` (`root`, `onNeck`), `arms/_arm.ts` (`sideMount`, `hinge`), `escorts/_orbit.ts` (`orbit`),
`reactors/_fx.ts` (`charge`, `accretion`, `lensring`, `cone`).

| option | effect |
| --- | --- |
| `axis` + `min`/`max`/`rest` | hinge in degrees |
| `slide` + `min`/`max`/`rest` | sliding joint in units |
| `deploy: value` | goes there in COMBAT mode: hatches, unfolding guns |
| `aim: 'yaw'` / `'pitch'` | follows the cursor in TRACK mode |
| `spin: deg/s` | always turning: radar, habitat rings |
| `fireSpin: deg/s` | turns while firing: rotary barrels |
| `recoil: amount` | kicks back on every shot (use a `slide: 'z'` joint and a negative value) |
| `sway: [amplitude, hz, phase]` | idle motion |
| `follow: [channel, ratio]` | geared to another joint of the same part |
| `hidden: true` | no slider in the RIG tab, no dot in PUPPET |

Channels must be unique inside a part. In a loop or a `mirror`, add the index or side: `` `barrel${i}` ``.

## Shapes

`box` `loft` `prism` `cyl` `pipe` `lathe` `sphere` `torus` `tube` `blade` `mesh` (any BufferGeometry, for example from
glTF) on the builder, plus `group` `mirror` `radial` `row` for layout. Mechanical detail is ready-made too, as functions that you
import and pass the builder to, like `vent(b, [0.4, 0.3], { at: [0, 1, 0.5] })`: `greeble`
`windows` `vent` `bolts` `piston` `hose` `bellows` `nozzle` `strip` `plate` `hatch` `antenna` `hub` `barrel` `lens`. Doc
comments in `src/engine/model/builder.ts`, `solids.ts` and `details.ts` give every parameter.

`loft` with `axis: 'z'` is the workhorse for hulls: stations are `[z, width, height, offsetX, offsetY]` through a profile
such as `squircle(3.4, 18)` or `PROFILE.oct`. `prism` with `axis: 'x'` extrudes a side silhouette `(z, y)`, with
`axis: 'y'` a deck plan `(x, z)`.

Surface details lie in the XY plane and face +Z, so rotate them on: `[-90, 0, 0]` for a deck, `[0, 90, 0]` for the port
side, `[90, 0, 0]` for the belly, `[0, 180, 0]` for the stern.

## Colour

Never pick a colour, pick a slot: `primary` `secondary` `tertiary` `trim` `frame` `joint` `steel` `dark` `gold` `glass`
`hazard` `white`, and the emissive `glow` `energy` `heat` `light`. `bias: 0.5` nudges a surface up the ramp. Use
`panel: 0.5` on large hull plates for bigger panels, and `panel: 0` on anything small.

## Effects

`b.flame` `b.orb` `b.beam` `b.halo` `b.flare` `b.arc` `b.shield` `b.motes`, and `b.muzzle({ shot, rate, delay, size })`
on anything that should respond to FIRE:

| `shot` | looks like |
| --- | --- |
| `beam` | a sustained lance of light |
| `bolt` `shell` | a quick bright streak, a slow heavy one |
| `missile` `homing` | flies out with a smoke trail, or as a laser that curves round and forward |
| `pulse` | an expanding ring across the line of fire |
| `slash` | the limb swings a blade, which leaves a trail and throws a crescent. Ships have no `swings` yet, see models-mecha. `len` is how far the blade reaches along +Z |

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
- `poses.ts`: joint angles by channel, with `L.` or `R.` in front for one side. `bearing: 90` turns every turret to the side
  it stands on. `view` is the camera angle that suits the pose, `throttle` the engine setting, `suits` the kinds and tags a
  random ship needs to be given it (`[]` for any ship, leave it out for never).
- `presets.ts`: a tree of socket ids and part ids. Emblems: serpent, star, delta, eclipse, cross, skull, wings, hex.

`npm test` checks every part, socket, slider, joint, slot and emblem named in them.

## Making it look big

A ship is about 400 pixels long, and scale comes from contrast.

1. **Smooth against busy.** Long polished plates next to dense machinery. `greeble` the recesses, not the armour.
2. **Tiny things sell size**: `windows`, `antenna`, flak, blinking `flare`s, railings.
3. **Break the outline** with towers, fins and overhangs. A ship should be recognisable as a black shape.
4. **Keep glow small.** Drives and one reactor. Everything else is steel.
5. **Offer 3 to 6 parameters** that change the silhouette, not just the scale.

Budget: a hull under 60k triangles, a battery under 4k, flak under 1.2k. Greebles are the usual culprit.
