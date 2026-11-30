# E3 — Precedent implementations inspected (static evidence)

## 1. Old-product Shirone user-config overlay (strongest in-house precedent)

Lineage: markd3ng/Suntory (Shirone M3E) — local main `923da07e` "docs(governance): define working document and evidence standards" (ahead-of-origin/main lineage of 759853f8; uncommitted modifications exist in that tree for `src/integration/index.ts`, `src/integration/verify-peers.ts`, `src/user/user-config.ts`, `tests/paths.test.mjs` — all mechanism files quoted below were read from working tree and match their committed state except those four). Status: historical product lineage, evidence-only input per brief §3/#3; not production code of the new product.

Mechanism inventory (paths verified to exist):

| File | Size | Role |
| --- | --- | --- |
| `src/utils/config-overlay.ts` | — | `withUserConfig(domain, defaults)` + `getUserConfig(domain)`; `deepMerge` (objects recursive, arrays replaced); returns defaults untouched when no override |
| `src/config/README.md` | ~9K | config conventions; `withUserConfig` contract; config-vs-data split ("配置管行为，数据管内容"); navBar exception |
| `docs/content-separation/config-overlay.md` | 13.1K | user-facing contract: partial overrides, merge rules, per-domain YAML file table (28 domains), non-YAML `footer.html`, nav-bar declarative presets, smart typo correction, generated-file warnings |
| `docs/content-separation/cli-workflows.md` | 21.6K | content:sync / export / eject / clean workflows |
| `scripts/content/config-domains.mjs` | 5.1K | domain registry (`key`, kebab-case `file`, TS `type`, `module`, `partial`); FOOTER_HTML copy rule; generated file path `src/user/user-config.ts` |
| `scripts/content/config-overlay.mjs` | 18.0K | YAML→typed-TS generation; **validates via single-file tsconfig + `tsc`** (line→YAML-key mapping; `Did you mean` suggestions); filename typo detection; .yaml/.yml conflict; empty/comment-only file handling; YAML anchor recursion guard; validation stamp cache (digest) |
| `scripts/content/generate-config-schemas.mjs` | 7.3K | JSON Schema derived from `src/types/*Config.ts` (TS-AST, no second source of truth) → `.vscode/schemas/<file>.schema.json`; strips `required` (partial overlays); `additionalProperties: false`; wires `.vscode/settings.json` `yaml.schemas` fileMatch (IDE completion + validation, avoids same-name collision) |
| `scripts/content/config-diff.mjs` / `export.mjs` | 5.0K / 50.9K | reverse export: effective-config minus defaults → minimal YAML override set (deepMerge inverse); preserves user comments; navBar excluded (irreversible resolution) |
| `src/integration/index.ts` (+ `vite/`, `load-config.ts`, `routes.ts`, `collections.ts`, `paths.ts`) | 27.1K | npm-package mode driver: user's `astro.config.mjs` = `integrations: [shirones()]`; injectRoute for every theme page; Vite `pre` overlay plugin (file-shadow override system); `load-config.ts` esbuild-based Node-side config load pre-Vite |
| `src/integration/collections.ts` + `collections.manifest.json` | — | theme-owned zod schemas (postSchema/momentSchema/specSchema/seriesSchema) referenced by users' `src/content.config.ts` |
| `docs/npm-package-mode.md` | — | two-mode contract; package-mode pitfalls (bare imports, require.resolve, CJS shims, pnpm approvals); "single Astro config entry point" |

Key semantics (quoted from `config-overlay.ts` / `config-overlay.md`):
- merge = objects deep, arrays **whole replacement** (rationale: list semantics "这就是我要的全部条目"; per-item merge cannot express deletion)
- unknown keys rejected via tsc (generated TS type annotations) with `Did you mean ...?`
- YAML `title:` (empty) blocked ("只写了键名未填内容")
- overrides are partial; unspecified fields follow theme defaults after upgrade (smooth upgrade property)
- nonserializable repr: navBar = declarative entries (`preset:` refs, `$t:` i18n refs) resolved at build (`resolveNavBarLinks()`), dead-feature links pruned (`pruneUnavailableNavLinks()`); footer = raw HTML file copy
- secrets/credentials live in config values (comment/analytics/umami) — no dedicated env layer; same weakness as Firefly

Assessment for R3: proves YAML + JSON-Schema-for-IDE + TS-single-source is implementable without a config framework; proves plain-data config consumption from an npm tarball (pnpm strict layout) was validated end-to-end by that project's pipeline (tarball install + override tests per its CI docs). Its costs: a sync codegen step (`content:sync`) and two-layer file system (content repo / theme repo) — heavier than Suntory's single-package target; the generated `src/user/user-config.ts` bridge is a moving part the user must never edit.

