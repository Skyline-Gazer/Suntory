# R2 Wave 6 — SP-11 Performance Budget Gate Adjudication (`poc.9`)

- **Work Package**: `B2-W6-SP11-BUDGET-GATE`
- **Target Branch**: `r2/sp-11-budget-gate` (allowlist: `evidence/r2-sp-11-budget-gate/**`)
- **Executed At (UTC)**: `2026-12-07T01:37:22.763Z`
- **Frozen Package Under Gate**: `suntory-theme-0.0.0-poc.9.tgz` (`sha256: 896ed2d009e50f25c33ca9bdc7b755914387d0804d1331c17ac9912d93fd8410`, `49,225 B`) from `origin/r2/sp-11-budget-gate@3214be0fcd7aa41e45fd066c8ee174c625e1d622`
- **Frozen Budget Authority**: `Performance_Budget = B` (`PR #83 @ fa4716372dbdd7a44fa3428177d77025f21fb69f`, `docs/analysis/r2-performance-budget-proposal.md`) + Owner L4 Ruling `#15#issuecomment-7468573713` (`ICR-OD-10 = D`, mandatory `0 B` router JS, `<= 1.0 KB` gzip router CSS delta)
- **Unit Convention**: Decimal kilobytes (`1 KB = 1,000 B`) matching `PR #83`; exact raw byte counts and millisecond measurements are preserved alongside every summary value.
- **No Measure-Only Waivers**: Every frozen Option B numerical ceiling is adjudicated directly (`PASS` / `FAIL`) against measured output.
- **`BUDGET_ADJUDICATION`**: **`PASS`** (19 / 19 numerical & structural gate checks passed)

---

## 1. Pinned Environment, Fixtures & Measurement Methodology

| Field | Value |
|---|---|
| **Runner Class** | `local-devbox-linux-x64` (distinct from shared 2–4 vCPU GitHub Actions `ubuntu-latest` runners; Option B wall-clock headroom accounts for CI runner variance) |
| **CPU / Cores** | Intel(R) Xeon(R) Silver 4110 CPU @ 2.10GHz (`8` vCPUs) |
| **Memory** | `31 GiB` total (`33,649,463,296 B`), `~18.0 GiB` free at start (`19,309,142,016 B`) |
| **OS / Kernel** | Linux `7.0.0-44-generic` (`x64`, Ubuntu) |
| **Runtime & Pinned Deps** | Node `v24.22.3`, npm `11.19.1`, `astro@7.4.13`, `pagefind@1.6.0`, `suntory-theme@0.0.0-poc.9` |
| **Pinned Build Instant** | `SUNTORY_BUILD_INSTANT=2026-01-01T00:00:00Z` |
| **Cold Build Discipline** | Isolated `/tmp/sp11-budget-gate-poc9` install (`--cache` isolated); `.astro/` and `dist/` removed before **every** build invocation (strict clean cold builds, zero warm-cache reuse) |
| **Standard Consumer Fixture** | Copy of `poc/shared-poc/consumer` reconciled to E-R2-002 explicit `id:` frontmatter (`11` posts across `en`/`ja` + visibility states, `1` page `about.md`, `archive.pageSize: 2`, `feeds.limit: 20` -> `18` HTML pages, `37` MPA+CSS-VT files) |
| **Scale-300 Consumer Fixture** | `OUT-0498-scale-300`: `300` posts (`200 en` + `100 ja`, `100` `translationKey` pairs, CJK + headings + lists + fenced code blocks, explicit `id:` per E-R2-002), `1` standalone page (`about.md`, `id: about`), `archive.pageSize: 10`, `feeds.limit: 20` -> `339` HTML pages, `652` MPA+CSS-VT files |
| **Host Contention (`loadavg`)** | Recorded before/after each build: Std MPA `2.08 -> 2.07`; Std +PF `2.07 -> 2.07`; Scale-300 Run 1 `2.07 -> 2.80`; Scale-300 Run 2 `2.80 -> 3.13`; Scale-300 +PF `3.13 -> 3.09` (low-to-moderate load on 8 vCPUs, `< 40%` saturation) |

