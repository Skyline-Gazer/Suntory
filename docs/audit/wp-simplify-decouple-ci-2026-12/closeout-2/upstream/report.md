# Suntory #154 Generation 8 — Upstream Takumi, Astro, and Vite Findings

- Query date: 2026-12-16
- Candidate under review: `300b08f147da1848eef3e969a14713360a092f17`
- Scope: read-only live inspection of the public `kane50613/takumi` repository, its releases, manifests, changelogs, troubleshooting docs, bundler matrix, issues, and the linked `vikas5914/astro-takumi` repository
- Excluded from this lane: npm registry metadata, builds, browser runs, I4E replay, repository edits, and GitHub writes

## Summary

1. The candidate's resolved graph is internally consistent for Node 24 and Linux x64 glibc. It pins `takumi-js` to `2.22.1`, resolves the matching `@takumi-rs/core@2.22.1`, `@takumi-rs/helpers@2.22.1`, and `@takumi-rs/wasm@2.22.1`, and includes all eight native platform optional packages at `2.22.1`.
2. Node 24 satisfies every Takumi engine declaration in the graph. `takumi-js` and `@takumi-rs/wasm` require Node `>=20.19`, while `@takumi-rs/core` and the platform packages require Node `>=18`.
3. `takumi-js@2.22.1` has no first-party Astro integration and no first-party Vite plugin package. `@takumi-rs/wasm@2.22.1` provides a `./vite` module entry for WASM bundling. Upstream Astro guidance points to the third-party `astro-takumi` package for static Open Graph generation or to `takumi-pdf` for PDF rendering. Suntory uses a custom prerendered Astro endpoint with `ImageResponse` from `takumi-js/response`.
4. Upstream troubleshooting requires manual configuration when a bundler inlines the native addon, when pnpm does not hoist the target package, or when a deployment traces only one backend. The candidate has no Takumi-specific `ssr.external` or Vite plugin entry, so it relies on Astro's default dependency handling and the presence of the correct native package.
5. The observed upstream release train after the pin is `2.23.0`, `2.23.1`, and `2.23.2`. These releases add native-before-`unwasm` selection on Node and Bun, lazy WASM loading for native-only deployments, Vite and Webpack build fixes, and input-handling corrections that `2.22.1` does not contain.
6. Upstream's bundler matrix has no Astro fixture and pins Vite 8.3.x in its e2e package. Suntory's primary Astro graph resolves Vite 8.4.1, while `@astrojs/svelte@9.1.6` resolves a separate Vite 8.3.8. The declared peer ranges allow Vite 8.4.1, but exact 8.4.1 coverage was not observed in upstream e2e evidence.

## 1. Local resolved graph

Read-only inspection of `package.json`, `pnpm-lock.yaml`, `astro.config.mjs`, `src/pages/og/[...slug].ts`, and `docs/wp-l5-pkg-plan-delta-r6.md` at the candidate commit produced the following facts.

| Area | Observed candidate value |
|---|---|
| Package manager | `pnpm@12.23.0` |
| Node engine | `>=24.0.0` |
| `takumi-js` | Exact specifier and lockfile resolution `2.22.1` |
| Takumi dependencies | `@takumi-rs/core@2.22.1`, `@takumi-rs/helpers@2.22.1`, `@takumi-rs/wasm@2.22.1` |
| Native optional packages | `@takumi-rs/core-darwin-arm64`, `@takumi-rs/core-darwin-x64`, `@takumi-rs/core-linux-arm64-gnu`, `@takumi-rs/core-linux-arm64-musl`, `@takumi-rs/core-linux-x64-gnu`, `@takumi-rs/core-linux-x64-musl`, `@takumi-rs/core-win32-arm64-msvc`, `@takumi-rs/core-win32-x64-msvc`, all at `2.22.1` |
| Astro | `astro@7.4.14` |
| Astro primary Vite | `vite@8.4.1` through `astro@7.4.14`, `@astrojs/cloudflare@14.4.10`, and `@tailwindcss/vite@4.3.5` |
| Svelte Vite | `@astrojs/svelte@9.1.6` resolves `vite@8.3.8` |
| Astro plugin peer | `@astrojs/vite-plugin-astro@0.1.4` declares `vite: ^8.3.3` |
| Tailwind Vite peer | `@tailwindcss/vite@4.3.5` declares `vite: ^5.2.0 || ^6 || ^7 || ^8` |
| Cloudflare adapter peers | `@astrojs/cloudflare@14.4.10` declares `astro: ^7.4.0` and `wrangler: ^4.125.0` |
| Takumi use | `src/pages/og/[...slug].ts` imports `ImageResponse` from `takumi-js/response` and sets `export const prerender = true` |
| Astro configuration | `astro.config.mjs` includes `tailwindcss()` in `vite.plugins` and has no Takumi plugin or `ssr.external` entry |

