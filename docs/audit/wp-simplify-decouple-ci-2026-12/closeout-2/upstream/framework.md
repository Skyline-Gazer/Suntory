# Suntory #154 Generation 8 — Astro and Vite Framework Follow-up

- Query date: 2026-12-16
- Scope: read-only live GitHub inspection of `withastro/astro` (the current repository for `astrojs/astro`) and `vitejs/vite`
- Candidate identity: `300b08f147da1848eef3e969a14713360a092f17`
- Candidate lock state: `astro@7.4.14`, `vite@8.4.1`, `rolldown@1.3.4`, `@astrojs/vite-plugin-astro@0.1.4`
- Excluded from this lane: builds, runtime execution, npm registry queries, and repository edits

## Recommendation

For the Vite `8.4.4` trial, use Astro `7.5.2` with Vite `8.4.4` and pin both in the consumer so the trial is deterministic.

1. Astro `7.5.2` declares `vite: ^8.4.2`, which accepts Vite `8.4.4`.
2. Astro `7.5.2` declares `rolldown: ~1.5.0`. Vite `8.4.4` also declares `rolldown: ~1.5.0`. This is the first observed Astro release aligned with Vite `8.4.4`'s Rolldown line.
3. Astro `7.5.2` includes the fixes from `7.5.0`, `7.5.1`, and `7.5.2`, including the compiler SIGILL fix, the `@astrojs/vite-plugin-astro@0.1.6` compatibility fix, static build image and `getStaticPaths()` fixes, and the static build slowdown fix for sites with many redirects and generated pages.
4. Existing candidate integrations allow Astro `7.5.2` by peer range. `@astrojs/cloudflare@14.4.10` declares `astro: ^7.4.0`, `@astrojs/svelte@9.1.6` declares `astro: ^7.0.0`, `@astrojs/mdx@8.1.6` declares `astro: ^7.2.10`, `@astrojs/starlight@0.41.7` declares `astro: ^7.0.2`, and `astro-expressive-code@0.44.4` includes `^7.0.0`. `@cloudflare/vite-plugin@1.70.2` accepts Vite `^8.0.0`, and `@tailwindcss/vite@4.3.5` accepts Vite `^8`.

If retaining Vite `8.4.3`, Astro `7.5.1` is the smallest observed release that aligns Vite `^8.4.2` with Rolldown `~1.4.0` and ships `@astrojs/vite-plugin-astro@0.1.6`. Astro `7.5.1` and Vite `8.4.3` both declare `rolldown: ~1.4.0`.

Forcing Vite `8.4.4` while keeping Astro `7.4.14` does not align the bundler graph. Astro `7.4.14` allows `vite: ^8.4.0`, so a fresh consumer can resolve Vite `8.4.3` or `8.4.4`, while Astro `7.4.14` and `@astrojs/vite-plugin-astro@0.1.4` remain on `rolldown: ~1.3.4`. That leaves different Rolldown lines in the same dependency graph.

Also check the consumer's resolved `@astrojs/vite-plugin-astro` version. Upstream records that plugin `0.1.5` broke `astro build` on Astro `7.4.x` for pages with hydrated framework components, producing `Cannot find the built path for ...`. Plugin `0.1.6` detects the installed Astro version and restores Astro `7.4.x` compatibility. A Vite-only bump does not address that plugin regression.

## 1. Candidate graph and consumer range behavior

The candidate's `package.json` pins `astro` to `7.4.14` and has no direct `vite` specifier. The candidate `pnpm-lock.yaml` resolves `astro@7.4.14` with `vite@8.4.1`, `rolldown@1.3.4`, and `@astrojs/vite-plugin-astro@0.1.4`.

The tagged Astro `7.4.14` manifest declares `vite: ^8.4.0` and `rolldown: ~1.3.4`. A fresh consumer installing Astro `7.4.14` can therefore resolve Vite `8.4.3` or Vite `8.4.4`, while Astro's own Rolldown remains `~1.3.4`. Vite `8.4.3` declares `rolldown: ~1.4.0`, and Vite `8.4.4` declares `rolldown: ~1.5.0`.

This explains how the failing consumer can resolve Vite `8.4.3` while the candidate lockfile retains Vite `8.4.1`. It also shows why a Vite version change under Astro `7.4.14` is not a matched upstream pairing.

## 2. Astro `7.4.14` through `7.5.2`

### Version and dependency timeline

| Release | Published | Vite range | Rolldown range | Vite plugin | Compiler |
|---|---|---|---|---|---|
| `astro@7.4.14` | `2026-12-01T18:51:01Z` | `^8.4.0` | `~1.3.4` | `0.1.4` | `^0.5.3` |
| `astro@7.5.0` | `2026-12-10T11:49:07Z` | `^8.4.1` | `~1.4.0` | `0.1.5` | `^0.6.0` |
| `astro@7.5.1` | `2026-12-11T17:07:54Z` | `^8.4.2` | `~1.4.0` | `0.1.6` | `^0.6.0` |
| `astro@7.5.2` | `2026-12-15T18:50:01Z` | `^8.4.2` | `~1.5.0` | `0.1.6` in the tagged monorepo | `^0.6.0` |

