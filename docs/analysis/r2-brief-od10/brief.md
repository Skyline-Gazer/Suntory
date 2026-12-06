# ICR-OD-10 Owner Decision Brief — Navigation & Client Router Architecture

## 1. Metadata & Evidence Provenance

| Field | Value |
|---|---|
| **Work Package** | `B2-W5-OD10-BRIEF` (`r2/brief-od10`) |
| **Decision ID** | `ICR-OD-10` — Navigation & Client Router Architecture |
| **Status** | Ready for Owner Ruling |
| **Frozen Candidate Tarball** | `suntory-theme-0.0.0-poc.7.tgz` (`49,050` bytes) |
| **Tarball SHA-256** | `361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4` |
| **Qualification Lineage** | `origin/qualification/r2-qpkg-poc7@45aa07481ea0df21d04dd5ea98ef17d13d396f09` |
| **Runtime & Probe Stack** | Node `v24.22.3`, npm `11.19.1`, Astro `7.4.13`, Headless Chromium (Playwright), 10 sequential real-click cycles per variant |

### Synthesized Wave 4 Evidence Inputs

1. **`B2-W4-SP09-BASE`** — `origin/r2/sp-09-base@d7bb43beb8e9901d92899e9236c5c6f40a8ebf10`
   - `evidence/r2-sp-09-base/report.md` (`sha256: fb18968c806b7da437eeb3001c7e5dade03d01eafe83c9c387bc73c7ff503223`)
   - `evidence/r2-sp-09-base/assertions.tsv` (`sha256: 9cade83d6718d8d45a67d093caa625d8e64b25dc6bcccc7a0514203c014aefa8`)
   - Outcome: **9 PASS** (MPA baseline: 74/74 internal links, 18/18 canonicals, `en`/`ja` `hreflang`, archive pagination, 5 C-04 taxonomy tag routes, `0 B` client JS), **4 `CANDIDATE_PROBE`** held open for `ICR-OD-10`.
