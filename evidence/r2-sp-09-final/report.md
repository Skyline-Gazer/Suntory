# B2-W6-SP09-FINAL — Final Navigation, Cross-Document View Transitions & Progressive MPA Verification Report (`poc.9`)

## Gate Verdict

**`GATE_VERDICT = PASS`**

- **Work package**: `B2-W6-SP09-FINAL` (`r2/sp-09-final`, allowlist `evidence/r2-sp-09-final/**`)
- **Owner L4 ruling**: **`ICR-OD-10 = D`** (`GH #15#issuecomment-7468573713`) — CSS-only cross-document `@view-transition`, mandatory `0 B` client router JS, `<= 1.0 KB` gzip router CSS delta
- **Frozen candidate tarball**: `suntory-theme-0.0.0-poc.9.tgz`
  - **SHA-256**: `896ed2d009e50f25c33ca9bdc7b755914387d0804d1331c17ac9912d93fd8410`
  - **Size**: `49225` bytes
  - **Qualification lineage**: `origin/r2/sp-09-final@3214be0fc` (`docs/evidence/r2-qpkg-poc9/`)
- **Runtime**: Node `v24.22.3`, Astro `7.4.13`, Headless Chromium `159.0.8154.6` (Playwright)
- **Consumer fixture**: E-R2-002 reconciled consumer fixture (explicit OUT-0342 `id:` frontmatter on the 5 feed posts) installed in isolated `/tmp` directory outside the repository
- **Assertions summary**: **9 PASS**, **1 `N/A_BY_DESIGN`** (SPA persistent-shell assertions per `ICR-OD-10 = D`; zero binding or security gates waived), **0 FAIL**

---

## 1. Static & Dev/Build Parity Verification

### 1.1 Built Output (`astro build`)

- **Output inventory**: `37` dist files (`18` HTML pages, feeds, sitemaps, `llms.txt`, `llms-full.txt`, `index-export.json`, Markdown mirrors, `.suntory/attachments-manifest.json`).
- **Built `dist/index.html` SHA-256**: `d095ce664bc368efc94bc5b2f6aba077d0db28a429b51c63bf7220c654fc2ae2`.
- **CSS `@view-transition` emission**: `18/18` HTML pages emit `<style>` containing `@view-transition{navigation:auto}` and `@media (prefers-reduced-motion:reduce){@view-transition{navigation:none}::view-transition-old(root),::view-transition-new(root){animation:none}}`.
- **Router CSS payload**: **`293 B` raw / `152 B` gzip** (`14.8%` of the `1024 B` gzip ceiling; `Base.astro` source `<style>` is `456 B` raw / `179 B` gzip).
- **Zero router JS invariant**: **`0 B` router JS**, `0` `_astro/*.js` bundles, `0` external CSS bundles, **`0` executable `<script>` tags** across all 18 HTML pages (only declarative `<script type="application/ld+json">` structured data).

### 1.2 Live `astro dev` HTTP Parity

- Verified live `astro dev` HTTP `200` responses on `5/5` routes (`/`, `/posts/hello/`, `/ja/posts/hello/`, `/archive/`, `/about/`).
- Every `astro dev` response serves inline `<style>` containing both `@view-transition { navigation: auto; }` and `@media (prefers-reduced-motion: reduce) { @view-transition { navigation: none; } }`, confirming **100% dev/build parity**.

### 1.3 Subpath (`base: "/blog"`) Build Verification

- Built with `base: "/blog"` into isolated `dist-subpath`: `37` dist files, `18` HTML pages.
- Audited all `74` internal `<a href="/...">` links across `18` HTML pages: **`0` broken unprefixed root links** (all prefixed with `/blog/...`).
- `18/18` `<link rel="canonical">` URLs prefixed with `https://poc.example.com/blog/...`.
- `18/18` HTML pages emit inline `@view-transition` CSS with **`0` broken root-absolute stylesheet paths**.

