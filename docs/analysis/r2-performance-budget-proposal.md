# R2 Wave 5 — Performance Budget Proposal (`Performance_Budget` Owner Decision Brief)

- **Work Package**: `B2-W5-PERF-PROPOSAL`
- **Target Branch**: `research/r2-perf-proposal` (allowlist: `docs/analysis/r2-performance-budget-proposal.md`)
- **Decision Unlocked**: **Performance_Budget** adjudication -> unblocks Wave 6 `B2-W6-SP11-BUDGET-GATE` (`r2/sp-11-budget-gate`)
- **Status**: `PROPOSED — AWAITING OWNER ADJUDICATION`
- **Grounded Evidence**:
  - `B2-W4-SP11`: `origin/r2/sp-11-poc` @ `742363bb0f30782b295f607db13b0b32912610bf` (`evidence/r2-sp-11/metrics.json`, `report.md`)
  - `B2-W4-SP07-BASE`: `origin/r2/sp-07-base-poc` @ `7def0058649c60c23dfeb89c0d790a8943ffff93` (`evidence/r2-sp-07-base/metrics.json`, `report.md`)
- **Frozen PoC Artifact Under Measurement**: `suntory-theme-0.0.0-poc.7.tgz` (`361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4`, `49,050 B`) from `origin/qualification/r2-qpkg-poc7@45aa07481ea0df21d04dd5ea98ef17d13d396f09`
- **Measurement Runtime**: Node `v24.22.3`, `astro@7.4.13`, `pagefind@1.6.0`, pinned `SUNTORY_BUILD_INSTANT=2026-01-01T00:00:00Z`, executed `2026-12-06T14:30:49.764Z`
- **Unit Convention**: `KB` denotes decimal kilobytes (`1,000 B`); exact byte counts and millisecond readings from `metrics.json` are preserved alongside every summary value.

---

## Executive Summary

Wave 4 (`B2-W4-SP11` and `B2-W4-SP07-BASE`) produced deterministic, reproducible empirical measurements for the frozen `suntory-theme-0.0.0-poc.7.tgz` package across both the **standard consumer** (`18` HTML pages, `37` pure-MPA files) and the **scale-300 multilingual consumer** (`OUT-0498-scale-300`: `300` posts = `200` `en` + `100` `ja` with `100` translation pairs + `1` standalone page, `343` HTML pages, `657` pure-MPA files).

Key empirical findings:
1. **Standard consumer builds are fast**: `4.41 s` (`4,410 ms`) pure MPA; `4.09 s` (`4,092 ms`) with Pagefind enabled (`95 ms` isolated `runPagefind`).
2. **Scale-300 clean builds are deterministic but currently ~112 s**: `112.72 s` (`112,721 ms`) Run 1 and `111.53 s` (`111,529 ms`) Run 2 (`Δ = -1,192 ms`), with `0 / 657` L1/L2/L3 diffs (`manifestSha256 = 8e942de478f54f2b4f588553783778d741c25c017821c448e6b50dc0f17158cf`) and `0` clock leaks. Pagefind adds only `391 ms` isolated indexing (`111.79 s` / `111,792 ms` total). The ~`112 s` pure-MPA cost (~`180–200 ms`/route) is driven by repeated `loadPosts()` collection loading per route in the disposable PoC — a clear L5 optimization target.
3. **Zero client JS/CSS bloat in pure MPA**: `0` non-Pagefind JS files (`0 B`), `0` executable `<script>` tags (`7` standard / `302` scale-300 non-executable JSON-LD blocks only), and `0` CSS files (`0 B`) in the minimal PoC shell. Final client JS/CSS budgets depend on **`ICR-OD-10`** (router selection) and L5 M3E UI styling.
4. **Compact HTML output**: Standard consumer HTML is `1.17 KB` (`1,165 B`) median / `1.76 KB` (`1,764 B`) max; Scale-300 HTML is `3.28 KB` (`3,277 B`) median / `3.44 KB` (`3,441 B`) p95 / `19.29 KB` (`19,290 B`) max.
5. **Sub-linear Pagefind bundle growth**: `645.29 KB` (`645,285 B`, `33` files) on standard (`16` indexed pages) vs. `865.20 KB` (`865,196 B`, `367` files) on scale-300 (`343` indexed pages) — a `+34.1%` (`+219,911 B`) bundle delta for `21.4x` more pages because Pagefind's fixed WASM/runtime core dominates small sites (~`672 B`/indexed page marginal growth).
6. **Clean automated a11y structural floor + 3 known PoC gaps (`RH-28`)**: `0` violations across all `361` HTML pages (`18` + `343`) on doctype, `<html lang>`, charset, viewport, `<title>`, `<header>`, `<nav>`, single `<main>`, single `<h1>`, heading hierarchy, and `<img alt>`. Three minimal-PoC gaps (`skip-link`, `<nav aria-label>`, `<footer>`) are explicitly logged for L5 closure, alongside the mandatory `RH-28` non-WCAG-completeness disclosure.

