# Hugo multilingual — official docs extract (fetched 2026-11-30; Hugo v0.170.1)

Sources: gohugo.io content-management/multilingual, configuration/languages, functions/lang/translate, functions/lang/merge, methods/page/*, templates/sitemap, content-management/taxonomies, content-management/urls + embedded templates/source on GitHub master. Full verbatim transcript: `history://HugoI18nDocs`.

## Translation identity (canonical rule)

"The translation key is the value of the `translationKey` field in front matter if set, otherwise the logical path of the page." Filename suffix / per-language `contentDir` **assign a language only**; pairing is by translation key. Logical path normalization: "removing any language, role, or version identifiers, converting to lower case, then replacing spaces with hyphens… removes the file extension and any `index` or `_index` file name." Filename language key "must be lowercase" (`about.en-us.md`); no key → default language. `translationKey` exclusivity: "A page with a `translationKey` is not a translation of a page that has the same logical path but no `translationKey`." Not found: suffix-vs-contentDir conflict precedence; translationKey case normalization.

## Prefix policy

`defaultContentLanguageInSubdir` (default `false`): default language at `/`, others at `/<key>/`; `true`: all under `/<key>/` with `/` alias-redirect to default (controlled by `disableDefaultLanguageRedirect` / `disableDefaultSiteRedirect`). Multihost: per-language `baseURL` publishes separate sites (`public/en`, `public/fr`).

## Missing translations — no silent fallback

Missing content translation = absent page. `.Translations` (excludes current, sorted weight→name), `.AllTranslations` (includes self), `.IsTranslated`. **`.IsMissing` does not exist** (method page 404; not in source interface). Fill-in is explicit: `lang.Merge FROM TO` ("Returns a copy of the given page collection with missing translations filled in from another page collection", compares translation keys, chainable by preference); front matter `sites.matrix.languages` (v0.153+) targets which sites a page is generated for. `urls.Ref` fails the build rather than falling back.

## UI dictionary vs content fallback (separate semantics)

Tables: `i18n/<RFC5646>.{toml,yaml,json}`. Lookup order: current language locale → current language key → `defaultContentLanguage` locale → its key; missing → default language value → **empty string**. Diagnostics: `enableMissingTranslationPlaceholders` (`[i18n] identifier`), `printI18nWarnings`. Plurals: CLDR categories (`zero/one/two/few/many/other`) in `lang.Translate` CONTEXT. Dates/numbers/currency native (`time.Format ":date_full"`, `lang.FormatNumber/Currency/Percent`; locale fallback chain key→default→en, silent).

## hreflang / canonical

Embedded sitemap emits `<xhtml:link rel="alternate" hreflang="{{ .Language.Locale }}" …>` for `.AllTranslations`. **No built-in HTML head hreflang template**; docs show a manual switcher pattern with `hreflang="{{ .Language.Locale }}"`. Not found: x-default guidance, cross-language canonical guidance.

## Sitemap / RSS per language

"A `sitemap.xml` file in the root of each site (language)… A `sitemap.xml` file in the root of the `public` directory using the embedded sitemapindex template." RSS: per-site feeds with `<language>{{ site.Language.Locale }}</language>` (inferred from per-site model + embedded template; not stated as one sentence).

## Taxonomies per language

Per-language taxonomy config; terms derive from current language's content; "assign the same term in every language, then create a term page for each language to translate its title and localize its URL with the `slug` field" — translations linked across languages. Language switcher guidance steers to `.Translations`/`.AllTranslations` (`site.Languages` deprecated v0.156.0).

## Shared page resources (leaf bundles)

"A page resource without a language key in its file name belongs to every language." "To avoid duplicating files, a page bundle also includes the page resources of the bundles of its translations, except for content files." Per-language override by suffix; falls back to another language's resource. (Hugo-only convenience; Astro content layer has no equivalent.)

## BCP 47

Language keys must conform to RFC 5646 (`en-US`); `locale` field = RFC 5646 tag for CLDR; private-use subtags supported (≤8 alnum). **Known CLDR gap**: "Hugo does not recognize some common language tags, such as `zh-CN` and `zh-TW`. Use the equivalent tag that includes a script subtag, such as `zh-Hans-CN` or `zh-Hant-TW`." Not found: malformed-key failure mode.

## Docs defects recorded

`.IsMissing` nonexistent; `Translations`/`AllTranslations` sample outputs internally inconsistent (book-2 examples); no collation API despite prose claim; no explicit "RSS per language" sentence; no suffix-vs-contentDir conflict rule.