---

## 2. Full Ceiling-vs-Measured Adjudication Table (`Performance_Budget = B`)

### 2.1 W6 PoC Gate Ceilings (Blocking — Adjudicated Now)

| # | Gate Check | Frozen Option B Ceiling | Measured (`poc.9`) | Margin / Headroom | Verdict |
|---|---|---:|---:|---:|---|
| 1 | Standard build time (MPA + CSS VT) | `<= 8.0 s` (`8,000 ms`) | **`3.01 s`** (`3,009 ms`) | `2.66x` under | **PASS** |
| 2 | Standard build time (+Pagefind) | `<= 9.0 s` (`9,000 ms`) | **`2.82 s`** (`2,817 ms`) | `3.19x` under | **PASS** |
| 3 | Standard isolated `runPagefind` | `<= 400 ms` | **`85 ms`** | `4.71x` under | **PASS** |
| 4 | Standard Pagefind index (`_pagefind/`) | `<= 850 KB` (`850,000 B`) | **`645.29 KB`** (`645,285 B`, `33` files) | `204.72 KB` spare | **PASS** |
| 5 | Standard HTML median size | `<= 2.50 KB` (`2,500 B`) | **`1.55 KB`** (`1,549 B`) | `951 B` spare | **PASS** |
| 6 | Standard HTML max size | `<= 4.00 KB` (`4,000 B`) | **`2.07 KB`** (`2,072 B`) | `1,928 B` spare | **PASS** |
| 7 | Scale-300 clean cold Run 1 (MPA + CSS VT) | `<= 165 s` (`165,000 ms`) | **`111.67 s`** (`111,671 ms`) | `53.33 s` spare | **PASS** |
| 8 | Scale-300 clean cold Run 2 (MPA + CSS VT) | `<= 165 s` (`165,000 ms`) | **`108.96 s`** (`108,955 ms`) | `56.05 s` spare | **PASS** |
| 9 | Scale-300 build time (+Pagefind) | `<= 170 s` (`170,000 ms`) | **`110.13 s`** (`110,131 ms`) | `59.87 s` spare | **PASS** |
| 10 | Scale-300 isolated `runPagefind` | `<= 1,000 ms` | **`285 ms`** | `3.51x` under | **PASS** |
| 11 | Scale-300 Pagefind index (`_pagefind/`) | `<= 1,250 KB` (`1,250,000 B`) | **`795.56 KB`** (`795,561 B`, `359` files) | `454.44 KB` spare | **PASS** |
| 12 | Pagefind marginal growth per indexed page | `<= 1.5 KB/page` (`1,500 B/page`) | **`0.47 KB/page`** (`465 B/page`) | `3.23x` under | **PASS** |
| 13 | Scale-300 L1/L2/L3 Determinism | **`0` diffs, `0` clock leaks** | **`0` L1 / `0` L2 / `0 / 652` L3 diffs** | Exact match | **PASS** |
| 14 | Scale-300 HTML median size | `<= 6.00 KB` (`6,000 B`) | **`2.96 KB`** (`2,957 B`) | `3,043 B` spare | **PASS** |
| 15 | Scale-300 HTML p95 size | `<= 7.50 KB` (`7,500 B`) | **`3.14 KB`** (`3,141 B`) | `4,359 B` spare | **PASS** |
| 16 | Scale-300 HTML max size | `<= 32.00 KB` (`32,000 B`) | **`13.20 KB`** (`13,198 B`) | `18,802 B` spare | **PASS** |
| 17 | Mandatory Router JS (`ICR-OD-10 = D`) | **`0 B` (`0` files, `0` exec `<script>`)** | **`0 B`** (`0` files, `0` exec tags / `357` HTML pages) | Hard invariant | **PASS** |
| 18 | Router CSS delta gzip (`ICR-OD-10 = D`) | **`<= 1.0 KB` gz** (`1,000 B` gz) | **`152 B` gz** (`293 B` raw emitted; `Base.astro` source `456 B` raw / `179 B` gz) | `6.58x` under | **PASS** |
| 19 | Accessibility Core Floor (`RH-28`, 14 checks) | **`0` violations** across all HTML | **`0` violations** across `357 / 357` HTML pages | Exact match | **PASS** |