**Recommended Owner Adjudication**: **Option B (Balanced / CI-Resilient Ceilings)** — enforces hard, regression-catching numerical gates in W6 `B2-W6-SP11-BUDGET-GATE` without flaky GitHub Actions runner failures, cleanly separates W6 PoC gates from L5 productization targets, and binds router JS headroom explicitly to `ICR-OD-10`.

---

## 1. Traceable Measured Baseline Summary (Wave 4)

| Dimension | Metric | Standard Consumer (`SP-11`) | Scale-300 Consumer (`SP-07-BASE` / `SP-11`) | Source (`metrics.json`) |
|---|---|---:|---:|---|
| **1. Build Time** | Pure MPA wall-clock | `4,410 ms` (`4.41 s`) | Run 1: `112,721 ms` (`112.72 s`)<br>Run 2: `111,529 ms` (`111.53 s`) | `standardConsumer.pureMpa.wallMs`<br>`cleanBuilds.run{1,2}.wallMs` |
| **1. Build Time** | With Pagefind wall-clock | `4,092 ms` (`4.09 s`) | `111,792 ms` (`111.79 s`) | `*.withPagefind.wallMs` |
| **1. Build Time** | Isolated `runPagefind` | `95 ms` | `391 ms` | `*.withPagefind.isolatedRunPagefindMs` |
| **2. Determinism** | L1 / L2 / L3 parity | `37` files (`34,461 B`) | `657` files (`1,753,625 B`), `0 / 657` diffs, `0` clock leaks | `determinism.*`, `cleanBuilds.*` |
| **3. Client JS/CSS** | Non-Pagefind JS / Exec `<script>` | `0` files / `0 B` / `0` exec tags | `0` files / `0 B` / `0` exec tags | `*.nonPagefindJsBytes`, `execScriptTagCount` |
| **3. Client JS/CSS** | Emitted CSS | `0` files / `0 B` | `0` files / `0 B` | `*.cssFiles`, `*.cssBytes` |
| **4. HTML Size** | File count / total | `18` files / `23,904 B` | `343` files / `1,151,514 B` | `*.htmlStats.{count,totalBytes}` |
| **4. HTML Size** | Min / Median / Mean | `1,045 B` / `1,165 B` (`1.17 KB`) / `1,328 B` | `1,165 B` / `3,277 B` (`3.28 KB`) / `3,357 B` | `*.htmlStats.{min,median,mean}Bytes` |
| **4. HTML Size** | p95 / Max | `1,706 B` (`1.71 KB`) / `1,764 B` (`1.76 KB`) | `3,441 B` (`3.44 KB`) / `19,290 B` (`19.29 KB`) | `*.htmlStats.{p95,max}Bytes` |
| **5. Pagefind Bundle** | Bundle size / file count | `645,285 B` (`645.29 KB`) / `33` files | `865,196 B` (`865.20 KB`) / `367` files | `*.withPagefind.pagefind{Bytes,Files}` |
| **5. Pagefind Bundle** | Indexed pages (`en` / `ja`) | `16` (`10` / `6`), `2` ignored | `343` (`226` / `117`), `0` ignored | `*.withPagefind.indexedPages` |
| **6. A11y (`RH-28`)** | Core structural violations | `0` across `18` pages | `0` across `343` pages | `*.a11yStaticAudit.*` |
| **6. A11y (`RH-28`)** | Observed minimal-PoC gaps | `0/18` skip-link, `nav[aria-label]`, `footer` | `0/343` skip-link, `nav[aria-label]`, `footer` | `pagesWithSkipLink`, `navWithAriaLabel`, `pagesWithFooter` |

---

## 2. Dimension-by-Dimension Budget Analysis & Threshold Options

