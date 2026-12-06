# B2-W4-SP09-BASE — Navigation & Routing MPA Baseline Report (`poc.7`)

## Metadata

- **Work package**: `B2-W4-SP09-BASE` (`r2/sp-09-base`)
- **Candidate tarball**: `suntory-theme-0.0.0-poc.7.tgz`
  - **SHA-256**: `361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4`
  - **Size**: `49050` bytes
  - **Qualification lineage**: `origin/qualification/r2-qpkg-poc7@45aa07481ea0df21d04dd5ea98ef17d13d396f09`
- **Build runtime**: Node `v24.22.3`, npm `11.19.1`, Astro `7.4.13`
- **Browser probe**: Headless Chromium (Playwright) over local static HTTP server
- **Result**: **9 PASS** (MPA baseline), **4 `CANDIDATE_PROBE`** (router-dependent rows explicitly held open for W5 `ICR-OD-10` brief)

## Build & Fixture Summary

The frozen `poc.7.tgz` consumer (including the C-04 taxonomy and navigation fixture with explicit OUT-0342 `id:` frontmatter on the 5 feed posts) was installed and built in an isolated `/tmp` directory outside the repository.

- **Built files**: 37 total files in `dist/` (18 HTML pages, feeds, sitemaps, `llms.txt`, `llms-full.txt`, `index-export.json`, Markdown mirrors, `.suntory/attachments-manifest.json`).
- **Built `dist/index.html` SHA-256**: `4a708e53833f5a27cd28d77a5787e3ef312ed762b9e8b94428e51c73f0e6ad38`.
- **Client router JS overhead**: **0 bytes** (0 `_astro/*.js` bundles, 0 `_astro/*.css` bundles, 0 non-JSON-LD `<script>` tags across all 18 HTML pages, 0 script network requests observed in Chromium, 0 runtime page errors).

## Verified MPA Baseline Behaviors

1. **MPA Navigation Links**: Audited all 74 internal `<a href="/...">` links across all 18 HTML pages; 0 broken links. Verified interactive link navigation in headless Chromium.
2. **Canonical URLs**: 18/18 HTML pages emit an absolute `<link rel="canonical">` matching `https://poc.example.com/...` and matching `og:url`.
3. **Locale Switching & `hreflang`**:
   - `/posts/hello/` (`<html lang="en">`, canonical `https://poc.example.com/posts/hello/`) emits `hreflang="en"`, `hreflang="ja"` (`https://poc.example.com/ja/posts/hello/`), and `hreflang="x-default"`.
   - `/ja/posts/hello/` (`<html lang="ja">`, canonical `https://poc.example.com/ja/posts/hello/`) emits reciprocal `hreflang="en"` (`https://poc.example.com/posts/hello/`), `hreflang="ja"`, and `hreflang="x-default"`.
   - `/` and `/ja/` emit reciprocal `hreflang="en"` and `hreflang="ja"` alternates.
4. **Archive Pagination**:
   - `/archive/` (`Archive 1 / 2`) links to `/archive/page/2/` (`Archive 2 / 2`), which links back via `Previous` to `/archive/`.
   - `/ja/archive/` renders the Japanese archive cleanly.
5. **C-04 Taxonomy Tag Routes**:
   - `/tags/ai/` -> HTTP 200, `lang="en"`, `<h1>Tag: AI</h1>`
   - `/tags/poc/` -> HTTP 200, `lang="en"`, `<h1>Tag: PoC</h1>`
   - `/tags/cjk/` -> HTTP 200, `lang="en"`, `<h1>Tag: CJK</h1>`
   - `/ja/tags/ai/` -> HTTP 200, `lang="ja"`, `<h1>Tag: AI</h1>`
   - `/ja/tags/ja-only/` -> HTTP 200, `lang="ja"`, `<h1>Tag: 日本語のみ</h1>`

## Honest MPA Baseline Deltas (No Forged SPA Behavior)

- **Full Document Reload**: Confirmed in headless Chromium by setting `window.__MPA_MARKER = "home-initial"` on `/` and clicking `/archive/`; `window.__MPA_MARKER` was `null` after navigation, proving a full browser document reload with no client-side soft swap.
- **No Persistent Shell**: `<header>` and `<nav>` are re-parsed on every navigation; there is no persistent DOM shell, no client router lifecycle bus, and no cross-navigation JS state retention.
- **No Client View Transitions**: Zero client transition scripts or `@view-transition` CSS rules exist in `poc.7.tgz`.
- **Browser-Native History & Focus**: Back/forward (`/` <-> `/archive/`) and focus reset rely purely on browser-native MPA semantics.

## Router-Dependent Rows Held as `CANDIDATE_PROBE` (for W5 `ICR-OD-10`)

The following four SP-09 rows depend on the `ICR-OD-10` router architecture decision informed by `B2-W4-C3-ROUTERS` and are intentionally recorded as `CANDIDATE_PROBE` rather than `PASS` or forged:

| Assertion ID | Status | Rationale |
|---|---|---|
| `sp09-router-persistent-shell-lifecycle` | `CANDIDATE_PROBE` | MPA baseline has no persistent DOM shell or swap lifecycle hooks across navigations. |
| `sp09-router-client-transition-and-reduced-motion` | `CANDIDATE_PROBE` | MPA baseline ships 0 bytes of client transition JS/CSS. |
| `sp09-router-scroll-and-history-restoration` | `CANDIDATE_PROBE` | MPA baseline relies solely on browser-native history/scroll behavior. |
| `sp09-router-a11y-focus-and-route-announcement` | `CANDIDATE_PROBE` | MPA baseline relies on browser-native document load focus reset without SPA live-region announcements. |