---

## 2. Headless Chromium Browser Verification (Served `dist/`)

### 2.1 Supported Browser Mode (`9` Navigation Cycles)

- **CSSOM verification**: `@view-transition { navigation: auto; }` and `@media (prefers-reduced-motion: reduce) { @view-transition { navigation: none; } }` verified active in `document.styleSheets` on all `10` visited route states (`/` -> `/posts/hello/` -> `/ja/posts/hello/` -> `/archive/` -> `/archive/page/2/` -> `/tags/ai/` -> `/about/` -> `/` -> `/ja/` -> `/ja/archive/`).
- **Zero runtime errors / zero script traffic**: `0` console errors, `0` page errors, `0` Chromium `script` network requests across all cycles.
- **100% `<head>` metadata synchronization**: On every visited route, `<html lang>`, `<link rel="canonical">`, `<meta property="og:url">`, `<meta name="robots">`, `<link rel="alternate" hreflang="...">`, and `<script type="application/ld+json">` matched expected route metadata.
- **History Back / Forward**: `page.goBack()` (`/ja/archive/` -> `/ja/`) and `page.goForward()` (`/ja/` -> `/ja/archive/`) accurately updated pathname, `<html lang="ja">`, and canonical URL.
- **Forward scroll reset**: Scrolled `/` to `600px` (`window.scrollY === 600`), clicked `/archive/`, and verified `window.scrollY === 0` after navigation (`600px -> 0px`).
- **Accessibility (focus & landmarks)**: Verified semantic landmarks (`<header>`, `<nav>`, `<main>`, single `<h1>`) on every route, clean `document.activeElement` reset to `BODY` on document navigation, and keyboard `Tab` focus landing on the first interactive `<header>` link (`<a href="/">`).
- **Non-CWV timing note**: Measured local HTTP navigation cycle durations averaged `73.97 ms` (max `146.80 ms`). **This is a local navigation/transition cycle wall-clock duration only and MUST NOT be conflated with Core Web Vitals (`LCP`, `INP`, `CLS`).**

### 2.2 Reduced-Motion Mode (`prefers-reduced-motion: reduce`)

- Under Playwright `reducedMotion: "reduce"`, verified `window.matchMedia("(prefers-reduced-motion: reduce)").matches === true` and `@view-transition { navigation: none; }` active in `document.styleSheets` across `5` routes (`/`, `/posts/hello/`, `/archive/`, `/about/`, `/`).
- Navigation completed cleanly with `0` animation errors, `0` console/page errors, and `0` script requests.

### 2.3 Progressive Pure MPA Fallback

- Simulated an unsupported browser by stripping `<style>` blocks containing `@view-transition` at the HTTP server layer **and** launching Chromium with `javaScriptEnabled: false`.
- Verified `8` routes (`/` -> `/posts/hello/` -> `/ja/posts/hello/` -> `/archive/` -> `/archive/page/2/` -> `/tags/ai/` -> `/about/` -> `/`), canonical tags, interactive link clicks (`/archive/`), and Back/Forward history navigation work identically with zero JavaScript dependency.

---

## 3. SPA-Only Persistent-Shell Assertions (`N/A_BY_DESIGN`)

Per Owner L4 ruling **`ICR-OD-10 = D`** (`GH #15#issuecomment-7468573713`), Suntory adopts CSS-only cross-document `@view-transition` with `0 B` client router JS rather than a client-side SPA router (such as Swup):