The local `docs/wp-l5-pkg-plan-delta-r6.md` records the prior r5 consumer failure. A packed manifest with `takumi-js: ^2.22.1` resolved `2.23.2` in a fresh consumer, and the mirror used in that reproduction lacked `@takumi-rs/core-linux-x64-gnu@2.23.2`. Pinning `takumi-js` to `2.22.1` restored the contracted official-registry build in the recorded evidence. This is local historical context and was not re-executed in this research lane.

## 2. Upstream packages, releases, and changelogs

The upstream repository is `https://github.com/kane50613/takumi` with default branch `master`.

### Releases observed on 2026-12-16

| Release | Published | Relevant upstream content |
|---|---|---|
| `takumi@2.22.1` | `2026-11-20T14:56:47Z` | Coordinated package set: `@takumi-rs/core@2.22.1`, `@takumi-rs/helpers@2.22.1`, `@takumi-rs/wasm@2.22.1`, `@takumi-rs/image-response@2.22.1`, `takumi-js@2.22.1`, and `takumi@2.22.1`. The release body has no additional feature notes. |
| `takumi@2.23.0` | `2026-12-11T12:52:18Z` | Nitro `node-server` and `bun` presets use the native backend instead of inlining WASM. Browser and Vite entries of `takumi-pdf` and `takumi-paint` remove top-level await and pass Vite `optimizeDeps`. `takumi-js` selects native before `unwasm` on Node and Bun. Webpack browser builds avoid a Vite-only `?url` import for `takumi-pdf`, `takumi-paint`, and `@takumi-rs/wasm`. |
| `takumi@2.23.1` | `2026-12-11T15:20:50Z` | An undecodable image is omitted with a warning instead of failing the render. `takumi-js` loads WASM glue only when rendering with WASM. Before this change, loading `takumi-js` always imported `@takumi-rs/wasm`, so a native-only deployment that excluded that package could fail with `Cannot find package '@takumi-rs/wasm'`. |
| `takumi@2.23.2` | `2026-12-12T01:53:54Z` | Fractional dimensions and timing values round instead of throwing, and invalid values name the option. Empty SVG style values are omitted. This is the latest release observed during the query. |

The upstream `takumi-js/CHANGELOG.md` currently begins with `2.23.1` and `2.23.0`, and the `takumi-napi/CHANGELOG.md` currently begins with `2.23.2`, `2.23.1`, `2.23.0`, and `2.21.0`. Neither changelog contains a `2.22.1` section, so the release body and tagged manifests are the available upstream evidence for that version.

### Tagged `2.22.1` manifests

| Package | Observed declaration |
|---|---|
| `takumi-js@2.22.1` | Dependencies are `@takumi-rs/core`, `@takumi-rs/helpers`, and `@takumi-rs/wasm`. Engine is Node `>=20.19`. Exports include `.`, `./response`, `./node`, `./wasm`, `./wasm/no-init`, `./wasm-url`, `./helpers`, `./helpers/emoji`, `./helpers/jsx`, and `./helpers/html`. |
| `takumi-js@2.22.1` `#backend` | `workerd`, `worker`, `deno`, `browser`, and `unwasm` select the WASM backend. `bun` and `node` select the native backend. `default` selects WASM. The `unwasm` condition appears before `bun` and `node` in this tagged manifest. |
| `@takumi-rs/core@2.22.1` | Native N-API bindings for Node and Bun. `workerd` and `browser` exports resolve to `not-available.js`. Engine is Node `>=18`. The manifest declares eight N-API targets matching the local lockfile. |
| `@takumi-rs/wasm@2.22.1` | WASM bindings with `./no-bundler`, `./node`, `./auto`, `./wasm-url`, `./next`, and `./vite` exports. Engine is Node `>=20.19`. |

The `./vite` entry in `@takumi-rs/wasm@2.22.1` is a bundler entry for WASM assets. It is not an Astro integration or a standalone Vite plugin package.

Current `master` manifests report `takumi-js@2.23.2` and `@takumi-rs/core@2.23.2`. The `#backend` condition order now places `bun` and `node` before `unwasm`, matching the `2.23.0` release note. `@takumi-rs/core@2.23.2` retains the same eight N-API target names and Node `>=18` engine. `takumi-js@2.23.2` retains Node `>=20.19`.

