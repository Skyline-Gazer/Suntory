# Static audit — Kirari multilingual model (VERIFIED_STATIC)

Target: `markd3ng/KIRARI` @ `kirari/main` (`5700bcdeb965de87a1818d5d9aec6bf8e227523d`) — in-family mature implementation of full content multilingualization on Astro, **without** Astro native i18n config (`astro.config.mjs` contains no `i18n` key — grep verified).

## Locale registry

`apps/site/src/utils/i18n-utils.ts`:
- 11 supported codes: `en-US, zh-CN, zh-TW, zh-HK, ja-JP, ko-KR, es-ES, th-TH, vi-VN, tr-TR, id-ID` (BCP 47 with region; `languageLabels` map for UI).
- `normalizeLangCode()` — case-insensitive match into registry, else default.
- Per-language config `I18nLanguageConfig` (`src/types/config.ts:310-318`): `{code, label, locale, direction:'ltr'|'rtl'|'auto', weight, disabled, contentDir}` — **separates URL slug (`code`) from hreflang tag (`locale`) from display label**, Hugo `key/locale/label` parity.
- `I18nConfig` (`src/types/config.ts:300-308`): `{enable, defaultLang, defaultLangInSubdir, disableDefaultLanguageRedirect, languages, languageMap, fallbackToDefault}`. Defaults (`src/utils/config-loader.ts:741-742,845`): `defaultLangInSubdir:false`, `disableDefaultLanguageRedirect:false`, `fallbackToDefault:true`.
- **Dead config finding**: `fallbackToDefault` and `disableDefaultLanguageRedirect` have **no consumers** outside the config loader/type (grep across `apps/site/src` — only config-loader.ts/types). Declared but unimplemented.

## Content language assignment and translation identity

`getPostLang(post)` (`i18n-utils.ts`): frontmatter `lang` (trimmed, normalized) > inference from content ID `inferLangFromContentId(id)`:
1. per-language content dir (`contentDir`, e.g. `src/content/posts/zh-CN/…`, prefix match),
2. `<lang>/` path segment,
3. `.<lang>` file suffix (case-insensitive),
4. else default language.

`getPostTranslationGroupKey(post)`:
- explicit frontmatter `translationKey` → `key:<translationKey>` (Hugo parity: explicit key overrides path),
- else `auto:<language-neutral ID>` — `getLanguageNeutralPostId()` strips every enabled language's dir/segment/suffix and trailing `/index` from the content ID.

Grouping: `getPostTranslations()` filters all posts by equal group key; `getPostTranslationMap()` → `{lang: entry}`; `getPostTranslationLinks(post, lang)` excludes current language. **No fabricated links**: alternates emitted only for languages that actually have a translated entry (`[lang]/posts/[...slug].astro` `alternates` flatMap `if (!translated) return []`).

## Routing

- Manual `[lang]` dynamic routes: `apps/site/src/pages/[lang]/{[...page],about,archive,blog,posts/[...slug],categories,tags, …}.astro`; `getStaticPaths` iterates `getPrefixedLanguages()` (all languages when `defaultLangInSubdir`, else non-default languages only) — default-locale prefix policy parity with Hugo `defaultContentLanguageInSubdir` and Astro `prefixDefaultLocale`.
- Slugs: `getPostRouteSlug()` (`post-route-utils.ts`): frontmatter `slug` > `routeSlug` > optional `crc32` strategy > file slug; `getPostUrl(post, lang)` = `withLangPrefix('/posts/<slug>/', lang)`.
- **Collision validation**: `validatePostRouteSlugs()` (`content-utils.ts:64-75`) throws `Duplicate post slug "<slug>" for <lang>: <a> and <b>` on `(lang, slug)` collision — stricter than Hugo (no such check documented).
- Canonical URL per language page; JSON-LD `inLanguage: toHreflang(lang)`.

## Locale-scoped aggregates

`getSortedPosts(lang)` / `getTagList(lang)` / `getCategoryList(lang)` / `getNestedCategoryList(lang)` / `getTaxonomyDisplayMappings(lang)` — every listing/taxonomy query filtered by `filterPostsByLang`; term display labels resolved per language (`DisplayNameMappings`); language switch (`components/LanguageSwitch.astro`) uses per-page `alternates` when available, else language home URLs (`getLangHomeUrl`), `aria-current` on current — Stack-style "translated page first, home fallback".

## Locale-scoped outputs (hooks for R7/R8)

- `getPostLlmViewPath(entry, lang)` imported in post route (`@utils/llm-content`) — per-locale Markdown view path already exists in this model.
- Per-locale search/taxonomy/home/archive pages by construction; hreflang alternates built from real translation maps.

## Implication for R2

Kirari demonstrates the complete Hugo-style model transplanted onto Astro manual routes: registry (code/slug/label/locale/direction/weight), translation identity (explicit key > neutral path), per-locale everything, collision diagnostics. Its two declared-but-unimplemented fallback flags are the cautionary example for config surface discipline. Cost visible in this audit: ~15 custom utilities/routes that a theme must own and maintain.
