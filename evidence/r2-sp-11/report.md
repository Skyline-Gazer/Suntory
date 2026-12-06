# R2 Wave 4 — SP-11 Performance, Payload & Accessibility Evidence Report (`poc.7`)

- **Work Package**: `B2-W4-SP11`
- **Target Branch**: `r2/sp-11-poc` (allowlist: `evidence/r2-sp-11/**`)
- **Executed At (UTC)**: `2026-12-06T14:30:49.764Z`
- **Runtime**: Node `v24.22.3`, `astro@7.4.13`, `pagefind@1.6.0`
- **Frozen Package**: `suntory-theme-0.0.0-poc.7.tgz` (`361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4`, `49050` bytes) from `origin/qualification/r2-qpkg-poc7@45aa07481ea0df21d04dd5ea98ef17d13d396f09`
- **Pinned Build Instant**: `SUNTORY_BUILD_INSTANT=2026-01-01T00:00:00Z`
- **Performance Budget Adjudication**: `NOT_YET_ADJUDICATED` (raw W4 measurements feed W5 `B2-W5-PERF-PROPOSAL` and W6 `r2/sp-11-budget-gate`; no numerical thresholds adjudicated here)
- **Accessibility Scope Disclosure (`RH-28`)**: Automated static HTML/DOM semantic checks verified below do **not** constitute full WCAG 2.1/2.2 conformance (manual keyboard navigation, screen-reader announcement, focus-order, and color-contrast verification remain required on the full UI).

## 1. Build Performance & Pagefind Indexing (`OUT-0398`, `OUT-0498`, `RH-01`)

Both consumer fixtures were installed in isolated `/tmp` directories with `suntory-theme-0.0.0-poc.7.tgz` + `astro@7.4.13` + `pagefind@1.6.0` and reconciled to E-R2-002 explicit `id:` frontmatter.

| Scenario | Clean Build Wall Time | Isolated `runPagefind` | Dist Files | Total Dist Bytes | `_pagefind/` Files | `_pagefind/` Bytes | Indexed Pages (`en` / `ja`) |
|---|---:|---:|---:|---:|---:|---:|---|
| Standard consumer (pure MPA, no Pagefind) | `4410 ms` | — | `37` | `34,461 B` | `0` | `0 B` | — |
| Standard consumer + `pagefind@1.6.0` | `4092 ms` | `95 ms` | `70` | `679,746 B` | `33` | `645,285 B` | `16` (`en: 10`, `ja: 6`) |
| Scale-300 consumer (pure MPA, no Pagefind) | `112721 ms` (Run 1) / `111529 ms` (Run 2) | — | `657` | `1,753,625 B` | `0` | `0 B` | — |
| Scale-300 consumer + `pagefind@1.6.0` | `111792 ms` | `391 ms` | `1,024` | `2,618,821 B` | `367` | `865,196 B` | `343` (`en: 226`, `ja: 117`) |

### Pagefind Exclusion & Multilingual Integrity (`OUT-0398`, `RH-01`)
- **Standard consumer**: `18` HTML pages emitted; `2` carry `data-pagefind-ignore` (`noindex`, `unlisted`), while `private`/`draft`/`scheduled`/`expired` are omitted from production HTML. Pagefind indexed `16` pages (`10` `en` + `6` `ja`), confirming `18 - 2 = 16` exact exclusion.
- **Scale-300 consumer**: `343` public HTML pages emitted (`0` `data-pagefind-ignore`); Pagefind indexed all `343` pages (`226` `en` + `117` `ja`) with both English (`wasm: "en"`) and Japanese (`ja`) language shards and `.pagefind-published-manifest.json`.
- **Pagefind indexing overhead**: Isolated `runPagefind` completed in `95 ms` (standard) and `391 ms` (scale-300) — under `0.4%` of the scale-300 Astro build wall-clock time (`~112 s`).