The platform package names and target matrix align across the local lockfile, the tagged `2.22.1` manifest, and upstream troubleshooting guidance. This lane did not query the npm registry, so registry availability for any version is outside this report.

## 3. Astro and Vite compatibility findings

### Upstream Astro guidance

The current upstream Astro documentation describes two supported patterns.

1. Static Open Graph generation through the third-party `astro-takumi` integration. That integration runs in `astro:build:done` and requires fonts to be declared explicitly.
2. PDF generation through `takumi-pdf` and the Astro Container API.

The upstream documentation does not describe a first-party `@takumi-rs/astro` integration. The linked third-party repository `https://github.com/vikas5914/astro-takumi` was live on 2026-12-16. Its manifest reports `astro-takumi@2.0.4`, dependencies on `@takumi-rs/core` and `@takumi-rs/helpers` at `^2.13.7`, and an Astro dev dependency at `^7.3.2`. Suntory does not use that integration.

Upstream issue `#106`, titled "Astro Integration", is closed and contains only a rough `astro:build:done` proposal. Upstream issue `#2372`, titled "v3 tracking", remains open and updated on `2026-12-14`. It identifies missing native bindings and WASM bundler failures as deployment blockers and lists a planned single Vite plugin for `.wasm` imports plus native tracing across Nitro, SvelteKit, Astro, TanStack Start, and Cloudflare as future v3 work. That work is not present in `2.22.1`.

### Upstream bundler matrix

The upstream `e2e/bundlers/matrix.ts` covers Wrangler, `@cloudflare/vite-plugin`, SvelteKit with Cloudflare, Nitro Node and Bun presets, Next.js Turbopack and Webpack, esbuild, Bun, and Vite SSR with `noExternal`. It has no Astro fixture.

The upstream e2e package pins `vite: 8.3.5`, and the upstream root override pins `vite: 8.3.8`. Suntory's Astro graph resolves `vite@8.4.1`, while `@astrojs/svelte@9.1.6` resolves `vite@8.3.8`. The declared peer ranges in Suntory's graph allow Vite 8.4.1, but the observed upstream matrix does not exercise 8.4.1 directly.

### Upstream troubleshooting guidance relevant to this graph

The current upstream troubleshooting page documents these failure modes and remedies.

| Failure mode | Upstream guidance |
|---|---|
| `non-ecmascript placeable asset` or a bundled native addon error | Keep `@takumi-rs/core` external. The documented Vite SSR configuration is `ssr: { external: ["@takumi-rs/core"] }`. |
| `Cannot find native binding` | Check bundling, pnpm hoisting, and whether the build and deployment platforms match. For pnpm virtual stores, use `publicHoistPattern: ["@takumi-rs/core-*"]` in `pnpm-workspace.yaml`, or `public-hoist-pattern[]=@takumi-rs/core-*` in `.npmrc` on older pnpm. For cross-platform builds, install the target platform package explicitly. |
| `Cannot find package '#backend'` | Nitro tracing can omit the backend selected by the `#backend` import. The documented remedy is `traceDeps: ["@takumi-rs/core", "takumi-js*"]`. |
| `Unable to locate Takumi WASM asset for SSR` | Keep the WASM package external for Vite SSR. The documented example uses `ssr: { external: ["takumi-pdf"] }`. |
| Browser bundle resolves a Vite `?url` entry | The Vite browser entry imports the binary with a `?url` suffix that only Vite understands. Use the runtime-specific entry or load the binary through `takumi-js/wasm/no-init` and `takumi-js/wasm-url`. |
| `takumi:` console output | The lines are render warnings sent through `console.warn`. Upstream currently has no option to silence or collect them without wrapping `console.warn`. |

Several closed upstream issues confirm the operational relevance of these bundler paths. Issue `#723` documented a pnpm and Vite SSR native-binding failure in Netlify. Issue `#302` documented a native-binding failure in a Vite-based TanStack Start deployment. Issue `#684` documented Turbopack rewriting `@takumi-rs/core` to an internal hashed module ID. Issue `#1565` documented HTML character references in image `src` when `fromHtml` was used with Astro `<Image>`. All four issues are closed.

## 4. Assessment against the candidate graph