Each dimension proposes three calibrated options:
- **Option A (Strict / PoC-Tight)**: Minimal headroom (`~1.25x–1.5x`) to surface small regressions immediately; higher risk of CI-runner noise.
- **Option B (Balanced / CI-Resilient — Recommended)**: Calibrated headroom (`~1.5x–2.0x` on wall-clock timings, tight byte ceilings) suitable for automated W6 gating on `ubuntu-latest` while clearly separating W6 PoC gates from L5 product targets.
- **Option C (Permissive / Exploratory)**: Wide circuit-breaker ceilings (`~2.5x–3.0x`) for early L5 buildout; defers strict enforcement until L5 beta.

### Dimension 1: Standard Consumer Build Time

- **Baseline**: `4.41 s` (`4,410 ms`) pure MPA; `4.09 s` (`4,092 ms`) with Pagefind; `95 ms` isolated `runPagefind`.
- **Rationale**: Standard builds are dominated by Astro/Vite cold startup (~`3.5–4.0 s`), so wall-clock jitter on shared CI runners is typically `±1.5–2.5 s`. Isolated Pagefind indexing (`95 ms`) is highly stable.

| Metric | Measured Baseline | Option A (Strict) | Option B (Balanced — Recommended) | Option C (Permissive) |
|---|---:|---:|---:|---:|
| Pure MPA wall-clock | `4.41 s` (`4,410 ms`) | `<= 6.5 s` (`1.47x`) | **`<= 8.0 s` (`1.81x`)** | `<= 12.0 s` (`2.72x`) |
| With-Pagefind wall-clock | `4.09 s` (`4,092 ms`) | `<= 7.0 s` (`1.71x`) | **`<= 9.0 s` (`2.20x`)** | `<= 13.0 s` (`3.18x`) |
| Isolated `runPagefind` | `95 ms` | `<= 250 ms` (`2.63x`) | **`<= 400 ms` (`4.21x`)** | `<= 750 ms` (`7.89x`) |

### Dimension 2: Scale-300 Consumer Build Time & Determinism (`OUT-0498`)

- **Baseline**: `112.72 s` (`112,721 ms`) Run 1, `111.53 s` (`111,529 ms`) Run 2 pure MPA; `111.79 s` (`111,792 ms`) with Pagefind (`391 ms` isolated `runPagefind`); `0 / 657` L1/L2/L3 diffs; `0` clock leaks.
- **Architectural Context**: In `poc.7`, repeated `loadPosts()` calls per static route cause ~`180–200 ms`/route overhead (~`112 s` total). W6 `B2-W6-SP11-BUDGET-GATE` runs on `poc.7` (or `poc.9` after router binding) without a full L5 data-loader rewrite, so the **W6 PoC ceiling** must accommodate the current ~`112 s` baseline plus CI runner variance, while an explicit **L5 Product Target** locks in the post-memoization reduction.
- **Determinism Gate (Non-Negotiable across A / B / C)**: `0 / 657` L1/L2/L3 byte diffs and `0` clock leaks under pinned `SUNTORY_BUILD_INSTANT`.

| Metric | Measured Baseline | Option A (Strict) | Option B (Balanced — Recommended) | Option C (Permissive) |
|---|---:|---:|---:|---:|
| **W6 PoC** Pure MPA wall-clock | `111.53 s – 112.72 s` | `<= 140 s` (`1.24x`) | **`<= 165 s` (`1.46x`)** | `<= 210 s` (`1.86x`) |
| **W6 PoC** With-Pagefind wall-clock | `111.79 s` | `<= 145 s` (`1.30x`) | **`<= 170 s` (`1.52x`)** | `<= 215 s` (`1.92x`) |
| Isolated `runPagefind` (300 posts) | `391 ms` | `<= 750 ms` (`1.92x`) | **`<= 1,000 ms` (`2.56x`)** | `<= 2,000 ms` (`5.12x`) |
| **L5 Product Target** (post-memoization) | *(pending L5)* | `<= 20 s` | **`<= 30 s`** | `<= 60 s` |
| L1 / L2 / L3 Determinism | `0 / 657` diffs, `0` leaks | **`0` diffs, `0` leaks** | **`0` diffs, `0` leaks** | **`0` diffs, `0` leaks** |

### Dimension 3: Client JS & CSS Payload Budgets (Cross-Referenced to `ICR-OD-10`)