All four Astro releases declare Node `>=22.23.4`, npm `>=9.6.5`, and pnpm `>=7.1.0`. Node 24 and pnpm 12.23.0 satisfy those declarations.

### Relevant Astro fixes

| Release | Change | Relevance |
|---|---|---|
| `7.5.0` | PR `#18973` updates `@astrojs/compiler-rs` to `0.6.0`, fixing a `SIGILL` crash on x64 Linux CPUs without AVX2 or BMI2. | Build-time compatibility on older x64 CPU targets. |
| `7.5.0` | PR `#18825` fixes a build where an image imported and used through `src` was deleted from output when another file with identical content was used only with `<Image />` or `getImage()`. | Static image output retention. |
| `7.5.0` | PR `#18896` fixes routes that return the same array instance from `getStaticPaths()` failing path matching and raising `NoMatchingStaticPathFound` during build. | Directly relevant to prerendered routes that use `getStaticPaths()`, including an OG route. |
| `7.5.0` | PR `#18935` fixes `experimental.incrementalBuild` retaining styles or scripts that a new build no longer emits. | Relevant only when incremental build is enabled. |
| `7.5.0` | PR `#18914` fixes formatted build error stack traces skipping every other frame. | Build diagnostics. |
| `7.5.0` | PR `#18910` makes the `file()` loader fail `astro build` when its data file cannot be parsed instead of silently producing an empty collection. | Build correctness for file-loaded collections. |
| `7.5.0` | PR `#18769` fixes missing or duplicate island CSS when one island imports a component statically and another loads it with `import()`. | Framework island build output. |
| `7.5.0` | PR `#18897` improves `/_image` endpoint failures for remote images. | Runtime image endpoint diagnostics and status codes. |
| `7.5.1` | `@astrojs/vite-plugin-astro@0.1.6` fixes `astro build` failing with `Cannot find the built path for ...` on Astro `7.4.x` for pages with hydrated framework components. | Relevant when an Astro `7.4.x` consumer resolves plugin `0.1.5`. |
| `7.5.2` | PR `#19040` fixes a static build slowdown at the end of builds with many redirects and generated pages, where Astro spent time proportional to pages times routes. | Static build performance for large route sets. |
| `7.5.2` | PR `#19070` fixes inline hydration scripts for islands such as `@astrojs/solid-js` under `security.csp`. | Island hydration with CSP. |
| `7.5.2` | PR `#19014` fixes prefetch throwing `TypeError` when `navigator.connection` is `null`. | Browser runtime compatibility. |
| `7.5.2` | PR `#19071` prevents `memoryCache()` from starting a separate background revalidation for every request to a stale entry. | Runtime cache behavior. |

The Astro `7.5.1` release notes explicitly include `@astrojs/vite-plugin-astro@0.1.6`. The Astro `7.5.2` tag also shows `rolldown: ~1.5.0` in both `packages/astro/package.json` and `packages/vite-plugin-astro/package.json`. The latest GitHub release entry for `@astrojs/vite-plugin-astro` remains `0.1.6`, published on `2026-12-11`. This lane did not query npm registry metadata to verify the published plugin tarball's dependency range.

## 3. Vite `8.4.3` through `8.4.4`

### Dependency ranges

| Release | Published | Rolldown range | Other notable dependency changes |
|---|---|---|---|
| `vite@8.4.3` | `2026-12-14T09:20:44Z` | `~1.4.0` | Non-major dependency update in PR `#24431` |
| `vite@8.4.4` | `2026-12-15T11:26:29Z` | `~1.5.0` | PR `#24432` updates `oxc-parser` to `^0.162.0`, `rolldown-plugin-dts` to `^0.31.0`, and `tsdown` to `^0.23.10` |

Vite `8.4.3` and `8.4.4` declare Node `^20.19.0 || >=22.12.0`. Node 24 satisfies both.

### Relevant Vite changes

Vite `8.4.3` includes these build and tooling changes.

- Build support for Rolldown `chunkImportMap.include` in PR `#24124`.
- Build fix escaping inline chunk import maps in PR `#24392`.
- Worker output isolation by build environment in PR `#24406`.
- Multiple bundled-dev, server, preview, CLI, CSS sourcemap, and `?url` fixes.
- Non-major dependency update in PR `#24431`.

Vite `8.4.4` includes these build and tooling changes.

- PR `#24432` updates Rolldown-related dependencies from `~1.4.0` to `~1.5.0`, plus `oxc-parser`, `rolldown-plugin-dts`, and `tsdown`.
- Imported asset watching in bundled mode in PR `#23944`.
- Bundled-dev fallback page race fixes in PR `#24365`.
- Glob sourcemap and server sourcemap ignore-list fixes for dev in PRs `#24441` and `#24444`.
- Worker option and `/public` import error source positions in PR `#24451`.
- Server HTML pre-transform warmup refactoring in PR `#24388`.

