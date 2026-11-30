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