## 2. Hugo (reference model)

Source: https://gohugo.io/configuration/introduction/ (fetched 2026-11-30; Hugo v0.167.0-era text).

- Root file `hugo.toml` > `hugo.yaml` > `hugo.json` precedence; **TOML is canonical** (all official examples primary in TOML). Configuration entirely optional since v0.167.0.
- Config **directory**: `config/_default/` + `config/<environment>/` (development/production/staging), per-category files (`params.toml`, `markup.toml`, …) and per-language files (`menus.en.toml`). Environment dirs override `_default` on conflicting keys. Category unwrapping when filename matches the category.
- Multi-file merge via `--config a.toml,b.yaml,c.json`: last wins, recursive overwrite.
- **Module/theme merge** is separate from file merging: project config wins over theme/module config; per-category `_merge` = `none` | `shallow` | `deep`, inheritable by nesting, root-level `_merge` overrides all. Defaults are security-biased: most categories `none`, `params` deep, `menus` shallow, `mediatypes`/`outputformats` shallow. Docs explicitly note: permissive `_merge` removes protection from third-party modules (trust boundary in config semantics).
- **Slices never merge** across modules (menus, outputs lists) — Hugo's own admission that arrays are replace-only.
- Env vars: `HUGO_*` (custom params `HUGO_PARAMS_`, delimiter inference for snake_case `HUGOxPARAMSxAPI_KEY`). Precedence: default < project config < env var < CLI flag.
- `hugo config` / `hugo config mounts` — inspect-effective-config CLI precedent.
- Sensible-defaults doctrine: "Only define settings that deviate from the defaults."

## 3. Starlight (Astro official theme package)

Source: starlight.astro.build/manual-setup/ + /reference/configuration/ (fetched 2026-11-30).

- Theme = Astro integration; user-facing options are the **integration's TS-typed object** in `astro.config.mjs` (`starlight({ title, ... })`).
- Content collections are **user-owned**: one `src/content.config.ts` (4 lines) importing `docsLoader` / `docsSchema` from the package. Theme cannot silently register collections (no hook for it) — the single-file user entrypoint is the native contract.
- `astro add starlight` performs install + wiring (official CLI precedent for minimal init glue).

## 4. Fuwari (Astro blog theme, Firefly's upstream lineage)

`git show fuwari/main:src/config.ts` — TS module of typed literal objects (`siteConfig`, `profileConfig`, `licenseConfig`, `expressiveCodeConfig`, `navBarConfig` …) importing types from `./types/config`; `LinkPreset` enum for nav presets. Same model Firefly inherited: config IS TypeScript, no data-driven layer, no validation layer, user edits TS in the theme tree.

## 5. Map to R3 questions

| R3 question | Precedent answer (evidence above) |
| --- | --- |
| Public vs internal vs data | Hugo: params(category) split + security-biased `_merge`; Shirone: config(behavior)/data(entities) split + per-domain files; Firefly: 23 TS modules mixed together |
| Format | Hugo TOML-canonical (3 formats supported); Shirone YAML-per-domain; Astro themes TS; Astro framework config TS/MJS only |
| Schema/validation | Shirone: TS types = single source, tsc-validates generated overlay, JSON Schema generated for IDE; Astro: zod in content collections; Hugo: none (runtime stringly errors) |
| Discovery/loading/precedence | Hugo: root file > dir(env/lang/category) > module merge > env vars > CLI flags; Shirone: defaults ⊕ YAML overlay (code-first); Astro: single astro.config.mjs |
| Merge semantics | Hugo: deep/shallow/none per category, arrays never merge; Shirone: deep objects / replace arrays; both agree arrays = replace |
| Locale overrides | Hugo: `languages.<id>.params`, `menus.en.toml`, `config/_default` + env dirs; Shirone: i18n dictionary separate from config |
| Diagnostics | Shirone: tsc `Did you mean`, file+key paths; Ajv-style path errors in R3 PoC E4 |
| Versioning/migration | Hugo: none (breaking notes in release notes); Shirone: additive-first + reverse export; no formal version field anywhere |
| Secrets/env | Hugo: HUGO_* env vars; Astro: astro:env (typed, client/server + public/secret split); Firefly/Shirone: secrets as config values (gap) |
| npm plain-data consumption | Shirone package mode (tarball, pnpm strict) + R3 PoC E4 (astro 7.4.13 tarball consumer) |
