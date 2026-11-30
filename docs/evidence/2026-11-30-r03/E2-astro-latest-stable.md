# E2 — Astro latest-stable verification (2026-11-30, UTC)

All commands run by the R3 agent in the sandbox; raw outputs reproduced inline. Node v24.22.3, npm 10.34.9.

## npm registry

- `npm view astro dist-tags.latest` → **7.4.13**
- `npm view astro time --json` (7.x tail): **7.4.13 published 2026-11-18T17:35:55.105Z**; prior 7.4.12 2026-11-13.
- `npm view astro@7.4.13 engines` → `{ node: ">=22.23.4", npm: ">=9.6.5", pnpm: ">=7.1.0" }`
- `npm view astro@7.4.13 dependencies` (config-relevant subset):
  - `zod@^4.6.7` (Astro bundles zod 4; current zod on registry = 4.6.7)
  - `smol-toml@^1.9.1` (TOML parsing used internally, e.g. frontmatter; NOT exposed as astro.config format)
  - `jsonc-parser@^3.3.1`
  - no YAML parser in astro dependencies (`yaml` is not a dependency of astro@7.4.13)
- GitHub release tag verified via `git ls-remote --tags https://github.com/withastro/astro`:
  `49d7ab655036ed06ed66121eb43b13b31b580315  refs/tags/astro@7.4.13`

Baseline correlation: Firefly `5de25c40` / Suntory Stage 2 `1585aabf` `package.json` pin Astro 7.4.13 and use `astro build --force` in the 8-step build (frozen Matrix v2 cross-cutting evidence; re-confirmed unchanged on `9df2a1a:package.json` build script).

## Official docs verified 2026-11-30 (docs.astro.build = current stable = 7.x)

| Fact | Source page | Statement |
| --- | --- | --- |
| astro.config formats | /en/guides/configuring-astro/ | "recommend using the default file format `.mjs` … or `.ts` if you want to write TypeScript … `astro.config.js` is also supported". It is a JavaScript file; **no YAML/TOML astro.config support is documented**. |
| defineConfig() | /en/guides/configuring-astro/ | type-safe helper, IDE IntelliSense. |
| astro:config | /en/reference/modules/astro-config/ | virtual module `astro:config/client` + `/server`, "non-exhaustive, serializable, type-safe version of the Astro configuration", **added in astro@5.7.0**, documented in current docs (stable). |
| astro:env | /en/reference/modules/astro-env/ | added astro@5.0.0; `envField.string()/number()/boolean()/enum()` with context/access (client/server, public/secret), zod-backed validation. |
| Integration hooks | /en/reference/integrations-reference/ | `astro:config:setup` options: `config`, `command`, `isRestart`, `updateConfig`, `addRenderer`, `addWatchFile`, `addClientDirective`, `addMiddleware`, `addDevToolbarApp`, `injectScript`, `injectRoute`, `createCodegenDir`, `logger`. `astro:config:done`: `setAdapter`, `injectTypes`. **No `addVitePlugin` in the documented options.** |
| Content collections | /en/guides/content-collections/ (search result [8]) | collections defined in `src/content.config.ts` (`.js`/`.mjs` also supported); Content Layer loaders; zod schemas (astro:content API ref: "Markdown, MDX, Markdoc, YAML, TOML, or JSON files" loaders). |
| Starlight pattern | starlight.astro.build/manual-setup/ | theme ships as integration: user adds `starlight({...})` in astro.config.mjs; user creates `src/content.config.ts` importing `docsLoader`/`docsSchema` from `@astrojs/starlight/loaders` + `/schema`. |

## Runtime-verified on astro 7.4.13 (PoC E4)

- `astro:config:setup` has **no `addVitePlugin`** (attempted → `addVitePlugin is not a function`; docs-consistent). Vite plugins are added via `updateConfig({ vite: { plugins: [...] } })` — verified working.
- `updateConfig`, `injectRoute`, `addWatchFile`, `logger` all verified working in the packed-consumer build.
- Packed tarball consumer: `npm install astro@7.4.13 suntory-mini@file:...tgz` → `astro build` succeeds, 2 pages built, injected route `/suntory-demo` generated, virtual module `virtual:suntory-config` renders user config values.
- Invalid `suntory.yaml` (unknown key) → build exits 1 with key-path diagnostic (`suntory.yaml's site: unknown key 'ttle'`).
- Content collection glue: user `src/content.config.ts` imports `postSchema` from the theme package (`suntory-mini/schema`, zod 4) — build passes, `getCollection("posts")` renders. Matches Starlight's `docsLoader`/`docsSchema` pattern.
- Identifier display: the plain-text view of this session's terminal substituted an 8-char token for the word `suntory-theme` in info/error lines (e.g. log line 1 of `p4-build.log`). Byte-level `od -c` verification confirms **all files and evidence logs contain the correct bytes** (`suntory-theme config loaded`, `Invalid suntory-theme configuration`). This reproduces the known audit-terminal display-replacement phenomenon recorded in Matrix v2 (G3 §4 G2-02 erratum); all quoted strings in this evidence were byte-verified where they matter.