| Area | Finding | Qualification |
|---|---|---|
| Node 24 runtime | Compatible with all declared Takumi engine constraints | No runtime execution was performed in this lane |
| Linux x64 glibc native package | Present in the lockfile as `@takumi-rs/core-linux-x64-gnu@2.22.1` and included in upstream's eight-target matrix | Registry availability is covered separately |
| Static Astro prerender usage | Matches the Node native backend selected by `takumi-js@2.22.1` for normal Node conditions | Upstream has no Astro fixture, and the candidate has no Takumi-specific Vite or Astro configuration |
| Native addon externalization | Upstream documents manual `ssr.external` or hoisting when a bundler inlines the addon or pnpm omits the target package | The local r6 delta records a successful official-registry build with the pinned graph, but this lane did not rebuild or rerun it |
| Vite 8.4.1 | Allowed by the declared peer ranges in the candidate graph | Upstream e2e uses Vite 8.3.x, so exact 8.4.1 coverage is not established upstream |
| `2.22.1` vs `2.23.x` | The exact pin preserves the graph already verified by the candidate and avoids consumer drift to `2.23.2` | `2.22.1` lacks later native-only WASM trace handling, Node/Bun native-before-`unwasm` ordering, Vite/Webpack build fixes, and input corrections |
| First-party Astro integration | None in `2.22.1` | Suntory's custom prerendered endpoint does not require `astro-takumi`, but it also receives no first-party Astro plugin support |

## 5. Sources

All sources were queried on 2026-12-16.

- Upstream repository: `https://github.com/kane50613/takumi`
- `takumi@2.22.1` release: `https://github.com/kane50613/takumi/releases/tag/takumi%402.22.1`
- `takumi@2.23.0` release: `https://github.com/kane50613/takumi/releases/tag/takumi%402.23.0`
- `takumi@2.23.1` release: `https://github.com/kane50613/takumi/releases/tag/takumi%402.23.1`
- `takumi@2.23.2` release: `https://github.com/kane50613/takumi/releases/tag/takumi%402.23.2`
- `takumi-js@2.22.1` manifest: `https://raw.githubusercontent.com/kane50613/takumi/takumi%402.22.1/takumi-js/package.json`
- `@takumi-rs/core@2.22.1` manifest: `https://raw.githubusercontent.com/kane50613/takumi/takumi%402.22.1/takumi-napi/package.json`
- `@takumi-rs/wasm@2.22.1` manifest: `https://raw.githubusercontent.com/kane50613/takumi/takumi%402.22.1/takumi-wasm/package.json`
- Current `takumi-js` manifest: `https://raw.githubusercontent.com/kane50613/takumi/master/takumi-js/package.json`
- Current `@takumi-rs/core` manifest: `https://raw.githubusercontent.com/kane50613/takumi/master/takumi-napi/package.json`
- `takumi-js` changelog: `https://raw.githubusercontent.com/kane50613/takumi/master/takumi-js/CHANGELOG.md`
- `@takumi-rs/core` changelog: `https://raw.githubusercontent.com/kane50613/takumi/master/takumi-napi/CHANGELOG.md`
- Troubleshooting: `https://raw.githubusercontent.com/kane50613/takumi/master/docs/content/docs/troubleshooting.mdx`
- Astro guide: `https://raw.githubusercontent.com/kane50613/takumi/master/docs/content/docs/frameworks/astro.mdx`
- Bundler matrix: `https://raw.githubusercontent.com/kane50613/takumi/master/e2e/bundlers/matrix.ts`
- Bundler e2e dependencies: `https://raw.githubusercontent.com/kane50613/takumi/master/e2e/bundlers/package.json`
- Upstream root package: `https://raw.githubusercontent.com/kane50613/takumi/master/package.json`
- Astro integration issue: `https://github.com/kane50613/takumi/issues/106`
- v3 tracking issue: `https://github.com/kane50613/takumi/issues/2372`
- Netlify and pnpm Vite SSR issue: `https://github.com/kane50613/takumi/issues/723`
- TanStack Start Vite deployment issue: `https://github.com/kane50613/takumi/issues/302`
- Turbopack native module issue: `https://github.com/kane50613/takumi/issues/684`
- Astro image `src` entity issue: `https://github.com/kane50613/takumi/issues/1565`
- Third-party Astro integration: `https://github.com/vikas5914/astro-takumi`
- Third-party Astro manifest: `https://raw.githubusercontent.com/vikas5914/astro-takumi/master/package.json`

## 6. Limitations

- This lane did not query npm registry metadata, package tarballs, or registry availability.
- This lane did not run builds, browser tests, or runtime checks against the candidate.
- Upstream `master` documentation and manifests describe the current `2.23.2` line. Version-specific conclusions about `2.22.1` use the tagged `takumi@2.22.1` manifests and release record.
- The upstream repository has no Astro fixture and no first-party Astro integration. Astro compatibility is therefore assessed from package conditions, peer ranges, upstream guidance, and the candidate's recorded prior build evidence.