- **Empirical evidence**: In headless Chromium, `typeof window.swup === "undefined"` on every route, and `window.__MPA_MARKER = "initial-home-marker"` set on `/` was `null` after navigating to `/posts/hello/`, confirming full document loads with browser-native cross-document view transitions.
- **Classification**: SPA-only persistent-shell assertions (`window.swup`, persistent DOM/JS shell retained across navigations) are explicitly recorded as **`N/A_BY_DESIGN`** (`sp09-final-spa-persistent-shell`).
- **No gate waivers**: The `9/9` executable SP-09-FINAL checks passed and directly verified navigation, `@view-transition` CSSOM, `astro dev`/`astro build` parity, subpath `/blog` routing, `<head>` metadata synchronization, reduced-motion behavior, Progressive Pure MPA fallback, and the SP-09 focus/landmark accessibility subset (`<header>`, `<nav>`, `<main>`, single `<h1>`, `BODY` focus reset, and initial keyboard `Tab` progression — not full WCAG/axe conformance). General binding (`r2/poc9-binding-regression`), Q-PKG packaging (`docs/evidence/r2-qpkg-poc9`), full accessibility/performance-budget (`r2/sp-11-budget-gate`), and security (`SP-10`/`SP-12`) gates remain **not waived** and are enforced by their dedicated `poc.9` gates.

---

## 4. Executed Verification Commands & Exit Statuses

All verification commands were executed in isolated `/tmp/b2-w6-sp09-final` (without modifying `/home/ian/workspace/Suntory` or `poc/shared-poc/**`) and exited with status `0`:

| # | Command | Scope Verified | Exit Status |
|---|---|---|---|
| 1 | `sha256sum suntory-theme-0.0.0-poc.9.tgz && stat -c '%s %n' suntory-theme-0.0.0-poc.9.tgz` | Immutable tarball SHA-256 (`896ed2d0...`) & size (`49225` B) | `0` |
| 2 | `npm install --no-audit --no-fund ../suntory-theme-0.0.0-poc.9.tgz` | Clean consumer install of `suntory-theme-0.0.0-poc.9.tgz` + `astro@7.4.13` | `0` |
| 3 | `npm run build` (after E-R2-002 OUT-0342 `id:` reconciliation on the 5 feed posts) | Root static build (`37` dist files, `18` HTML pages, `293 B` raw / `152 B` gz CSS, `0 B` router JS) | `0` |
| 4 | `npx astro dev --host 127.0.0.1 --port 4391` + HTTP probes (`/`, `/posts/hello/`, `/ja/posts/hello/`, `/archive/`, `/about/`) | Live `astro dev` HTTP `200` + inline `@view-transition` & reduced-motion parity (`5/5` routes) | `0` |
| 5 | `npx astro build --config astro.subpath.config.mjs` (`base: "/blog"`, `outDir: "./dist-subpath"`) | Subpath build (`18` HTML pages, `74/74` `/blog/`-prefixed links, `18/18` canonicals, `0` broken root stylesheets) | `0` |
| 6 | `node /tmp/b2-w6-sp09-final/verify-sp09-final.mjs` (Playwright Chromium `159.0.8154.6`) | `9` supported navigation cycles, CSSOM `@view-transition`, `<head>` sync, Back/Forward, `600px -> 0px` scroll reset, landmarks/Tab focus, reduced-motion mode (`5` routes), Pure MPA fallback (`8` routes, JS disabled + `@view-transition` stripped), and SPA persistent-shell `N/A_BY_DESIGN` check | `0` |
| 7 | `cd evidence/r2-sp-09-final && sha256sum -c SHA256SUMS` | Evidence bundle integrity (`assertions.tsv`, `metrics.json`, `report.md` -> `3/3 OK`) | `0` |

---

## 5. Evidence Bundle

| File | Description |
|---|---|
| `report.md` | This verification report (`GATE_VERDICT = PASS`) |
| `assertions.tsv` | Machine-readable assertion ledger (`9 PASS`, `1 N/A_BY_DESIGN`, `0 FAIL`) |
| `metrics.json` | Structured metrics for static build, `astro dev`, subpath `/blog`, supported Chromium (9 cycles), reduced-motion, and Pure MPA fallback |
| `SHA256SUMS` | SHA-256 checksums verified via `sha256sum -c SHA256SUMS` |
