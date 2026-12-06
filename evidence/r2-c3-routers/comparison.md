# B2-W4-C3-ROUTERS — Four-Router Architectural Comparison (`poc.7`)

## Metadata

- **Work package**: `B2-W4-C3-ROUTERS` (`r2/c3-four-routers`)
- **Purpose**: Empirical comparison of four isolated router architectures atop identical frozen `suntory-theme-0.0.0-poc.7.tgz` content and fixtures to inform W5 `ICR-OD-10` Owner Decision brief.
- **Candidate tarball**: `suntory-theme-0.0.0-poc.7.tgz`
  - **SHA-256**: `361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4`
  - **Size**: `49050` bytes
  - **Qualification lineage**: `origin/qualification/r2-qpkg-poc7@45aa07481ea0df21d04dd5ea98ef17d13d396f09`
- **Build runtime**: Node `v24.22.3`, npm `11.19.1`, Astro `7.4.13`
- **Browser benchmark**: Headless Chromium (Playwright), 10 sequential real-click navigation cycles per variant + `<head>` canonical freshness check + scroll/history Back/Forward probe + `en`/`ja` locale checks + `prefers-reduced-motion: reduce` emulation.
- **Raw metrics**: [metrics.json](./metrics.json)

> **PoC Isolation Note (`astro:build:done` vs `astro dev`)**: Because `poc.7` theme views (`Base.astro`) are frozen and must not be modified in this experiment, Variants A, B, and D inject their `<link rel="stylesheet">` / `<head>` meta tags / `data-astro-transition-persist` attribute via an `astro:build:done` post-processing hook (respecting `config.base`). That hook runs on `astro build` (static output) and does **not** run during `astro dev`. If any router architecture is adopted in production under `ICR-OD-10`, those tags and attributes move directly into `Base.astro` so `astro dev` and `astro build` behave identically.

## 1. Provably Distinct Built Outputs

All 4 variants were built against the exact same frozen `poc.7.tgz` and identical consumer content/config fixtures in isolated `/tmp` directories, and each produced a provably distinct `dist/index.html` and asset footprint:

| Variant | Strategy | `dist/` Files | `dist/index.html` SHA-256 | Client JS (raw / gzip) | Router CSS (raw / gzip) | Extra Runtime Deps |
|---|---|---:|---|---:|---:|---|
| `variant-a-swup` | Swup persistent-shell SPA (`animationSelector: "main"`) | 39 | `ac2ae0050dd5757f2e44fceb5b2f860f957e63a3c82e311be258ea999486b4fc` | 22,612 B / 7,635 B | 562 B / 270 B | `swup@4.8.2` |
| `variant-b-astro-vt` | Astro `<ClientRouter />` / View Transitions | 39 | `34a06a9f475cf6e494feec915c9e23759d708696d172b79f9f567850976abd68` | 14,379 B / 4,905 B | 498 B / 274 B | None (built into Astro) |
| `variant-c-mpa` | Pure MPA baseline | 37 | `4a708e53833f5a27cd28d77a5787e3ef312ed762b9e8b94428e51c73f0e6ad38` | 0 B / 0 B | 0 B / 0 B | None |
| `variant-d-hybrid` | MPA + CSS `@view-transition { navigation: auto; }` | 38 | `b3efd64c6cae36321a3b466866710e0ad275d10a12689de4d7036e593a571511` | 0 B / 0 B | 397 B / 198 B | None |

Note: `variant-c-mpa`'s `dist/index.html` SHA-256 (`4a708e53833f...`) is byte-identical to `B2-W4-SP09-BASE`.

## 2. Runtime Navigation, Lifecycle, `<head>` Freshness & Leak Measurements (10 Cycles)

Each variant executed 10 real-click cycles across `/`, `/archive/`, `/archive/page/2/`, `/posts/identity-one/`, and `/posts/hello/` with aligned 160ms transition pacing across all three animated variants (A, B, D), followed by `<head>` canonical inspection, scroll + Back/Forward history checks, locale checks (`/posts/hello/` vs `/ja/posts/hello/`), and `prefers-reduced-motion: reduce` probes:

| Metric | Variant A (Swup) | Variant B (Astro VT) | Variant C (Pure MPA) | Variant D (Hybrid CSS VT) |
|---|---|---|---|---|
| Navigation Mode | `soft-swap-spa` | `soft-swap-spa` | `full-reload-mpa` | `cross-document-mpa-vt` |
| `window` Marker Survived | Yes (10/10) | Yes (10/10) | No (full reload) | No (full reload) |
| `<header>` Shell Preserved | **10 / 10** | **10 / 10** | 0 / 10 (re-parsed) | 0 / 10 (visually morphed via `view-transition-name`) |
| Avg Cycle Latency (ms) | **319.81 ms** *(160ms out+in)* | **378.07 ms** *(160ms VT pacing)* | **72.46 ms** *(no animation)* | **333.97 ms** *(160ms cross-doc VT)* |
| p95 Cycle Latency (ms) | 331.57 ms | 416.59 ms | 88.36 ms | 378.11 ms |
| Script Network Requests | 4 (cached after load) | 4 (cached after load) | **0** | **0** |
| Active / Peak Listeners (10 cycles) | 1 / 1 *(requires `AbortController`)* | 1 / 1 *(requires `AbortController`)* | N/A *(immune by construction)* | N/A *(immune by construction)* |
| DOM Node Delta (Cycle 1 -> 10) | `0` (36 -> 36) | `+1` (37 -> 38, one-time `.astro-route-announcer`) | `0` (33 -> 33) | `0` (34 -> 34) |
| `<head>` Canonical Synced After Nav | **No (`false`)** — stale `https://poc.example.com/` *(needs `@swup/head-plugin`)* | **Yes (`true`)** — `https://poc.example.com/posts/hello/` | **Yes (`true`)** | **Yes (`true`)** |
| Forward Scroll Reset (`600px -> 0px`) | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) | PASS (`0px`) |
| Back / Forward History Navigation | PASS | PASS | PASS | PASS |
| Locale `html[lang]` (`en` / `ja`) | `en` / `ja` *(manual sync in hook)* | `en` / `ja` *(native swap)* | `en` / `ja` *(native)* | `en` / `ja` *(native)* |
| Post-Nav Focus Target | `main` *(explicit `.focus()`)* | `main` *(explicit `.focus()`)* | `body` *(browser native)* | `body` *(browser native)* |
| Live-Region Route Announcer | Custom `aria-live="polite"`, `"Suntory Shared PoC"`, sr-only verified | Built-in `.astro-route-announcer` `aria-live="assertive"`, `"Suntory Shared PoC"`, sr-only verified | Browser native | Browser native |
| `prefers-reduced-motion: reduce` | Runtime CSS verified; `main` transition `0.16s -> 0s` | Runtime CSS verified (`animation: none !important`) | N/A (0 animations) | Runtime CSS verified (`@view-transition { navigation: none; }`) |
| Console / Page Errors | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |

### Scroll Restoration & `<head>` Staleness Disclosures

1. **`<head>` Staleness in Variant A (Swup)**: Core `swup` swaps only the configured `containers: ["main"]` and `<title>`, leaving `<link rel="canonical">`, `hreflang` alternates, `<meta name="robots">`, OpenGraph (`og:*`), and `<script type="application/ld+json">` stale from the initial landing page (`headMetadataSynced: false` in `metrics.json`). Adopting Swup in production requires adding `@swup/head-plugin` (additional runtime JS + dependency surface) to keep SEO/social/JSON-LD `<head>` tags synchronized.
2. **Scroll Restoration**: All 4 variants reset `window.scrollY` from `600` to `0` on forward navigation. On `goBack()`, all 4 reported `scrollYAfterBack: 0` in the synthetic probe because the temporary `minHeight: 3000px` applied in-memory on `/archive/` is not persisted in static HTML across MPA reloads (Variants C & D) or full DOM swaps; note additionally that core `swup` without `@swup/scroll-plugin` does not restore prior scroll offsets on `popstate` history traversals, whereas browsers natively restore scroll on tall static MPA pages (Variants C & D) and Astro's `<ClientRouter />` includes built-in history scroll state management.

## 3. Maintenance Complexity & Tradeoff Analysis (for W5 `ICR-OD-10`)

- **Variant A — Swup (`variant-a-swup`, 182 LOC)**
  - **Strengths**: True persistent DOM shell (`<header>`, persistent audio/music player or sidebar state survives navigation), mature hook lifecycle (`visit:start`, `content:replace`, `page:view`), framework-agnostic.
  - **Costs**: Largest client JS payload (22.6 KB raw / 7.6 KB gzip) even before required plugins (`@swup/head-plugin` for `<head>` metadata parity, `@swup/scroll-plugin` for history scroll restoration), adds external runtime dependency (`swup`), highest listener-leak risk if theme/plugin scripts omit `AbortController` cleanup across `content:replace`, requires manual `html[lang]` sync, manual focus management, and a custom `aria-live` route announcer.
- **Variant B — Astro `<ClientRouter />` / View Transitions (`variant-b-astro-vt`, 179 LOC in PoC wrapper; minimal in `Base.astro`)**
  - **Strengths**: First-party Astro 7 integration (0 extra npm dependencies), ~36% smaller JS payload than Swup (14.4 KB raw / 4.9 KB gzip), supports `transition:persist` for persistent shell elements (`10/10` preserved), automatic `<head>` diffing (`headMetadataSynced: true`), built-in assertive route announcer (`.astro-route-announcer`), built-in `html[lang]` swap, native `document.startViewTransition` animations.
  - **Costs**: Still an SPA soft-swap lifecycle (page scripts must re-bind on `astro:page-load` and clean up via `AbortController` to avoid listener leaks), tightly coupled to Astro's `astro:transitions` internals across major Astro upgrades.
- **Variant C — Pure MPA (`variant-c-mpa`, 8 LOC)**
  - **Strengths**: Zero client JS (0 B), zero CSS overhead (0 B), fastest raw navigation latency (72.5 ms avg), zero listener/memory leak surface by construction, automatic `<head>` freshness, native browser accessibility/history/scroll restoration, lowest maintenance complexity.
  - **Costs**: No visual page transition smoothing; no persistent DOM/JS shell across navigations (cannot keep a persistent music player or live sidebar widget state across routes).
- **Variant D — Hybrid MPA + CSS `@view-transition` (`variant-d-hybrid`, 83 LOC in PoC wrapper; 24 lines of CSS in `Base.astro`)**
  - **Strengths**: **Zero client router JS (0 B)**, tiny CSS footprint (397 B raw / 198 B gz), zero external dependencies, immune to client router listener/memory leaks by construction, automatic `<head>` freshness, progressive enhancement (browsers without cross-document View Transitions seamlessly fall back to Pure MPA), native `prefers-reduced-motion: reduce` opt-out via `@view-transition { navigation: none; }`, smooth header/root visual continuity via `view-transition-name`.
  - **Costs**: Full document reload on every navigation (cannot preserve live JS state such as an uninterrupted audio player across route changes); cross-document View Transitions support varies by browser engine (Chromium/Safari supported; Firefox progressive fallback to instant MPA).

## 4. Non-Recommendation Note

Per Wave 4 governance, this report provides empirical evidence only and does not preempt the Owner Decision `ICR-OD-10` in W5 (`r2/brief-od10`).
