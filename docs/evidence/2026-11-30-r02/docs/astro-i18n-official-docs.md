# Astro native i18n — official docs extract (fetched 2026-11-30)

Source set: docs.astro.build v7 (config reference, internationalization guide, routing reference, astro:i18n module reference, view transitions guide, official i18n recipe); npm @astrojs/sitemap 3.7.6 docs. Full verbatim transcript: `history://AstroI18nDocs`.

## Config shape (config reference `#i18n`, added 3.5.0)

| Field | Type / default | Added | Doc quote (verbatim) |
|---|---|---|---|
| `i18n.locales` | required; codes or `{path, codes[]}` mappings | 3.5.0 | "A list of all locales supported by the website. This is a required field." |
| `i18n.defaultLocale` | required, ∈ locales | 3.5.0 | "The default locale of your website/application, that is one of the specified `locales`." |
| `i18n.fallback` | `Record<string,string>` | 3.5.0 | "declare a fallback `locale` route for each language… If no fallback is specified, then unavailable pages will return a 404." |
| `i18n.routing` | `object \| "manual"` (default object) | 3.7.0 | "Controls the routing strategy to determine your site URLs." |
| `routing.prefixDefaultLocale` | bool, default `false` | 3.7.0 | "`false`: URLs in your default language will **not** have a `/[locale]/` prefix. All other locales will." / "`true`: All URLs, including your default language, will have a `/[locale]/` prefix." |
| `routing.redirectToDefaultLocale` | bool, default `false` | 4.2.0 | "Configures whether or not the home URL (`/`)… will redirect to `/[defaultLocale]` when `prefixDefaultLocale: true`." |
| `routing.fallbackType` | `"redirect" \| "rewrite"`, default `"redirect"` | 4.15.0 | "controls whether to redirect to the fallback page, or to rewrite the fallback page's content in place." |
| `i18n.domains` | `Record<string,string>`, default `{}` | 4.3.0 | per-language domains; "must be `server` output + `site` + no prerendered pages" (guide `#limitations`) |

`i18n.filter` does **not exist** (not found in config docs).

## Routing semantics

- prefixDefaultLocale `false`: default files at `src/pages/` root, others in `src/pages/<locale>/`; "the file structure and URL structure must match for all languages".
- prefixDefaultLocale `true`: "index.astro // Note: this file is always required"; "URLs without a locale prefix… will return a 404… unless you specify a fallback strategy".
- Default routing uses **middleware** ("placed in the first position…"); `routing:'manual'` (4.6.0) disables it and **requires a user middleware file** (`MissingMiddlewareForInternationalization`); no other routing sub-options may combine with `manual`.
- Locale folder names "must match the items in `locales` exactly".

## Fallback semantics (two distinct mechanisms)

Guide `#fallback`: "When a page in one language doesn't exist (e.g. a page that is not yet translated), instead of displaying a 404 page, you can choose to display fallback content from another `locale`… With `i18n.fallback: { fr: "es" }`, Astro will ensure that a page is built in `src/pages/fr/` for every page that exists in `src/pages/es/`." With `fallbackType:'redirect'` → redirect to the es route (default); `'rewrite'` → "Astro will create pages that render the contents of the fallback page on the original, requested URL" (docs example: `dist/fr/about.html` with the en page's content).

**Docs bug**: guide text once says `i18n.routing.fallback`; no such field exists (field is `routing.fallbackType`). Unknown keys are silently ignored (runtime-verified, see PoC).

## astro:i18n module (reference `astro-i18n`, added 3.5.0)

No Experimental/Deprecated labels. Exports: `getRelativeLocaleUrl(List)`, `getAbsoluteLocaleUrl(List)`, `getPathByLocale`, `getLocaleByPath`, `redirectToDefaultLocale`, `redirectToFallback`, `notFound`, `middleware`, `requestHasLocale`, `normalizeTheLocale`, `pathHasLocale`, `toCodes`, `toPaths` (last five 4.6.0, several "only when routing is manual"). `getRelativeLocaleUrl(locale, path?, options?)` — "If the locale doesn't exist, Astro throws an error." Caveat quote: "be sure to take into account your individual settings for: `base`, `trailingSlash`, `build.format`, `site`."

## Dynamic routes / getStaticPaths / locale context

- The i18n guide uses real folders, **no** `[locale]`-param or getStaticPaths example.
- Official recipe (docs.astro.build/en/recipes/i18n): `src/pages/[lang]/blog/[...slug].astro` with `entry.id.split("/")` — manual content-dir model, no locale field on content entries (NOT FOUND in `astro:content`).
- `Astro.currentLocale` (3.5.6): "The locale computed from the current URL… If the URL does not contain a `/[locale]/` prefix, then the value will default to `i18n.defaultLocale`." Preferred-locale APIs are SSR-only ("cannot be used on prerendered, static pages").
- Rest-param constraint: only one rest parameter per on-demand route (`[locale]/[...slug]` ok, `[...locale]/[...slug]` not).

## ClientRouter / view transitions

**NOT FOUND**: no i18n section in the i18n or view-transitions guides (zero occurrences). Only relevant primitive: `swapRootAttributes()` swaps `lang` on the document root. Generic caveats: `data-astro-reload` forces refresh; module scripts run once per site.

## base / trailingSlash

Only the astro:i18n caveat above; `base` "Astro will use this path as the root for your pages and assets both in development and in production build"; output directory remains `dist` (runtime-verified). No documented i18n×base incompatibility.

## Stability

Experimental 3.5 → **stable since Astro 4.0** ("move any `i18n` config to the top level… now available", v4 upgrade guide); v7 upgrade guide: zero i18n changes; v7 routing pipeline: "…user middleware, page rendering, i18n, and caching" (7.0). Docs bug noted above (`i18n.routing.fallback`).

## @astrojs/sitemap i18n (v3.7.6)

`i18n: { defaultLocale: string; locales: Record<string, string> }` — "The key is used to look for a locale part in a page path. The value is a language attribute, only English alphabet and hyphen allowed." (emits hreflang alternates in the sitemap; requires defaultLocale ∈ locales keys.)
