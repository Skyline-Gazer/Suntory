# Static audit — Shirone / old Suntory main i18n (HISTORICAL CANDIDATE SOURCE, NOT canonical product baseline)

Targets: `LyraVoid/Shirone` @ `2a91f32510384f7c26dfa5984ab47721a836ecf2` (`shirone/main`) and old markd3ng/Suntory `main` @ `923da07e` — identical file inventories (`git ls-tree` diff: none in i18n-relevant paths). **Both are historical sources only**; canonical product baseline is `9df2a1a` (see `canonical-9df2a1a-i18n-audit.md`). Everything below is evidence for ADOPT/ADAPT candidates, not existing canonical capability.

## Model: UI dictionary with user-override layer; single-language site; article-level `lang` frontmatter only

1. **Ten UI locales**: `src/i18n/languages/{en,es,id,ja,ko,th,tr,vi,zh_CN,zh_TW}.ts` (vs Firefly's 7; adds id/th/tr/vi, drops ru).
2. **User override config**: `src/config/i18nConfig.ts` = `withUserConfig("i18n", {})`; type `src/types/i18nConfig.ts`: `{[lang: string]: Partial<Record<I18nKey|string, string>>}` — per-language custom copy map (R3-relevant: already a declarative override domain).
3. **Lookup chain** (`src/i18n/translation.ts`): user override (exact or case-insensitive lang match) → locale module via alias map (`en_us/en_gb/en_au`, `zh_cn/zh_tw`, `ja_jp`, `ko_kr`, `th_th`, `vi_vn`, `tr_tr`) → `defaultTranslation = en`. **No zh_CN fallback quirk** (Firefly's is gone); missing key = type error at build (key sync enforced by `Translation` mapped type + `astro check`), missing *language* falls back to en dictionary.
4. **Key registry discipline**: `src/i18n/i18nKey.ts` enum + `src/i18n/i18nKey-runtime.mjs` Proxy bridge (property→string) so Node runners/tests can consume keys without TS enum runtime; `.vscode/schemas/i18n.schema.json` exists (editor support — R4 hook).
5. **Locale-aware formatting**: `src/utils/locale-utils.ts` — `Intl.DateTimeFormat` with forced `calendar:"gregory", numberingSystem:"latn"`; `Intl.Locale` weekInfo for week start. **No pluralization helper** (UI keys use singular/plural key pairs, e.g. Firefly/Shirone `minuteCount`/`minutesCount`).
6. **Article language**: `.agents/skills/shirone-i18n/SKILL.md` 操作要点 — 「文章级语言用 frontmatter `lang` 覆盖站点默认语言」 (per-article UI-language rendering only; no translation grouping, no locale routes).
7. **Rules**: `src/i18n/AGENTS.md` — all 10 locale modules must carry every `I18nKey`; placeholder-name parity (`{date}`/`{days}`); no route data/counts in locale files; no second ad-hoc translation system.
8. **No content i18n**: no `[lang]`/`[locale]` page routes, no `astro.config` i18n key, no translation map util.

## Implication for R2

- The product's i18n foundation is a **UI dictionary + alias normalization + user overrides + Intl formatting** — exactly the "UI dictionary fallback" half of R2, already cleanly separated from (nonexistent) content translation.
- What R2 must add: locale registry (code/slug/label/hreflang/direction), translation identity, locale-scoped routing/outputs. Kirari (next file) is the in-family precedent.
- Matrix v2 mapping: **F-07 MATCH**; per-article `lang` relates to **F-38 pluginLanguageBadge** (MISMATCH default drift recorded in Matrix v2).