2. **`B2-W4-C3-ROUTERS`** — `origin/r2/c3-four-routers@d72befbf884af5a5478f219aa82d3c23f1b3945d` (PR #71 merge of candidate commit `52ddf8a2c821ef75d0c9d3d7f55fbda862a16dbd`)
   - `evidence/r2-c3-routers/metrics.json` (`sha256: 0ce548b4eba7d7fdabc38b4683eda5d4472ceef5e0763aab95832c8738f5c91e`)
   - `evidence/r2-c3-routers/comparison.md` (`sha256: 8a7ad43d042de814c2b3128b7b657a7a75fdcce6a3f973ee632e0b793de6ad52`)
   - `evidence/r2-c3-routers/assertions.tsv` (`sha256: a255a97355858e189f18ffe5b90989cb78be84ed958c2f8ad781d4e614611950`)
   - Outcome: **9/9 PASS** across 4 provably distinct built outputs (`distinctIndexHtmlCount: 4`) atop identical frozen `poc.7.tgz` and consumer fixtures.

---

## 2. Executive Summary & Recommendation

**Recommended Ruling: `Option D` — Hybrid MPA + CSS `@view-transition { navigation: auto; }`**

- **Why Option D is the strongest default for Suntory**: It delivers smooth cross-document page transitions (`333.97 ms` avg with aligned `160 ms` pacing) with **0 bytes of client router JS**, **397 bytes raw / 198 bytes gzip of CSS**, **0 extra npm dependencies**, **automatic `<head>` metadata freshness (`headMetadataSynced: true`)**, **native `prefers-reduced-motion: reduce` opt-out**, and **immunity to SPA listener/memory leaks by construction**. Browsers without cross-document View Transitions progressively fall back to instant Pure MPA (`72.46 ms` avg) with zero breakage.
- **When to choose `Option B` (Astro `<ClientRouter />`) instead**: Choose Option B **only if** the Owner explicitly requires a persistent DOM/JS shell across route changes (for example, an uninterrupted audio/music player or live sidebar widget state that must survive navigation). Option B is strictly superior to Swup on dependencies (`0` vs `swup` + plugins), JS weight (`14,379 B` vs `22,612 B+`), `<head>` freshness (`true` vs `false`), native `html[lang]` sync, and built-in sr-only route announcement—at the cost of triggering conditional **Wave 6B (`poc.9`/`poc.10`)**.
- **When to choose `Option C` (Pure MPA)**: Choose Option C if the Owner prefers maximum raw navigation speed (`72.46 ms` avg), `0 B` JS and `0 B` CSS overhead, and zero Wave 6B work (`poc.7.tgz` is already byte-identical to `variant-c-mpa`).
- **Why `Option A` (Swup) is not recommended**: Even before adding required production plugins, Swup carries the largest JS payload (`22,612 B` raw / `7,635 B` gzip), leaves `<head>` canonical/SEO metadata stale (`headMetadataSynced: false` without `@swup/head-plugin`), lacks `popstate` scroll offset restoration without `@swup/scroll-plugin`, requires manual `html[lang]` sync and custom `aria-live` focus/announcer wiring, introduces external runtime dependencies, and incurs full conditional Wave 6B qualification and binding-regression cost.

---

## 3. Side-by-Side Empirical Comparison (All 4 Variants)

All metrics below are taken verbatim from `evidence/r2-c3-routers/metrics.json` (`generatedAtUtc: 2026-12-06T14:47:08.558Z`) and `evidence/r2-c3-routers/comparison.md`. All three animated variants (A, B, D) used aligned `160 ms` transition pacing over 10 sequential real-click cycles across `/`, `/archive/`, `/archive/page/2/`, `/posts/identity-one/`, and `/posts/hello/`.

| Metric | Option A: Swup (`variant-a-swup`) | Option B: Astro VT (`variant-b-astro-vt`) | Option C: Pure MPA (`variant-c-mpa`) | Option D: Hybrid CSS VT (`variant-d-hybrid`) |
|---|---|---|---|---|
| **Navigation Mode** | `soft-swap-spa` | `soft-swap-spa` | `full-reload-mpa` | `cross-document-mpa-vt` |
| **`dist/` File Count** | `39` | `39` | `37` | `38` |
| **`dist/index.html` SHA-256 (prefix)** | `ac2ae0050dd5` | `34a06a9f475c` | `4a708e53833f` *(identical to `SP-09-BASE`)* | `b3efd64c6cae` |
| **Client Router JS (raw / gzip)** | **22,612 B** (`22.6 KB`) / **7,635 B** | **14,379 B** (`14.4 KB`) / **4,905 B** | **0 B / 0 B** | **0 B / 0 B** |
| **Router CSS (raw / gzip)** | `562 B / 270 B` (`swup-router.css`) | `498 B / 274 B` (`astro-vt.css`) | `0 B / 0 B` | **397 B / 198 B** (`hybrid-vt.css`) |
| **Extra Runtime Dependencies** | `swup@4.8.2` *(+ `@swup/head-plugin` & `@swup/scroll-plugin` needed for prod)* | `None` *(built into Astro 7)* | `None` | `None` |
| **PoC Wrapper Size (files / LOC)** | `4 files / 182 LOC` | `4 files / 179 LOC` *(minimal in `Base.astro`)* | `1 file / 8 LOC` | `3 files / 83 LOC` *(24 CSS lines in `Base.astro`)* |
| **Avg Cycle Latency (10 cycles)** | **319.81 ms** *(160ms out+in)* | **378.07 ms** *(160ms VT pacing)* | **72.46 ms** *(no animation)* | **333.97 ms** *(160ms cross-doc VT)* |
| **p95 Cycle Latency (10 cycles)** | `331.57 ms` | `416.59 ms` | `88.36 ms` | `378.11 ms` |
| **`window` Marker Survived** | `Yes` (`10 / 10`) | `Yes` (`10 / 10`) | `No` (full reload) | `No` (full reload) |
| **`<header>` Shell Preserved** | `10 / 10` (DOM retained) | `10 / 10` (`transition:persist`) | `0 / 10` (re-parsed) | `0 / 10` (re-parsed; visually morphed via `view-transition-name`) |
| **Script Network Requests (10 cycles)** | `4` (cached after load) | `4` (cached after load) | **0** | **0** |
| **Active / Peak Listeners (10 cycles)** | `1 / 1` *(requires `AbortController`)* | `1 / 1` *(requires `AbortController`)* | **N/A (leak-immune)** | **N/A (leak-immune)** |
| **DOM Node Delta (Cycle 1 → 10)** | `0` (`36 → 36`) | `+1` (`37 → 38`, one-time `.astro-route-announcer`) | `0` (`33 → 33`) | `0` (`34 → 34`) |
| **`<head>` Canonical Synced After Nav** | **No (`false`)** — stale `https://poc.example.com/` | **Yes (`true`)** — `https://poc.example.com/posts/hello/` | **Yes (`true`)** | **Yes (`true`)** |
| **Forward Scroll Reset (`600px → 0px`)** | `PASS` (`0px`) | `PASS` (`0px`) | `PASS` (`0px`) | `PASS` (`0px`) |
| **Back / Forward History Navigation** | `PASS` (`/archive/` ↔ `/posts/identity-one/`) | `PASS` | `PASS` | `PASS` |
| **Locale `html[lang]` (`en` / `ja`)** | `en` / `ja` *(manual hook sync)* | `en` / `ja` *(native swap)* | `en` / `ja` *(native)* | `en` / `ja` *(native)* |
| **Post-Nav Focus Target** | `main` *(explicit `.focus()`)* | `main` *(explicit `.focus()`)* | `body` *(browser native)* | `body` *(browser native)* |
| **Live-Region Route Announcer** | Custom `aria-live="polite"`, `"Suntory Shared PoC"`, `srOnlyVisuallyHidden: true` | Native `.astro-route-announcer` `aria-live="assertive"`, `"Suntory Shared PoC"`, `srOnlyVisuallyHidden: true` | Browser native | Browser native |
| **`prefers-reduced-motion: reduce`** | Runtime CSS verified; `main` transition `0.16s → 0s` | Runtime CSS verified (`animation: none !important`) | N/A (0 animations) | Runtime CSS verified (`@view-transition { navigation: none; }`) |
| **Console / Page Errors** | `0 / 0` | `0 / 0` | `0 / 0` | `0 / 0` |

### Key Empirical Disclosures from `B2-W4-C3-ROUTERS`

1. **Swup `<head>` Staleness (`headMetadataSynced: false`)**: Core `swup` replaces only `containers: ["main"]` and `<title>`, leaving `<link rel="canonical">`, `hreflang` alternates, `<meta name="robots">`, OpenGraph (`og:*`), and JSON-LD stale from the landing page. Production adoption of Option A **mandates** adding `@swup/head-plugin` (extra JS + dependency surface).
2. **History Scroll Restoration**: All 4 variants reset `window.scrollY` (`600 → 0`) on forward clicks. Core `swup` without `@swup/scroll-plugin` does not restore prior scroll offsets on `popstate` traversals, whereas MPA browsers (Options C & D) and Astro `<ClientRouter />` (Option B) provide built-in history scroll restoration.
3. **PoC `astro:build:done` Hook vs Production `Base.astro`**: In `B2-W4-C3-ROUTERS`, frozen `poc.7.tgz` views were left unmodified by injecting router tags/attributes via `astro:build:done` (which does not run in `astro dev`). Adopting Option A, B, or D in production moves those tags/attributes directly into `Base.astro` so `astro dev` and `astro build` behave identically.

---

## 4. Mapping of Deferred `SP-09-BASE` `CANDIDATE_PROBE` Rows

`B2-W4-SP09-BASE` verified 9 MPA baseline assertions (`PASS`) and explicitly held 4 router-dependent assertions as `CANDIDATE_PROBE`. The table below maps how each row resolves under each Owner ruling in `r2/sp-09-final`:

| Deferred `SP-09-BASE` Assertion ID | Option A (Swup + plugins) | Option B (Astro `<ClientRouter />`) | Option C (Pure MPA) | Option D (Hybrid CSS `@view-transition`) |
|---|---|---|---|---|
| **`sp09-router-persistent-shell-lifecycle`** | **Active SPA requirement (PASS in W6B + `SP-09-FINAL`)**: `<header>` / persistent shell preserved (`10/10`); requires `visit:start`, `content:replace`, `page:view` lifecycle contract and `AbortController` leak gates across all theme/plugin scripts. | **Active SPA requirement (PASS in W6B + `SP-09-FINAL`)**: `<header>` / persistent shell preserved (`10/10`) via `transition:persist`; requires `astro:before-preparation`, `astro:after-swap`, `astro:page-load` lifecycle contract and `AbortController` leak gates. | **`N/A_BY_DESIGN` (MPA contract)**: No persistent DOM/JS shell across navigations; full document reload eliminates cross-route listener leak surface by construction. | **`N/A_BY_DESIGN` for JS shell / Visual continuity PASS**: Full document reload (0 JS listener leak surface); `<header>` visual continuity achieved via CSS `view-transition-name` without persistent JS state. |
| **`sp09-router-client-transition-and-reduced-motion`** | **Active SPA requirement (PASS in W6B + `SP-09-FINAL`)**: Swup CSS transition (`0.16s → 0s` under `prefers-reduced-motion: reduce`) verified across `dev` and `build`. | **Active SPA requirement (PASS in W6B + `SP-09-FINAL`)**: Native `document.startViewTransition` + `prefers-reduced-motion: reduce` (`animation: none !important`) verified across `dev` and `build`. | **`N/A_BY_DESIGN` (0 animations)**: Zero transition JS/CSS shipped (`0 B`); inherently satisfies reduced-motion expectations with no motion to suppress. | **Active CSS requirement (PASS in `SP-09-FINAL`)**: Cross-document `@view-transition { navigation: auto; }` (`397 B` raw / `198 B` gzip) + `@media (prefers-reduced-motion: reduce) { @view-transition { navigation: none; } }` verified. |
| **`sp09-router-scroll-and-history-restoration`** | **Active SPA requirement (PASS in W6B + `SP-09-FINAL`)**: Forward scroll reset (`600px → 0px`) + Back/Forward history + **`@swup/scroll-plugin`** required to restore prior scroll offsets on `popstate`. | **Active SPA requirement (PASS in W6B + `SP-09-FINAL`)**: Forward scroll reset (`600px → 0px`) + built-in Astro `<ClientRouter />` Back/Forward history and scroll state restoration. | **PASS (Browser-native)**: Forward scroll reset (`600px → 0px`) + browser-native Back/Forward history and static-page scroll restoration; zero custom JS. | **PASS (Browser-native)**: Forward scroll reset (`600px → 0px`) + browser-native Back/Forward history and static-page scroll restoration; zero custom JS. |
| **`sp09-router-a11y-focus-and-route-announcement`** | **Active SPA requirement (PASS in W6B + `SP-09-FINAL`)**: Requires theme-owned explicit `main.focus()`, custom sr-only `aria-live="polite"` announcer, manual `html[lang]` sync, and **`@swup/head-plugin`** for `<head>` metadata parity. | **Active SPA requirement (PASS in W6B + `SP-09-FINAL`)**: Uses built-in sr-only `.astro-route-announcer` (`aria-live="assertive"`), native `html[lang]` swap, automatic `<head>` diffing (`headMetadataSynced: true`), and explicit `main.focus()`. | **PASS (Browser-native)**: Full document reload triggers native browser focus reset (`body`), native screen-reader page-load announcement, native `html[lang]`, and automatic `<head>` freshness. | **PASS (Browser-native)**: Full document reload preserves native browser focus reset (`body`), native screen-reader page-load announcement, native `html[lang]`, and automatic `<head>` freshness. |

---

## 5. Downstream Impact on Conditional Wave 6B (`poc.9` / `poc.10`) & `SP-09-FINAL`

The `ICR-OD-10` ruling directly determines whether the conditional **Wave 6B** pipeline (`poc/r2-candidate-poc9` → `qualification/r2-qpkg-poc9` → `r2/poc9-binding-regression`) must execute before `r2/sp-09-final`:

### Path 1: Low-Risk / Zero-JS-Router Path — `Option C` or `Option D`

- **Zero client JS router overhead (`0 B` JS)** and **zero listener-leak surface** across route transitions.
- **Minimal or zero Wave 6B risk**:
  - **If `Option C` (Pure MPA) is chosen**: **Wave 6B is skipped completely.** Frozen `suntory-theme-0.0.0-poc.7.tgz` already satisfies Pure MPA (`dist/index.html` SHA-256 `4a708e53833f...` is byte-identical between `SP-09-BASE` and `variant-c-mpa`). Execution proceeds directly to `r2/sp-09-final`.
  - **If `Option D` (Hybrid MPA + CSS `@view-transition`) is chosen**: Zero JS binding or listener-leak risk exists. Integrating the 24-line CSS `@view-transition` stylesheet (`397 B` raw / `198 B` gzip) into `Base.astro` requires **no client JS lifecycle hooks, no `AbortController` teardown audit, and no SPA binding regression**. The Owner may either (a) close `r2/sp-09-final` directly atop `poc.7.tgz` + `B2-W4-C3-ROUTERS` evidence and land the 24-line CSS in the production theme implementation, or (b) run a minimal CSS-only `poc.9` repack if a baked tarball is desired prior to `SP-09-FINAL`.

### Path 2: Full Conditional Wave 6B Path — `Option B` or `Option A`

- **Requires conditional Wave 6B (`poc.9` / `poc.10`) before `r2/sp-09-final`**:
  1. **`poc/r2-candidate-poc9`**: Integrate the selected SPA router directly into `Base.astro` (removing the `astro:build:done` PoC workaround so `astro dev` and `astro build` behave identically), enforce `AbortController` cleanup contracts, and pack `suntory-theme-0.0.0-poc.9.tgz` & `suntory-theme-0.0.0-poc.10.tgz`.
  2. **`qualification/r2-qpkg-poc9`**: Formally qualify the `poc.9` / `poc.10` tarballs (`docs/evidence/r2-qpkg-poc9/`).
  3. **`r2/poc9-binding-regression`**: Execute full SPA regression gates (10-cycle listener/DOM leak checks, `<head>` canonical/`hreflang`/JSON-LD freshness, focus + sr-only announcer, Back/Forward scroll restoration, `prefers-reduced-motion: reduce`, and `astro dev` parity).
  4. **`r2/sp-09-final`**: Close all 4 `CANDIDATE_PROBE` rows against the qualified `poc.9` tarball.
- **Additional W6B scope unique to `Option A` (Swup)**: Must also integrate and qualify `@swup/head-plugin` (to resolve `headMetadataSynced: false`) and `@swup/scroll-plugin` (for history scroll restoration), and verify the resulting `>22.6 KB` JS footprint against `SP-11` performance budgets (`r2/sp-11-budget-gate`).

---

## 6. Owner Ruling Options (`ICR-OD-10`)

Please select one of the four options below to lock `ICR-OD-10`:

- [ ] **`Option A` — Swup + `@swup/head-plugin` (+ `@swup/scroll-plugin`)** *(Not Recommended)*
  - Persistent DOM/JS shell (`10/10`), framework-agnostic hooks, `319.81 ms` avg cycle, `>=22.6 KB` raw JS + external npm dependencies.
  - **Triggers**: Full conditional **Wave 6B** (`poc/r2-candidate-poc9` → `qualification/r2-qpkg-poc9` → `r2/poc9-binding-regression`) before `r2/sp-09-final`.
- [ ] **`Option B` — Astro `<ClientRouter />` (View Transitions)** *(Conditional Alternative — choose only if persistent DOM/JS shell is a hard product requirement)*
  - First-party Astro 7 (`0` extra deps), persistent shell via `transition:persist` (`10/10`), `14.4 KB` raw JS (`4.9 KB` gzip), `378.07 ms` avg cycle, `headMetadataSynced: true`, native sr-only `.astro-route-announcer`.
  - **Triggers**: Full conditional **Wave 6B** (`poc/r2-candidate-poc9` → `qualification/r2-qpkg-poc9` → `r2/poc9-binding-regression`) before `r2/sp-09-final`.
- [ ] **`Option C` — Pure MPA** *(Ultra-Minimal Baseline)*
  - `0 B` JS, `0 B` CSS, fastest navigation (`72.46 ms` avg / `88.36 ms` p95), `headMetadataSynced: true`, leak-immune by construction, no page transition animations.
  - **Triggers**: **Skip Wave 6B**; proceed directly to `r2/sp-09-final` atop `poc.7.tgz`.
- [ ] **`Option D` — Hybrid MPA + CSS `@view-transition { navigation: auto; }`** *(Recommended)*
  - `0 B` JS, `397 B` raw (`198 B` gzip) CSS, `0` extra deps, `333.97 ms` avg cycle, `headMetadataSynced: true`, leak-immune by construction, native `prefers-reduced-motion: reduce` opt-out, progressive fallback to Pure MPA.
  - **Triggers**: **Minimal / zero Wave 6B risk** (zero JS router binding/leak surface); proceed to `r2/sp-09-final` (with optional CSS-only `Base.astro` integration if baked tarball verification is desired).