### 2.2 Distinction: W6 PoC Gate Ceilings vs. L5 Product Targets

Per `PR #83` (`Performance_Budget = B`), W6 PoC gates validate the frozen disposable `poc.9` architecture without forcing premature L5 product rewrites. The following **L5 Product Targets** remain binding for L5 productization and are **not** satisfied merely by passing W6 PoC gates:

| Domain | W6 PoC Gate (`poc.9` — Passed) | L5 Product Target (Future Blocking Gate) |
|---|---|---|
| Scale-300 clean build time | `<= 165 s` (measured `108.96–111.67 s`, repeated `loadPosts()` in PoC) | **`<= 30 s`** (post-memoization data loader) |
| Critical CSS | Router CSS delta `<= 1.0 KB` gz (measured `152 B` gz) | **`<= 35 KB` gz** (full M3E design-token + layout CSS) |
| Post HTML size | Std `<= 2.50 / 4.00 KB`; Scale-300 `<= 6.00 / 32.00 KB` | **`<= 50 KB` median / `<= 150 KB` max** |
| Automated Accessibility | `0` violations on 14 static structural checks; 3 PoC gaps waived | **`0` axe-core violations** (all impact levels, `tests/site/a11y.spec.ts`) + **close all 3 `Base.astro` PoC gaps** |
| Manual Accessibility (`RH-28`) | Disclosed | **Mandatory manual WCAG 2.1/2.2 AA audit prior to L5 GA** |

---

## 3. Determinism, Router JS/CSS & Pagefind Integrity

### 3.1 Scale-300 L1 / L2 / L3 Determinism (`OUT-0498`)
- **Run 1 (`111,671 ms`) vs. Run 2 (`108,955 ms`)** (`Δ = -2,716 ms`):
  - **L1 (path-set parity)**: `652` sorted relative paths in both runs (`0` path diffs).
  - **L2 (clock isolation)**: `0` wall-clock date leaks across all text/markup surfaces under `SUNTORY_BUILD_INSTANT=2026-01-01T00:00:00Z`.
  - **L3 (byte-for-byte SHA-256)**: `652 / 652` identical files (`0` byte diffs); combined manifest SHA-256 = `e45691f0a10780ef73c398f7b33ca80aefca76d1fc96529361a8bb5868560032`.

### 3.2 Mandatory `0 B` Router JS & `152 B` gz CSS View Transitions (`ICR-OD-10 = D`)
- **Router JS**: `0` non-Pagefind `.js`/`.mjs` files (`0 B`) in both Standard and Scale-300 builds; `0` executable `<script>` tags across all `357` HTML pages (`18` std + `339` scale-300). Only non-executable JSON-LD `<script type="application/ld+json">` metadata blocks are emitted (`7` std / `302` scale-300).
- **Router CSS**: Astro compiles and inlines `Base.astro`'s `<style is:global>` block (`293 B` raw / **`152 B` gzip**; `0` external `.css` files; `Base.astro` source block `456 B` raw / `179 B` gzip) into `18 / 18` standard and `339 / 339` scale-300 HTML pages (`357 / 357`). Every page contains both `@view-transition { navigation: auto; }` and `@media (prefers-reduced-motion: reduce) { @view-transition { navigation: none; } }`.

