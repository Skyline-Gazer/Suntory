# Hugo theme conventions — PaperMod & Stack (fetched 2026-11-30)

Sources: PaperMod GitHub wiki + master templates (`layouts/_partials/*`) + issues #49/#1065/#1315; Stack docs (stack.cai.im) + demo config + master templates. Full verbatim transcript: `history://PaperModI18n`.

## PaperMod

- **Content layout**: no documented recommendation (wiki Multilingual anchor empty); official example site uses **filename suffix** (`content/posts/markdown-syntax.fr.md`), no language dirs, no `translationKey` mention — pairing relies on Hugo logical-path defaults.
- **UI dictionaries**: `i18n/<lang>.yaml`, 46 files, 10 flat ids; templates add inline `| default "…"` fallbacks; some calls bare (incomplete dictionary renders empty). Override = plain Hugo project-dir deep-merge (undocumented by theme).
- **Config**: per-language blocks (`languageName` [deprecated v0.158 → `label`], `weight`, `title`, `taxonomies`, `menu`, `params.languageAltTitle`); `displayFullLangName` global param; RTL via `languagedirection`/`direction`; `defaultContentLanguage` not set by theme (Hugo default). `disableLangToggle` exists in code, undocumented.
- **Switcher** (two mechanisms): header list from `site.Home.Translations` → **always each language's home page** (maintainer-intended; #1065/#1315 declined per-page switching); per-page "Translations:" list from `.Translations` gated on `.IsTranslated` (hidden when untranslated; only on single pages). hreflang alternates from `.AllTranslations` in `head.html` (only when translations exist).
- **Known i18n holes**: archives month names English (`GroupByDate "January"`); search current-language-only ("Search will work only on current language"); custom rss.xml emits `<language>{{ site.Language.Locale }}</language>`; no sitemap override.

## Stack (compressed)

- No layout guidance; demo uses filename suffix incl. inside bundles (`index.zh.md`); `defaultContentLanguage = "en"`, `hasCJKLanguage` note, `locale = "en-us"`.
- `i18n/<lang>.toml`, 32 files, nested semantic ids (`article.readingTime.one/other`), `{{ .Count }}`-style placeholders.
- Switcher: sidebar `<select>` gated on `hugo.IsMultilingual`, iterating `site.Home.AllTranslations` **re-pointed to the current page's translation when it exists** (translated-page-first, home fallback) — the behavior PaperMod declined.
- No hreflang alternates; no per-language menu/taxonomy example; no per-article translation list; custom per-language rss.xml.

## Takeaways for Suntory contract

1. Both themes rely on Hugo's **translation-key identity**; themes add only switcher + hreflang glue. Astro has no such identity primitive → the theme must own it (Kirari precedent).
2. Two switcher policies exist in the wild (home-always vs translated-first+home-fallback); pick one and document (candidate: translated-first, home fallback — matches user expectation, Kirari/Stack behavior).
3. Per-language taxonomies/menus are config-level, not theme-level, in Hugo; in Astro the theme's locale registry + per-locale query filters cover it.
4. hreflang emitted only for **genuine** translations (`.AllTranslations` of a translated page) — matches "no fake variants" constraint; never emit from the home-only switcher.