- **Baseline**: `0 B` non-Pagefind JS (`0` files, `0` executable `<script>` tags), `0 B` CSS (`0` files) on pure MPA `poc.7`.
- **Cross-Reference (`ICR-OD-10`)**: Final client-side JS and router-transition CSS payloads depend directly on the router architecture adjudicated in **`ICR-OD-10`** (`r2/c3-four-routers` @ `d72befbf`, `r2/brief-od10`). Under Suntory's **zero-extra-burden** rule, disabling optional routers/widgets must always return the initial route to `0 B` non-Pagefind JS and `0 B` PoC CSS. Pagefind assets are lazy-loaded on search interaction and budgeted under Dimension 5, never in the initial-route critical JS budget.
- **CSS Scope**: Pure MPA `poc.7` emits `0 B` CSS because the PoC shell is intentionally unstyled; non-MPA router variants in `origin/r2/c3-four-routers:evidence/r2-c3-routers/metrics.json` emit minimal router-transition CSS (`270 B` gz Swup, `274 B` gz Astro VT, `198 B` gz Hybrid VT; `0 B` Pure MPA). Separating the Pure MPA `0 B` invariant from a dedicated Router-Enabled CSS delta ensures `poc.9` is gated accurately when a non-MPA router is selected, while L5 introduces the M3E token + layout stylesheet budget.

| Metric | Measured Baseline | Option A (Strict) | Option B (Balanced — Recommended) | Option C (Permissive) |
|---|---:|---:|---:|---:|
| **Pure MPA** initial non-Pagefind JS | `0 B` (`0` exec tags) | **`0 B`** (hard invariant) | **`0 B`** (hard invariant) | **`0 B`** (hard invariant) |
| **Router-Enabled** JS delta *(per `ICR-OD-10`)* | `0 B` MPA; `4.91–7.64 KB` gz (C3) | `<= 10 KB` gz (router core) | **`<= 15 KB` gz** (router + transitions) | `<= 30 KB` gz |
| **Pure MPA W6 PoC** emitted CSS | `0 B` | **`0 B`** (hard invariant) | **`0 B`** (hard invariant) | **`0 B`** (hard invariant) |
| **Router-Enabled** CSS delta *(per `ICR-OD-10`)* | `0 B` MPA; `198–274 B` gz (C3) | `<= 0.5 KB` gz | **`<= 1.0 KB` gz** | `<= 2.0 KB` gz |
| **L5 Product** critical CSS (M3E UI) | *(pending L5)* | `<= 20 KB` gz | **`<= 35 KB` gz** | `<= 60 KB` gz |

> **Binding Coupling with `ICR-OD-10`**: If `ICR-OD-10` selects pure MPA, both Router-Enabled JS and CSS deltas collapse to `0 B`. If `ICR-OD-10` selects a CSS View Transitions or JS router (e.g., Hybrid VT, Astro `<ClientRouter />`, or Swup), the adjudicated `ICR-OD-10` variant's measured JS and CSS deltas (`origin/r2/c3-four-routers:evidence/r2-c3-routers/metrics.json`: JS `0 B` / `4,905 B` / `7,635 B` gz; CSS `198 B` / `274 B` / `270 B` gz) must satisfy the selected Option's Router-Enabled ceilings in W6 `poc.9` / `r2/sp-11-budget-gate`.

### Dimension 4: HTML Page Size Budgets (Uncompressed Emitted `.html`)

- **Baseline**:
  - Standard (`18` pages): median `1.17 KB` (`1,165 B`), p95 `1.71 KB` (`1,706 B`), max `1.76 KB` (`1,764 B`).
  - Scale-300 (`343` pages): median `3.28 KB` (`3,277 B`), p95 `3.44 KB` (`3,441 B`), max `19.29 KB` (`19,290 B` — scale-300 listing/archive surface).
- **Rationale**: Separating **W6 PoC ceilings** (tight around `poc.7` unstyled markup) from **L5 Product ceilings** (accounting for full M3E semantic shell, structured metadata, and realistic post bodies) prevents both false W6 failures and unguarded L5 DOM bloat.

| Metric | Measured Baseline | Option A (Strict) | Option B (Balanced — Recommended) | Option C (Permissive) |
|---|---:|---:|---:|---:|
| **W6 PoC** Standard median / max | `1.17 KB` / `1.76 KB` | `<= 1.75 KB` / `<= 2.50 KB` | **`<= 2.50 KB` / `<= 4.00 KB`** | `<= 4.00 KB` / `<= 8.00 KB` |
| **W6 PoC** Scale-300 median / p95 | `3.28 KB` / `3.44 KB` | `<= 4.50 KB` / `<= 5.00 KB` | **`<= 6.00 KB` / `<= 7.50 KB`** | `<= 10.00 KB` / `<= 12.00 KB` |
| **W6 PoC** Scale-300 max | `19.29 KB` (`19,290 B`) | `<= 25.00 KB` (`1.30x`) | **`<= 32.00 KB` (`1.66x`)** | `<= 50.00 KB` (`2.59x`) |
| **L5 Product** Post HTML median / max | *(pending L5)* | `<= 35 KB` / `<= 90 KB` | **`<= 50 KB` / `<= 150 KB`** | `<= 80 KB` / `<= 250 KB` |