### 3.3 Pagefind Exclusion & Multilingual Sharding (`OUT-0398`, `RH-01`)
- **Standard consumer**: `18` HTML pages emitted; `2` carry `data-pagefind-ignore` (`noindex`, `unlisted`); Pagefind `1.6.0` indexed exactly `16` pages (`10 en` + `6 ja`) in `85 ms` (`645,285 B` across `33` files).
- **Scale-300 consumer**: `339` public HTML pages emitted (`0` `data-pagefind-ignore`); Pagefind `1.6.0` indexed all `339` pages (`225 en` + `114 ja`) in `285 ms` (`795,561 B` across `359` files), a marginal growth of `465 B/indexed page` (`<= 1,500 B/page`).

---

## 4. Accessibility Gate (`RH-28`) & L5 Product Blockers

All `357` generated HTML pages (`18` standard + `339` scale-300) were verified against all **14 core structural accessibility checks**:

| # | Core Structural Check | Standard (`18` pages) | Scale-300 (`339` pages) | Verdict |
|---|---|---:|---:|---|
| 1 | `<!doctype html>` present | `0` missing | `0` missing | **PASS** |
| 2 | `<html lang="...">` present | `0` missing | `0` missing | **PASS** |
| 3 | `<html lang="...">` matches route locale (`en`/`ja`) | `0` wrong | `0` wrong | **PASS** |
| 4 | `<meta charset="utf-8">` present | `0` missing | `0` missing | **PASS** |
| 5 | `<meta name="viewport" ...>` present | `0` missing | `0` missing | **PASS** |
| 6 | Non-empty `<title>` present | `0` missing | `0` missing | **PASS** |
| 7 | `<header>` landmark present | `0` missing | `0` missing | **PASS** |
| 8 | `<nav>` landmark present | `0` missing | `0` missing | **PASS** |
| 9 | `<main>` landmark present | `0` missing | `0` missing | **PASS** |
| 10 | Single `<main>` landmark (`<= 1`) | `0` multiple | `0` multiple | **PASS** |
| 11 | `<h1>` heading present | `0` missing | `0` missing | **PASS** |
| 12 | Single `<h1>` heading (`<= 1`) | `0` multiple | `0` multiple | **PASS** |
| 13 | No heading-level skips (`h1`->`h3`, etc.) | `0` skips | `0` skips | **PASS** |
| 14 | No `<img>` missing `alt` attribute | `0` missing | `0` missing | **PASS** |

### 4.1 Three Minimal-PoC Gaps in `Base.astro` (Hard L5 Product Blockers)

The following `3` structural landmarks/controls are absent from the frozen minimal PoC `package/src/views/Base.astro` (`0 / 357` pages). Per `Performance_Budget = B` (`PR #83 @ fa471637`), they are **waived for W6 PoC only** and recorded as **hard L5 product blockers**:

1. **Skip-to-main link (`<a href="#main...">`)**: `0 / 357` pages — **HARD L5 PRODUCT BLOCKER**.
2. **Accessible navigation label (`<nav aria-label="...">`)**: `0 / 357` pages — **HARD L5 PRODUCT BLOCKER**.
3. **Footer landmark (`<footer>`)**: `0 / 357` pages — **HARD L5 PRODUCT BLOCKER**.

### 4.2 Mandatory `RH-28` Non-WCAG-Completeness Disclosure

> **RH-28 Governance Disclosure**: Automated static HTML/DOM semantic verification (and future automated Playwright/axe-core checks in L5) constitutes a **mandatory zero-violation floor only** and does **not** establish full WCAG 2.1/2.2 conformance. Manual WCAG 2.1/2.2 AA verification — covering keyboard navigation, focus-order restoration across route transitions, screen-reader announcement, visual contrast, and `prefers-reduced-motion` behavior — remains a **mandatory pre-GA release sign-off gate** before L5 production shipment.

---

## 5. Final Adjudication

- **`BUDGET_ADJUDICATION = PASS`**
- All `19` frozen `Performance_Budget = B` numerical ceilings and `ICR-OD-10 = D` router invariants (`0 B` router JS, `152 B` gz `<= 1.0 KB` gz router CSS delta) + `RH-28` core structural checks passed cleanly on frozen `suntory-theme-0.0.0-poc.9.tgz`.
