# Static audit — Firefly i18n baseline (VERIFIED_STATIC)

Target: `CuteLeaf/Firefly` @ `5de25c40cf3778451107dd2508e869536dac27ad` (upstream `master`, pinned per Matrix v2). Evidence = `git show`/`git grep` on local remote `firefly`.

## Model: UI dictionary only; single-language site; no content i18n

1. **Locale inventory — 7 UI languages**: `src/i18n/languages/{en,es,ja,ko,ru,zh_CN,zh_TW}.ts`.
2. **Key registry**: `src/i18n/i18nKey.ts` — TS `enum I18nKey` (home, about, search*, nav*, tags, categories…).
3. **Lookup + fallback**: `src/i18n/translation.ts` — `Translation` type `{[K in I18nKey]: string}`; alias map (`en_us/en_gb/en_au→en`, `zh_cn→zh_CN`, `ja_jp→ja`, `ru_ru`, `ko_kr`, `es_es`); `getTranslation(lang)` falls back to `en`. **Baseline quirk**: `i18n(key)` falls back to **zh_CN** for missing values in any non-zh language — silent cross-language UI mixing (symbol: `i18n`, lines ~36-45).
4. **Site language**: single `siteConfig.lang` (`src/config/siteConfig.ts:361`, `SITE_LANG` default zh_CN per F-01). No `[lang]` routes; no `astro.config.mjs` `i18n` key (grep: only i18n *usage* for expressiveCode button text at `astro.config.mjs:196-197`).
5. **Navbar i18n**: `src/utils/navbar-i18n.ts` (UI labels only).

## Implication for R2

- Firefly baseline has **zero** multilingual content capability: one language for the whole site, UI dictionary keyed by `I18nKey`, no translation identity, no locale-prefixed URLs, no per-locale outputs.
- Matrix v2 mapping: **F-07 界面多语言（lang + locale 模块）MATCH** (`src/config/siteConfig.ts:361; src/i18n/`), doc drift noted in B-notes d.3-4 (supported values vs locale module count).