### Dimension 5: Pagefind Index Bundle Budget (`dist/pagefind/**`)

- **Baseline**:
  - Standard (`16` indexed pages): `645.29 KB` (`645,285 B`, `33` files).
  - Scale-300 (`343` indexed pages): `865.20 KB` (`865,196 B`, `367` files).
- **Rationale**: Pagefind `1.6.0` ships a fixed WASM + runtime baseline (~`620 KB`), with marginal index growth of ~`672 B`/indexed page on the scale-300 fixture. Budgets must cover the fixed runtime plus deterministic shard growth without allowing accidental indexing of non-content/draft/ignored surfaces (`excludedByDataPagefindIgnore` remains verified).

| Metric | Measured Baseline | Option A (Strict) | Option B (Balanced — Recommended) | Option C (Permissive) |
|---|---:|---:|---:|---:|
| Standard total `pagefind/` bundle | `645.29 KB` (`645,285 B`) | `<= 750 KB` (`1.16x`) | **`<= 850 KB` (`1.32x`)** | `<= 1,100 KB` (`1.70x`) |
| Scale-300 total `pagefind/` bundle | `865.20 KB` (`865,196 B`) | `<= 1,050 KB` (`1.21x`) | **`<= 1,250 KB` (`1.44x`)** | `<= 1,750 KB` (`2.02x`) |
| Marginal growth (per indexed page) | `~0.67 KB/page` | `<= 1.0 KB/page` | **`<= 1.5 KB/page`** | `<= 3.0 KB/page` |

### Dimension 6: Accessibility Gate Criteria (`RH-28`)

- **Baseline**: `0` violations across `361` HTML pages (`18` standard + `343` scale-300) on all 14 core structural checks; `3` observed minimal-PoC gaps in `poc/shared-poc/theme/src/views/Base.astro`:
  1. Missing skip-to-main link (`href="#main..."`) — `0 / 361` pages.
  2. Missing `<nav aria-label="...">` — `0 / 361` pages.
  3. Missing `<footer>` landmark — `0 / 361` pages.
- **Mandatory `RH-28` Governance Clause (Applies to ALL Options)**:
  > Automated static HTML/DOM semantic verification (and automated Playwright/axe-core checks in L5) constitutes a **mandatory zero-violation floor** across all impact levels (matching `rules/a11y.md`), **not** full WCAG 2.1/2.2 conformance. Manual WCAG 2.1/2.2 AA verification (keyboard navigation, focus-order restoration across route transitions, screen-reader announcement, visual contrast, and `prefers-reduced-motion`) remains a required release sign-off gate before L5 production shipment.

| Criterion | Option A (Strict) | Option B (Balanced — Recommended) | Option C (Permissive) |
|---|---|---|---|
| Core automated structural checks (14 checks) | **`0` violations** (blocking in W6 & L5) | **`0` violations** (blocking in W6 & L5) | **`0` violations** (blocking in W6 & L5) |
| 3 minimal-PoC gaps (`skip-link`, `nav[aria-label]`, `footer`) | Blocking in W6 (requires `poc/shared-poc/theme/src/views/Base.astro` patch in `poc.9`) | **Documented PoC waiver in W6; hard blocking gate in L5 product** | Documented PoC waiver in W6; tracked as L5 backlog (blocking before L5 RC/GA) |
| L5 automated axe-core (L5 product-branch test suite `tests/site/a11y.spec.ts`) | **`0` violations** (all impact levels, per `rules/a11y.md`) | **`0` violations** (all impact levels, per `rules/a11y.md`) | **`0` violations** (all impact levels, per `rules/a11y.md`) |
| `RH-28` Manual WCAG 2.1/2.2 AA Audit | Mandatory prior to L5 GA | **Mandatory prior to L5 GA** | Mandatory prior to L5 GA |

---

## 3. Side-by-Side Decision Matrix (Owner Adjudication)