## 2. HTML, JS & CSS Payload Measurements (Zero Client JS on Pure MPA `poc.7`)

| Metric | Standard Consumer (Pure MPA) | Scale-300 Consumer (Pure MPA) |
|---|---:|---:|
| HTML pages | `18` (`23,904 B` total) | `343` (`1,151,514 B` total) |
| HTML page size (min / median / mean / p95 / max) | `1,045` / `1,165` / `1,328` / `1,706` / `1,764 B` | `1,165` / `3,277` / `3,357` / `3,441` / `19,290 B` |
| Non-Pagefind `.js`/`.mjs` files | **`0` (`0 B`)** | **`0` (`0 B`)** |
| Executable `<script>` tags in HTML | **`0`** | **`0`** |
| Non-executable JSON-LD `<script type="application/ld+json">` | `7` | `302` |
| Non-Pagefind `.css` files | **`0` (`0 B`)** | **`0` (`0 B`)** |
| Pagefind optional client bundle (when `pagefind: true`) | `6` `.js` (`459,854 B`), `3` `.css` (`63,899 B`), index shards (`121,532 B`) | `6` `.js` (`459,854 B`), `3` `.css` (`63,899 B`), index shards (`341,443 B`) |

- Pure MPA `poc.7` ships **zero** executable client JavaScript (`0` `.js`/`.mjs` files, `0` executable `<script>` tags) and **zero** CSS bundles when Pagefind is disabled, satisfying the zero-extra-burden baseline.

## 3. Automated HTML Semantic & Accessibility Audit (`RH-28` Disclosed)

Every generated HTML page on both consumers (`18` standard + `343` scale-300 = `361` HTML pages total) was inspected statically:

| Check | Standard (`18` pages) | Scale-300 (`343` pages) | Status / Finding |
|---|---:|---:|---|
| `<!doctype html>` present | `18 / 18` (`0` missing) | `343 / 343` (`0` missing) | **PASS** |
| `<html lang="...">` present & matches locale (`en`/`ja`) | `18 / 18` (`0` missing, `0` wrong) | `343 / 343` (`0` missing, `0` wrong) | **PASS** |
| `<meta charset="utf-8">` & viewport meta present | `18 / 18` | `343 / 343` | **PASS** |
| Non-empty `<title>` present | `18 / 18` | `343 / 343` | **PASS** |
| `<header>`, `<nav>`, and single `<main>` landmark | `18 / 18` (`0` missing, `0` multiple `<main>`) | `343 / 343` (`0` missing, `0` multiple `<main>`) | **PASS** |
| Single `<h1>` & no heading-level skips (`h1`->`h3`, etc.) | `18 / 18` (`0` skips) | `343 / 343` (`0` skips) | **PASS** |
| `<img>` without `alt` attribute | `0` | `0` | **PASS** |
| Skip-to-main link (`href="#main..."`) present | `0 / 18` | `0 / 343` | **OBSERVED GAP** (minimal PoC `Base.astro` omits skip link; track for full UI) |
| `<nav aria-label="...">` & `<footer>` landmark present | `0 / 18` | `0 / 343` | **OBSERVED GAP** (minimal PoC `Base.astro` omits `aria-label` on `<nav>` and `<footer>`) |

> **RH-28 Disclosure**: Automated static HTML/DOM semantic verification checks structural prerequisites only and **does not** establish full WCAG 2.1/2.2 conformance. Manual keyboard, screen-reader, focus-management, and visual contrast audits remain mandatory before production accessibility sign-off.

## 4. Adjudication Status

- **`BUDGET_ADJUDICATION = NOT_YET_ADJUDICATED`**: Per Wave 4 governance, numerical performance budget thresholds are intentionally **not** adjudicated in SP-11; these empirical measurements feed Wave 5 `B2-W5-PERF-PROPOSAL` (`research/r2-perf-proposal`) and Wave 6 `r2/sp-11-budget-gate`.
