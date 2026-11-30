# Static audit — canonical product i18n (CORRECTED, R2 closeout D1)

**Correction over v1 report**: v1 audited markd3ng/Suntory `main` `923da07e` / Shirone `2a91f325` and presented them as the product baseline. Those trees are **historical reuse sources only**. The canonical frozen product baseline is **Skyline-Gazer/Suntory `9df2a1a` (`main`, G1-frozen, = Matrix v2 code base)**.

## Canonical 9df2a1a i18n facts (VERIFIED_STATIC)

1. **Inventory** (git ls-tree): `src/i18n/{i18nKey.ts, translation.ts}`, `src/i18n/languages/{en,es,ja,ko,ru,zh_CN,zh_TW}.ts` (7 UI locales), `src/utils/navbar-i18n.ts`, `src/utils/language-utils.ts`. No `locale-utils.ts`, no `i18nKey-runtime.*`, no `.vscode/schemas/i18n.schema.json`.
2. **Blob-identical to upstream Firefly `5de25c40`** for every checked file: `src/i18n/i18nKey.ts`, `src/i18n/translation.ts`, `src/i18n/languages/en.ts`, `src/i18n/languages/zh_CN.ts`, `src/utils/navbar-i18n.ts` (git blob SHA equality). Canonical inherits Firefly's UI dictionary unchanged.
3. **zh_CN fallback present** (`9df2a1a:src/i18n/translation.ts:42-50`, symbol `i18n`): missing/empty value in any non-zh_cn language returns `zh_CN[key]` — silent cross-language UI mixing — before falling to `defaultTranslation[key]` (en). Comment verbatim: 「如果当前语言没有翻译（或为空），则使用中文作为备选」.
4. **No user-override layer**: no `i18nConfig`, no `withUserConfig` anywhere in `src/config`/`src/types` (grep zero matches). UI copy is not user-configurable.
5. **Single-language site**: `src/config/siteConfig.ts:361` `lang: SITE_LANG` (one language for the whole site, F-07 anchor). No `[lang]`/`[locale]` routes (grep `src/pages` zero matches). `astro.config.mjs` references i18n only for expressiveCode button copy (`:45-46,264-267`) — **no `i18n` config key**.
6. **No Astro native i18n, no content multilingualization**: zero locale-prefixed routing, zero translation identity, zero per-locale outputs. Canonical i18n = UI dictionary only.

## Corrected capability classification

| Capability | Canonical 9df2a1a | Shirone 2a91f325 / old main 923da07e | Kirari | Classification for the contract |
|---|---|---|---|---|
| UI dictionary (7 locales, alias map) | PRESENT | 10 locales | 11 codes | Canonical baseline (F-07) |
| zh_CN silent UI fallback | **PRESENT (defect candidate)** | removed | n/a | FIX candidate (backlog item, not executed in R2) |
| User UI-copy override config | ABSENT | PRESENT (`i18nConfig` + `withUserConfig`) | — | ADOPT candidate from Shirone (needs R3 config-domain decision) |
| Type-checked key sync / VS Code schema / runtime key bridge | ABSENT | PRESENT | — | ADOPT candidate from Shirone (R4 hooks) |
| Intl date/week formatting (gregory/latn) | ABSENT | PRESENT (`locale-utils.ts`) | — | ADOPT candidate from Shirone |
| Article-level `lang` frontmatter | ABSENT | PRESENT (UI-language override only) | content language | ADOPT candidate (semantic: Kirari's is content-level) |
| Locale registry (code/slug/label/hreflang/direction/weight) | ABSENT | ABSENT | PRESENT | ADOPT/ADAPT candidate from Kirari |
| Translation identity (translationKey > neutral ID) | ABSENT | ABSENT | PRESENT | ADOPT/ADAPT candidate from Kirari |
| Manual `[locale]` routing + per-locale aggregates + collision throw | ABSENT | ABSENT | PRESENT | ADOPT/ADAPT candidate from Kirari |

All "ADOPT/ADAPT candidate" rows are **proposals requiring Owner approval** (frozen constraints); none is present capability. The v1 report's RETAIN judgment for "UI 字典+覆盖（Shirone 已有）" was wrong for the canonical baseline and is superseded: canonical RETAIN covers only the 7-locale dictionary mechanism; everything else in the table above is a candidate.

## Provenance note

markd3ng/Suntory `main` `923da07e` and Shirone `2a91f325` trees remain valid evidence **as candidate sources** (`static/shirone-suntory-i18n-audit.md` retained for that purpose, retitled). They are not the product baseline and no canonical-capability claim may cite them.