| # | Budget Domain | Measured Baseline (`poc.7`) | Option A (Strict) | Option B (Balanced — Recommended) | Option C (Permissive) |
|---|---|---|---|---|---|
| **1** | Std Build (Pure MPA / +Pagefind / `runPagefind`) | `4.41 s` / `4.09 s` / `95 ms` | `<= 6.5 s` / `<= 7.0 s` / `<= 250 ms` | **`<= 8.0 s` / `<= 9.0 s` / `<= 400 ms`** | `<= 12.0 s` / `<= 13.0 s` / `<= 750 ms` |
| **2** | Scale-300 Build (W6 PoC MPA / +PF / `runPagefind` / L5 target) | `111.5–112.7 s` / `111.8 s` / `391 ms` / *(n/a)* | `<= 140 s` / `<= 145 s` / `<= 750 ms` / `<= 20 s` | **`<= 165 s` / `<= 170 s` / `<= 1,000 ms` / `<= 30 s`** | `<= 210 s` / `<= 215 s` / `<= 2,000 ms` / `<= 60 s` |
| **2b** | Scale-300 Determinism | `0 / 657` diffs, `0` leaks | `0` diffs, `0` leaks | **`0` diffs, `0` leaks** | `0` diffs, `0` leaks |
| **3** | Client Payload (Pure MPA JS/CSS; Router JS/CSS `ICR-OD-10`; L5 CSS) | `0 B`/`0 B`; C3 `0–7.64 KB`/`0–274 B` gz; *(L5)* | `0 B`/`0 B`; `<= 10 KB`/`<= 0.5 KB` gz; `<= 20 KB` gz | **`0 B`/`0 B`; `<= 15 KB`/`<= 1.0 KB` gz; `<= 35 KB` gz** | `0 B`/`0 B`; `<= 30 KB`/`<= 2.0 KB` gz; `<= 60 KB` gz |
| **4** | HTML Size (W6 Std med/max; Scale-300 med/p95/max) | `1.17`/`1.76 KB`; `3.28`/`3.44`/`19.29 KB` | `1.75`/`2.50 KB`; `4.50`/`5.00`/`25.00 KB` | **`2.50`/`4.00 KB`; `6.00`/`7.50`/`32.00 KB`** | `4.00`/`8.00 KB`; `10.0`/`12.0`/`50.0 KB` |
| **5** | Pagefind Bundle (Std / Scale-300) | `645.29 KB` / `865.20 KB` | `<= 750 KB` / `<= 1,050 KB` | **`<= 850 KB` / `<= 1,250 KB`** | `<= 1,100 KB` / `<= 1,750 KB` |
| **6** | Accessibility (`RH-28`) | `0` core violations; `3` PoC gaps | `0` core & L5 axe violations + fix 3 PoC gaps in W6 + manual WCAG | **`0` core & L5 axe violations + waive 3 PoC gaps in W6, block in L5 + manual WCAG** | `0` core & L5 axe violations + waive 3 PoC gaps in W6, L5 backlog (block RC/GA) + manual WCAG |

---

## 4. Recommendation & Handoff to Wave 6 (`B2-W6-SP11-BUDGET-GATE`)

**Recommended Choice**: **Adopt Option B (Balanced / CI-Resilient Ceilings)** in full.

1. **Why Option B over Option A**: Shared CI runners (`ubuntu-latest`) routinely exhibit `15–35%` wall-clock variance on single-core-bound Vite/Astro builds; Option A's `1.24x` scale-300 ceiling (`140 s` over `112.7 s`) risks flaky gate failures without any code regression. Option B (`165 s` W6 ceiling, `30 s` L5 target) absorbs runner noise while still failing immediately on algorithmic regressions, and avoids forcing non-router markup churn (`poc/shared-poc/theme/src/views/Base.astro` landmarks) into the frozen PoC before L5.
2. **Why Option B over Option C**: Option C's `2.5x–3.0x` ceilings are too loose to catch unintended JS leakage, Pagefind misconfiguration, or duplicate collection hydration during W6 `poc.9` router integration.
3. **Downstream W6 Verification Contract (`r2/sp-11-budget-gate`)**:
   - Once the Owner records the adjudicated Option (A, B, C, or per-row overrides), `B2-W6-SP11-BUDGET-GATE` will encode the approved thresholds as machine-checked assertions against `evidence/r2-sp-11-budget-gate/metrics.json`, verify `ICR-OD-10` router payload compliance, and carry forward the `RH-28` disclosure and the 3 L5 landmark/skip-link closure obligations.

### Owner Sign-Off Block

- **Selected Option**: `[ ] Option A (Strict)` / `[ ] Option B (Balanced — Recommended)` / `[ ] Option C (Permissive)` / `[ ] Custom per-row override`
- **Notes / Overrides**: *(Owner to record upon adjudication)*
