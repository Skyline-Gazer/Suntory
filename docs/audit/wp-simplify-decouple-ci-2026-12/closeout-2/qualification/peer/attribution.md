# #154 Generation 8 theme attribution correction

Status: CORRECTED_ATTRIBUTION

Scope: read-only analysis of existing pinned npm and pnpm consumer evidence. No repository edits, installs, builds, network requests, cleanup, or historical replay were performed.

## Preserved prior evidence

The prior files remain unchanged. This correction supersedes only the residue attribution in `followup.md` and `followup.json` with the theme-attributable classification below.

| Prior file | SHA-256 |
| --- | --- |
| `followup.md` | `278b0687c92e2b0a2c7bfdc3724cfbece6edb127d860f697d2067d85334d1f5b` |
| `followup.json` | `99a88d733b9e3cd35f85c36e8cc9815aa49c3320eedec483993a43777169486f` |
| `followup.mjs` | `b6d2510b70cf0fb8e349be26ec9805ac3fbc11b5e4d5527da64a0f7708399ace` |
| `followup.SHA256SUMS` | `89a6a70f89a4f2af1fe5a4124dd4c921eeea8b483f44e49430b0df0af5521d9b` |

## Corrected classification

- Classification: `theme-attributable-optional-bundled-hoisting-residue`
- Unique npm root residue diagnostics: `6`
- Theme-attributable residue diagnostics: `6`
- Unclassified diagnostics: `0`

The six npm root entries are installation residue from the theme dependency chain. npm marks them extraneous at the consumer root, but their provenance is theme-attributable through the theme optional Tailwind WASM bundle.

## Actual trigger chain

1. `suntory-theme@6.17.0` declares dependency `@tailwindcss/vite: ^4.3.5`.
2. `@tailwindcss/vite@4.3.5` declares dependency `@tailwindcss/oxide: 4.3.5`.
3. `@tailwindcss/oxide@4.3.5` declares optional dependency `@tailwindcss/oxide-wasm32-wasi: 4.3.5`.
4. `@tailwindcss/oxide-wasm32-wasi@4.3.5` declares and bundles the six residue packages.

The npm graph has exactly 1 path to `@tailwindcss/oxide-wasm32-wasi`: `suntory-theme -> @tailwindcss/vite -> @tailwindcss/oxide -> @tailwindcss/oxide-wasm32-wasi`. The consumer root declares `@astrojs/svelte`, `astro`, `suntory-theme`, `svelte`, `yaml` and declares none of the six residue packages directly.

| Package | Bundle range | npm root version | Root satisfies range | Bundled nested version | Nested satisfies range | npm root flags |
| --- | --- | --- | --- | --- | --- | --- |
| `@emnapi/core` | `^1.11.3` | `1.11.3` | true | `1.11.3` | true | extraneous=true, overridden=false |
| `@emnapi/runtime` | `^1.11.3` | `1.11.3` | true | `1.11.3` | true | extraneous=true, overridden=false |
| `@emnapi/wasi-threads` | `^1.2.3` | `1.2.3` | true | `1.2.3` | true | extraneous=true, overridden=false |
| `@napi-rs/wasm-runtime` | `^1.2.2` | `1.3.0` | true | `1.2.2` | true | extraneous=true, overridden=false |
| `@tybys/wasm-util` | `^0.10.3` | `0.10.5` | true | `0.10.3` | true | extraneous=true, overridden=false |
| `tslib` | `^2.8.1` | `2.9.1` | true | `2.8.1` | true | extraneous=true, overridden=false |

Each root copy has a matching name and a version satisfying the optional bundle dependency range. The same lockfile retains the bundled nested copies with `inBundle=true` inside `@tailwindcss/oxide-wasm32-wasi`.

## Trigger attribution versus peer closure

- **Installation trigger:** All six npm root diagnostics are theme-attributable. Their names and resolved versions come from the dependency set of the optional `@tailwindcss/oxide-wasm32-wasi` package reached through `suntory-theme -> @tailwindcss/vite -> @tailwindcss/oxide`.
- **Peer closure:** Root residue supplies `0` peer resolutions to the theme dependency closure. The two satisfied peer edges from root `@napi-rs/wasm-runtime@1.3.0` resolve to root `@emnapi/core@1.11.3` and root `@emnapi/runtime@1.11.3`; both endpoints are inside the root residue cluster.
- **Theme-closure peer proof:** The nested `@napi-rs/wasm-runtime@1.2.2` inside the optional bundle resolves its peer declarations to nested bundled copies in both managers (2 edges in npm, 2 in pnpm; 4 total across managers).

| Dimension | Corrected finding |
| --- | --- |
| Installation provenance | Theme-attributable through the optional Tailwind WASM bundle |
| Root residue diagnostics | 6 unique; 6 theme-attributable; 0 unclassified |
| Root residue supply to theme peer closure | 0 edges |
| Root-residue internal satisfied peer edges | 2 edges |
| Nested theme-closure satisfied peer edges | 2 npm + 2 pnpm = 4 |

## Manager summary

| Manager | Root residue packages | Theme-attributable diagnostics | Nested bundled copies | Root residue supplies theme peer | Nested theme peer edges |
| --- | --- | --- | --- | --- | --- |
| npm 11.19.1 | 6 | 6 | 6 | false | 2 |
| pnpm 12.23.0 | 0 | 0 | 6 | false | 2 |

## Bound evidence

- Worktree HEAD: `a8bbb30e3f58a4df48a367c47e36264880d94108`
- Pack SHA-256: `c5f5402e8d8173e8a6e604083a717a8fbd3efb58763c85e4afa2db08939736b7`

| Relative evidence path | SHA-256 | Bytes |
| --- | --- | --- |
| `raw/npm-graph.stdout.json` | `b78ba92bfebf6fa81e9c8f72f92183d3dc2021d1796c8f08b4a1b619f551b535` | 257957 |
| `raw/pnpm-graph.stdout.json` | `422f6ac10be2062bb6fb1453ecff77aee37a4033dcfbaf0453b3ad9c2db204a3` | 710270 |
| `consumers/npm/package.json` | `627ccc264bfa667ff86d35117135c59297be73b32532620fe5c855f611a4c8ac` | 435 |
| `consumers/npm/package-lock.json` | `dcb2304ff190055839906a1f97cdc3ed2cf2e487458503e227feb7116360b0c0` | 413137 |
| `consumers/npm/node_modules/suntory-theme/package.json` | `287089f68a22c86043e70132efd446e4df7724e723149010d09e785b39ffe615` | 7143 |
| `consumers/npm/node_modules/@tailwindcss/vite/package.json` | `c26068c39e5ca3d846efa3ab6a1b2bc60f5d52d99cc6b15b10562db235db2315` | 991 |
| `consumers/npm/node_modules/@tailwindcss/oxide/package.json` | `367d97370c4ce4e4c7ebb2720a2fd17e6da1ef53ab270220cc8a82e4bddcbc13` | 2284 |
| `consumers/npm/node_modules/@tailwindcss/oxide-wasm32-wasi/package.json` | `f7fbfd8769992c4b48e75661a19851b5302ca87f679f949c9f69ba395a6275d2` | 1037 |

## Limitations

- Attribution is derived from the existing pinned installs, their package manifests, package-lock.json, and captured npm/pnpm graphs. No fresh install or controlled npm hoisting experiment was run.
- npm marks the six root copies extraneous relative to the consumer root; this is distinct from installation provenance, which traces all six to the theme optional Tailwind WASM bundle.
- The P-07 Tailwind range insiders-token semver limitation and missing full install-time environment snapshot are unchanged and outside this attribution correction.
