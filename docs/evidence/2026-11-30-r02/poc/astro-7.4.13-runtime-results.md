# PoC — Astro 7.4.13 native i18n runtime results

Environment: node v24.22.3, pnpm 11.28.2, npm registry reachable. Astro pinned `7.4.13` (npm dist-tag `latest`, verified 2026-11-30 via `npm view astro dist-tags`; GitHub release `astro@7.4.13` published 2026-11-18T17:33:44Z, https://github.com/withastro/astro/releases/tag/astro%407.4.13). Project source: `project/` in this directory. All builds: `npx astro build --config configs/<c>.mjs`. Lockfile: package-lock.json sha256 prefix `466914f3ac23623c`.

All labels per issue #3 §D standard. Everything below is **VERIFIED_RUNTIME** unless marked otherwise (observed in this build environment, 2026-11-30).

## Variants and observed output

| Config | i18n setting | exit | dist HTML tree | Key observation |
|---|---|---|---|---|
| c1 | `locales:[en,fr,ja], defaultLocale:en, prefixDefaultLocale:false` | 0 | `/index, /about, /fr/about, /fr/demo, /en/demo, /fr/posts/hello, /en/posts/hello` | Root = default locale; `fr/*` from real folders; manual `[lang]` route emits `en|fr` posts. `Astro.currentLocale`: `/`→`en`, `/fr/posts/hello`→`fr`, `/en/posts/hello`→`en` |
| c2 | same + `prefixDefaultLocale:true` | 0 | **identical to c1** | Automatic routing generates/relocates **no pages**; root `/` still served (no redirect; `redirectToDefaultLocale` default false) |
| c3 | same + `routing.fallback:{ja:'en'}` (nonexistent key — docs bug) | 0 | identical to c1 | Unknown `routing.fallback` key **silently ignored**, no warning, no ja pages |
| c4 | `i18n.fallback:{ja:'en'}` (locale-level) | 0 | c1 + `/ja/index, /ja/about, /ja/fr/posts/hello` | Missing ja routes auto-generated as **meta-refresh redirect stubs** (`Redirecting to: /about/`, `canonical`→`/about/`, `noindex`) |
| c4r | c4 + `routing.fallbackType:'rewrite'` | 0 | same tree as c4 | `/ja/about` = **full EN HTML at ja URL** (`<html lang="en">`); `/ja/fr/posts/hello` = fr post content (`currentLocale` renders `fr`) at a `/ja/fr/...` URL |
| c5 | c1 + `base:'/base'` | 0 | same tree (NOT nested under `dist/base`) | `BASE_URL=/base`; `getRelativeLocaleUrl('fr','/demo/')` → `/base/fr/demo/` |
| c6 | no i18n config, page imports `astro:i18n` | **1** | — | Hard build failure: `[i18nNotEnabled] The astro:i18n module cannot be used without enabling i18n in your Astro config` |
| c6-clean | no i18n config, no `astro:i18n` import | 0 | identical tree to c1 minus locale-dependent values | Monolingual build: dist **72 KB / 7 HTML — byte-identical total to c1**; zero overhead |
| c8 | c1 + integration `injectRoute('/injected')` | 0 | c1 + `/injected` | Injected static endpoint emitted at dist root, **untouched by locale prefixing** |

## Validation findings (config-level)

| Input | Result | Grade |
|---|---|---|
| `locales:['en','en','fr','ja']` (duplicate) | **exit 0** — accepted silently, site builds | VERIFIED_RUNTIME |
| `locales:['en','FR']` (uppercase) | config accepted; later fails case-sensitively at helper: `MissingLocale: The locale/path 'fr' does not exist in the configured i18n.locales` | VERIFIED_RUNTIME |
| `defaultLocale:'de'` not in locales | config-load error: `! The default locale de is not present in the i18n.locales array` → exit 1 | VERIFIED_RUNTIME |
| Helper call with unconfigured locale | runtime `MissingLocale` build error (helpers validate against config) | VERIFIED_RUNTIME |

## Reconciliation with official docs

- `routing.fallback` does not exist; the real fields are locale-level `i18n.fallback` + `i18n.routing.fallbackType:'redirect'|'rewrite'` (docs guide contains one textual slip naming `i18n.routing.fallback`). c3's silence is consistent with unknown-key tolerance. VERIFIED_STATIC (docs) + VERIFIED_RUNTIME (behavior).
- `prefixDefaultLocale:true` requires author-placed locale folders ("index.astro always required"; non-prefixed URLs 404 "unless you specify a fallback strategy") — docs quotes in `../astro-i18n-official-docs.md` §2; runtime confirms no relocation happens.
- Locale-level fallback behavior matches docs: redirect (default) vs rewrite; **rewrite serves fallback-locale content at the requested locale's URL** — docs example explicitly shows `dist/fr/about.html` with en content. Runtime adds: html `lang` attribute and `Astro.currentLocale` inside a rewritten page follow the *fallback content*, so `/ja/about` ships `lang="en"`.

## Contradictions with the R2 constraints (for decision table)

1. **Rewrite fallback = silent language mixing** (`/ja/` URL serving English `lang="en"` content). Violates "不静默混合语言 / no synthesized translations" unless explicitly opted in with user-visible notice.
2. **Redirect fallback pollutes URL space**: for manual `[lang]` dynamic routes, fallback generated the wrong nested path `/ja/fr/posts/hello` (ja + original `fr` segment concatenated, not substituted) — redirect stub with canonical pointing at the fr page.
3. **No duplicate-locale validation** at config level — theme must own locale registry validation.
4. **`astro:i18n` import is a monolingual trap** for a packaged theme: theme code importing `astro:i18n` unconditionally hard-fails user projects without an i18n config.

## Not covered by PoC (NOT_VERIFIED)

- `i18n.domains` (requires server output + adapter; out of R2 SSG scope).
- `routing:'manual'` + middleware file path (docs: requires user middleware; untested — theme would own middleware only if adopted).
- Locale path mapping form `{path:'english', codes:['en','en-US']}` (docs-quoted only).
- ClientRouter + locale switch interplay (no documented behavior; untested).
- Request-time i18n middleware behavior (SSG prerenders; no runtime host involved).

---

# Closeout addendum (D2/D3, 2026-11-30 correction round)

## Reproduction (D3)

`project/reproduce.sh` performs the complete automated reproduction: clean dir per variant (`$WORK/run-<name>`), one `npm ci` install (`--registry=https://registry.npmjs.org/`; the pre-generated lockfile is platform-complete — sha256 `00105a01b117f8749eaa9c25ccff73dd262122ef6b7c4c93cc5d8b57c47f3dd7`), per-variant source patches (c6-clean strips the `astro:i18n` import; d2-single additionally removes fr/ja pages and the fr `getStaticPaths` entry), exit-code recording, and full dist manifests (exact bytes + SHA-256 per file + counts). Raw output: `results-2026-11-30/` (per-variant `.status`, `.manifest`, `.log`, plus `npm-ci.log`, `lockfile.sha256`).

Counts: **13 config files** in `configs/`; **13 build scenarios** executed (12 config-variant scenarios + `d2-single` content-reduction scenario sharing `configs/c6.mjs`); expected failures included (`c6`, `c7-upper2`, `c7-baddefault`). Final run 2026-11-30: all 13 scenarios match expected exit codes. Diagnostics contract logic: `project/diagnostics-selfcheck.mjs` → `diagnostics-selfcheck: ALL 8 use-case groups PASS`.

## Exact monolingual/multilingual metrics (D2)

| Scenario | routes (HTML) | HTML bytes | JS files | JS bytes | dist files | dist bytes |
|---|---|---|---|---|---|---|
| c1 — multilingual content + native `i18n` config | 7 | 941 | 0 | 0 | 7 | 941 |
| c6-clean — same content, NO `i18n` config | 7 | 916 | 0 | 0 | 7 | 916 |
| d2-single — true monolingual site (en content only, no config) | 4 | 572 | 0 | 0 | 4 | 572 |

- Native-config delta (c1 vs c6-clean): **same route set (7 = 7 identical paths), 0 JS in both, 4/7 files byte-identical**; the 3 differing files (`index.html`, `en|fr/posts/hello/index.html`) differ only because the fixtures render `Astro.currentLocale`/helper output as test instrumentation — the `i18n` config itself adds no routes, no files, no client payload in SSG. Per-file SHA-256s in `results-2026-11-30/*.manifest`.
- Multilingual-content delta (c6-clean vs d2-single): +3 routes / +344 HTML bytes — that is the author's own extra locale pages, not i18n machinery.
- Correction of v1 claim: the earlier `72KB=72KB` note used `du -sk` (4 KB-block granularity) between c1 and a not-yet-content-reduced "clean" run and is **superseded** by the byte-exact table above.
- Theme-layer overhead is judged **separately** (reviewer requirement): the contract's monolingual requirement (enabled-locale-only routes, no `astro:i18n` import, no fallback stub pages) is demonstrated mechanically by d2-single, but the packaged theme's own registry/lookup cost is unmeasured — deferred to the Shared packed-consumer PoC (NOT_VERIFIED here).
