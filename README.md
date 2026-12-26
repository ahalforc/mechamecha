# mechamecha

An experimental monorepo for mecha game ideas. Every package under `packages/` is standalone: its own dependencies, its
own dev server, no imports from its neighbours. Copy one folder out and it still runs.

```sh
npm install
npm run mecha         # http://localhost:5181
npm run dreadnought   # http://localhost:5182
npm run playground    # http://localhost:5183
```

| package | what it is |
| --- | --- |
| [models-mecha](packages/models-mecha) | Build, paint, pose and fire a humanoid mech |
| [models-dreadnought](packages/models-dreadnought) | Build, paint and fire a capital ship |
| [playground](packages/playground) | Pilot the mechs and ships from the other two and fight monsters |

`npm test` type-checks every package, builds every part of both catalogues at every slider extreme, and checks the
playground's rules. `npm run build` type-checks and bundles all of them.

## The engine is copied, on purpose

All packages use the same renderer and part system. To keep them standalone, each carries its own copy in `src/engine`.
The copy in `models-mecha` is the reference. The playground also carries the parts and content of both model packages in
`src/models`, and there the model packages are the reference:

```sh
npm run engine:check   # has any copy drifted?
npm run engine:sync    # bring the other copies up to date
```

Run the sync after changing a part or a factory build, or the playground keeps flying the old one.

Syncing skips a copy that was edited by hand and says so. Add `-- --force` to replace it anyway.

Edit the reference and sync, or let a package's copy diverge if an experiment calls for it. If the duplication becomes a
nuisance, move `src/engine` into its own package and point the `#engine` line in each `package.json` at it.

## Adding a package

Make `packages/<name>` with its own `package.json` and a `dev` script. To start from the engine, copy
`packages/models-mecha`, then change:

- `name` in `package.json`, the port in `vite.config.ts` and the title in `index.html`
- the settings in `src/main.ts`. `id` names the saved builds in the browser, so it has to be unique
- `src/parts` and `src/content`
- `ROOT` and the joint lists in `test/contracts.test.ts`

Run `npm install` once so that npm learns about it, and `npm run engine:sync` so that the engine copy is tracked.