Neither the Vite `8.4.3` nor the Vite `8.4.4` release notes name Astro or claim an Astro-specific compatibility fix. The main build-stack change in Vite `8.4.4` is the Rolldown `1.5.0` family update. Vite `8.4.4` is therefore a relevant trial because it advances the bundler stack used by Astro `7.5.2`, and its release notes do not establish it as a standalone fix for an Astro `7.4.14` consumer.

## 4. Diagnostic checks for the failing consumer

Before attributing the failure to Vite `8.4.3`, inspect these resolved values in the consumer.

| Check | Why it matters |
|---|---|
| Resolved `@astrojs/vite-plugin-astro` version | Plugin `0.1.5` breaks Astro `7.4.x` builds with hydrated framework islands. Plugin `0.1.6` fixes that compatibility path. |
| Resolved `rolldown` versions | Astro `7.4.14` uses `~1.3.4`. Vite `8.4.3` uses `~1.4.0` and Vite `8.4.4` uses `~1.5.0`. Multiple Rolldown lines may appear in the consumer graph. |
| Exact build error | If the error is `Cannot find the built path for ...` with hydrated components, the upstream fix is plugin `0.1.6`, shipped with Astro `7.5.1` and later. |
| CPU architecture and flags | If the build crashes with `SIGILL` on x64 Linux without AVX2 or BMI2, the upstream fix is Astro `7.5.0` or later with compiler `0.6.0`. |
| Static route behavior | If the build fails with `NoMatchingStaticPathFound` from repeated `getStaticPaths()` arrays, or deletes duplicated image output, the relevant fixes are in Astro `7.5.0`. |
| End-of-build duration | If builds with many redirects and generated pages slow down at the end, the relevant fix is Astro `7.5.2` PR `#19040`. |

## 5. Sources

All sources were queried on 2026-12-16.

- Astro `7.4.14` release: `https://github.com/withastro/astro/releases/tag/astro%407.4.14`
- Astro `7.5.0` release: `https://github.com/withastro/astro/releases/tag/astro%407.5.0`
- Astro `7.5.1` release: `https://github.com/withastro/astro/releases/tag/astro%407.5.1`
- Astro `7.5.2` release: `https://github.com/withastro/astro/releases/tag/astro%407.5.2`
- Astro `7.5.2` changelog: `https://raw.githubusercontent.com/withastro/astro/astro%407.5.2/packages/astro/CHANGELOG.md`
- Astro `7.4.14` manifest: `https://raw.githubusercontent.com/withastro/astro/astro%407.4.14/packages/astro/package.json`
- Astro `7.5.0` manifest: `https://raw.githubusercontent.com/withastro/astro/astro%407.5.0/packages/astro/package.json`
- Astro `7.5.1` manifest: `https://raw.githubusercontent.com/withastro/astro/astro%407.5.1/packages/astro/package.json`
- Astro `7.5.2` manifest: `https://raw.githubusercontent.com/withastro/astro/astro%407.5.2/packages/astro/package.json`
- Astro `7.5.1` to `7.5.2` compare: `https://github.com/withastro/astro/compare/astro%407.5.1...astro%407.5.2`
- Vite plugin `0.1.5` release: `https://github.com/withastro/astro/releases/tag/%40astrojs%2Fvite-plugin-astro%400.1.5`
- Vite plugin `0.1.6` release: `https://github.com/withastro/astro/releases/tag/%40astrojs%2Fvite-plugin-astro%400.1.6`
- Astro PR `#19034`, plugin `0.1.6` compatibility fix: `https://github.com/withastro/astro/pull/19034`
- Astro PR `#18973`, compiler `0.6.0` SIGILL fix: `https://github.com/withastro/astro/pull/18973`
- Vite `8.4.3` release: `https://github.com/vitejs/vite/releases/tag/v8.4.3`
- Vite `8.4.4` release: `https://github.com/vitejs/vite/releases/tag/v8.4.4`
- Vite `8.4.4` changelog: `https://raw.githubusercontent.com/vitejs/vite/v8.4.4/packages/vite/CHANGELOG.md`
- Vite `8.4.3` manifest: `https://raw.githubusercontent.com/vitejs/vite/v8.4.3/packages/vite/package.json`
- Vite `8.4.4` manifest: `https://raw.githubusercontent.com/vitejs/vite/v8.4.4/packages/vite/package.json`
- Vite PR `#24432`, Rolldown dependency update: `https://github.com/vitejs/vite/pull/24432`

## 6. Limitations

- This lane did not query npm registry metadata, published tarball contents, or consumer lockfiles.
- This lane did not run builds or runtime checks.
- The failing consumer's exact error text and resolved `@astrojs/vite-plugin-astro` version were not available here. The plugin regression and Rolldown version skew are upstream-confirmed possibilities to check, and their causal role in the observed failure remains unverified.
- Astro `7.5.2`'s tagged monorepo shows `@astrojs/vite-plugin-astro` version `0.1.6` with `rolldown: ~1.5.0`. The latest GitHub release entry for that plugin is `0.1.6` from `2026-12-11`. The published npm tarball's dependency metadata requires separate npm registry verification.
