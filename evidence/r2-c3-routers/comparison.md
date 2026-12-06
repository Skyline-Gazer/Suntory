# B2-W4-C3-ROUTERS — Four-Router Architectural Comparison (`poc.7`)

## Metadata

- **Work package**: `B2-W4-C3-ROUTERS` (`r2/c3-four-routers`)
- **Purpose**: Empirical comparison of four isolated router architectures atop identical frozen `suntory-theme-0.0.0-poc.7.tgz` content and fixtures to inform W5 `ICR-OD-10` Owner Decision brief.
- **Candidate tarball**: `suntory-theme-0.0.0-poc.7.tgz`
  - **SHA-256**: `361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4`
  - **Size**: `49050` bytes
  - **Qualification lineage**: `origin/qualification/r2-qpkg-poc7@45aa07481ea0df21d04dd5ea98ef17d13d396f09`
- **Build runtime**: Node `v24.22.3`, npm `11.19.1`, Astro `7.4.13`
- **Browser benchmark**: Headless Chromium (Playwright), 10 sequential real-click navigation cycles per variant + browser Back/Forward + `en`/`ja` locale checks + `prefers-reduced-motion: reduce` emulation.
- **Raw metrics**: [metrics.json](./metrics.json)

## 1. Provably Distinct Built Outputs

All 4 variants were built against the exact same frozen `poc.7.tgz` and identical consumer content/config fixtures in isolated `/tmp` directories, and each produced a provably distinct `dist/index.html` and asset footprint:

| Variant | Strategy | `dist/` Files | `dist/index.html` SHA-256 | Client JS (raw / gzip) | Router CSS (raw / gzip) | Extra Runtime Deps |
|---|---|---:|---|---:|---:|---|
| `variant-a-swup` | Swup persistent-shell SPA | 39 | `8925fbcc1885e09854c261d4e5643ae1e1d1538be33cdfe2cb52a6589f75ea12` | 22,630 B / 7,633 B | 453 B / 239 B | `swup@4.8.2` |
| `variant-b-astro-vt` | Astro `<ClientRouter />` / View Transitions | 39 | `ff8b9f451dc73a578e789746180ae06ffe1aa87aa22789d1d06715a3f06e7f5e` | 14,379 B / 4,905 B | 263 B / 154 B | None (built into Astro) |
| `variant-c-mpa` | Pure MPA baseline | 37 | `4a708e53833f5a27cd28d77a5787e3ef312ed762b9e8b94428e51c73f0e6ad38` | 0 B / 0 B | 0 B / 0 B | None |
| `variant-d-hybrid` | MPA + CSS `@view-transition { navigation: auto; }` | 38 | `b3efd64c6cae36321a3b466866710e0ad275d10a12689de4d7036e593a571511` | 0 B / 0 B | 397 B / 198 B | None |

Note: `variant-c-mpa`'s `dist/index.html` SHA-256 (`4a708e53833f...`) is byte-identical to `B2-W4-SP09-BASE`.

## 2. Runtime Navigation, Lifecycle & Leak Measurements (10 Cycles)

Each variant executed 10 real-click cycles across `/`, `/archive/`, `/archive/page/2/`, `/posts/identity-one/`, and `/posts/hello/`, followed by browser `goBack()` / `goForward()`, locale check (`/posts/hello/` vs `/ja/posts/hello/`), and `prefers-reduced-motion: reduce` probe:

| Metric | Variant A (Swup) | Variant B (Astro VT) | Variant C (Pure MPA) | Variant D (Hybrid CSS VT) |
|---|---|---|---|---|
| Navigation Mode | `soft-swap-spa` | `soft-swap-spa` | `full-reload-mpa` | `cross-document-mpa-vt` |
| `window` Marker Survived | Yes (10/10) | Yes (10/10) | No (full reload) | No (full reload) |
| `<header>` Shell Preserved | **10 / 10** | **10 / 10** | 0 / 10 (re-parsed) | 0 / 10 (visually morphed via `view-transition-name`) |
| Avg Cycle Latency (ms) | **87.40 ms** | 385.50 ms *(incl. 160ms VT pacing)* | **83.86 ms** | 354.63 ms *(incl. 160ms cross-doc VT pacing)* |
| p95 Cycle Latency (ms) | 146.07 ms | 432.45 ms | 98.52 ms | 405.87 ms |
| Script Network Requests | 3 (cached after load) | 3 (cached after load) | **0** | **0** |
| Active / Peak Listeners (10 cycles) | 1 / 1 *(requires `AbortController`)* | 1 / 1 *(requires `AbortController`)* | N/A *(immune by construction)* | N/A *(immune by construction)* |
| DOM Node Delta (Cycle 1 -> 10) | `0` (35 -> 35) | `+1` (36 -> 37, one-time `.astro-route-announcer`) | `0` (33 -> 33) | `0` (34 -> 34) |
| History Back / Forward | PASS | PASS | PASS | PASS |
| Locale `html[lang]` (`en` / `ja`) | `en` / `ja` *(manual sync in hook)* | `en` / `ja` *(native swap)* | `en` / `ja` *(native)* | `en` / `ja` *(native)* |
| Post-Nav Focus Target | `main` *(explicit `.focus()`)* | `main` *(explicit `.focus()`)* | `body` *(browser native)* | `body` *(browser native)* |
| Route Announcer | Custom `aria-live="polite"` | Built-in `.astro-route-announcer` (`aria-live="assertive"`) | Browser native | Browser native |
| `prefers-reduced-motion: reduce` | Transition `0s` + class toggle | Native VT animation disabled | N/A (0 animations) | `@view-transition { navigation: none; }` |
| Console / Page Errors | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |

## 3. Maintenance Complexity & Tradeoff Analysis (for W5 `ICR-OD-10`)

- **Variant A — Swup (`variant-a-swup`)**
  - **Strengths**: True persistent DOM shell (`<header>`, persistent audio/music player or sidebar state survives navigation), fast soft-swap latency (87.4 ms avg), mature hook lifecycle (`visit:start`, `content:replace`, `page:view`), framework-agnostic.
  - **Costs**: Largest client JS payload (22.6 KB raw / 7.6 KB gzip), adds external runtime dependency (`swup`), highest listener-leak risk if theme/plugin scripts omit `AbortController` cleanup across `content:replace`, requires manual `html[lang]` synchronization, manual focus management, and a custom `aria-live` route announcer.
- **Variant B — Astro `<ClientRouter />` / View Transitions (`variant-b-astro-vt`)**
  - **Strengths**: First-party Astro 7 integration (0 extra npm dependencies), ~36% smaller JS payload than Swup (14.4 KB raw / 4.9 KB gzip), supports `transition:persist` for persistent shell elements (`10/10` preserved), built-in route announcer and `html[lang]` head-diffing, native `document.startViewTransition` animations.
  - **Costs**: Still an SPA soft-swap lifecycle (page scripts must re-bind on `astro:page-load` and clean up via `AbortController` to avoid listener leaks), tightly coupled to Astro's `astro:transitions` internals across major Astro upgrades, higher perceived cycle time when default VT animations run unless tuned.
- **Variant C — Pure MPA (`variant-c-mpa`)**
  - **Strengths**: Zero client JS (0 B), zero CSS overhead (0 B), fastest raw navigation latency (83.9 ms avg), zero listener/memory leak surface by construction, native browser accessibility/history/scroll restoration, lowest maintenance complexity (8 LOC).
  - **Costs**: No visual page transition smoothing; no persistent DOM/JS shell across navigations (cannot keep a persistent music player or live sidebar widget state across routes).
- **Variant D — Hybrid MPA + CSS `@view-transition` (`variant-d-hybrid`)**
  - **Strengths**: **Zero client router JS (0 B)**, tiny CSS footprint (397 B raw / 198 B gzip), zero external dependencies, immune to client router listener/memory leaks by construction, progressive enhancement (browsers without cross-document View Transitions seamlessly fall back to Pure MPA), native `prefers-reduced-motion: reduce` opt-out via `@view-transition { navigation: none; }`, smooth header/root visual continuity via `view-transition-name`.
  - **Costs**: Full document reload on every navigation (cannot preserve live JS state such as an uninterrupted audio player across route changes); cross-document View Transitions support varies by browser engine (Chromium/Safari supported; Firefox progressive fallback to instant MPA).

## 4. Non-Recommendation Note

Per Wave 4 governance, this report provides empirical evidence only and does not preempt the Owner Decision `ICR-OD-10` in W5 (`r2/brief-od10`).
