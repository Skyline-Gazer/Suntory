# Performance Baseline (`Performance_Budget = B`)

L5-WP-11C pins the product performance baseline and the measurement
methodology for every frozen ceiling. The machine-checked gate is
[`scripts/perf-budget-gate.mjs`](../scripts/perf-budget-gate.mjs); the frozen
ceiling table lives in `PERFORMANCE_BUDGET` there and is exercised by
`scripts/perf-budget-gate.test.mjs` in CI.

## Frozen ceilings (Owner-adjudicated Option B)

| Metric | Ceiling | Source |
| --- | --- | --- |
| Router JS (shipped bundles) | `0 B` (hard invariant) | ICR-OD-10 = D |
| Router CSS delta (`@view-transition` block, gz) | `<= 1.0 KB` (1024 B) | ICR-OD-10 = D |
| Critical CSS (render-blocking `<link rel=stylesheet>`, gz union) | `<= 35 KB` (35000 B) | `Performance_Budget = B` |
| Scale-300 build wall clock | `<= 30 s` (L5 product target) | `Performance_Budget = B` |
| Post HTML median (raw bytes) | `<= 50 KB` | `Performance_Budget = B` |
| Post HTML max (raw bytes) | `<= 150 KB` | `Performance_Budget = B` |
| Determinism diff count | `0` | SP-07 discipline |
| Clock-leak count | `0` | SP-07 discipline |

## Pinned runner class, fixture, and toolchain

- **Runner class**: GitHub Actions `ubuntu-latest` (2-core hosted runner at
  baseline; record the actual class in the gate verdict JSON per run — the
  verdict's `context.runnerClass` field).
- **Fixture**: the repository demo content tree (`src/content/posts`,
  currently 16 posts including one leaf bundle). Scale-300 (`OUT-0498`
  shape: 300 posts, 200 en + 100 ja, 100 translation pairs, `archive.pageSize:
  10`, `feeds.limit: 20`) is built externally with the same toolchain when the
  scale-300 timing row is evaluated; the CI gate carries the root-path build
  timing as the standing proxy (`scale300BuildWallMs` in the verdict).
- **Toolchain (pinned at baseline)**: Node `v24.22.3`, Astro `7.4.14`,
  pnpm `12.23.0`, Pagefind (postbuild indexing). Record the versions observed
  per run in `context.toolchain`; the fingerprint toolchain block
  (`scripts/lib/build-fingerprint.ts`) makes toolchain drift invalidate the
  content hash.
- **Build instant**: deterministic feeds/publish stamps accept
  `SUNTORY_BUILD_INSTANT` (ISO-8601) — when unset, wall-clock time is used and
  the clock-leak telemetry row is what exposes it.

## Cold/warm methodology

1. **Cold**: remove `.astro/`, `node_modules/.astro/`, and `dist/`; run
   `BASE_URL=/ pnpm build`; record wall clock.
2. **Warm**: keep both Astro caches; run the same build again; record wall
   clock. The dual CI cache restore
   (`.github/workflows/build.yml`, `Restore dual Astro caches` step) replays
   the warm condition on hosted runners.
3. **Determinism**: two cold builds with identical inputs (same commit tree,
   same env) diffed recursively after normalizing content-hash filenames; the
   diff count is `determinismDiffCount`. A follow-up cold build without the
   caches must produce byte-identical output to the warm build (SEC-R11-14d:
   `0` stale cache residue).
4. **Contention reporting**: never compare timings across concurrent load.
   Report runner contention by including the run's total job minutes and
   whether other matrix lanes ran concurrently; treat wall-clock regressions
   under 10% on shared runners as noise and re-run before failing the gate.

## Measured baseline (2026-12-09, local 8-core, uncontended)

| Metric | Measured | Verdict vs ceiling |
| --- | --- | --- |
| Cold build wall clock | `44.5–46.4 s` | scale-300 fixture differs; standing proxy |
| Warm build wall clock (dual cache) | `28.7–29.3 s` | under the `30 s` product target |
| Critical CSS (landing page, gz) | `35.62 KB` (`_..B1ALX-2b` 2.40 KB + `MainGridLayout` 33.22 KB) | **over** the `35 KB` ceiling by 0.62 KB |
| Router JS | `0 B` | PASS |
| Router CSS delta (gz) | within `transition.css` router block, < `1.0 KB` | PASS |
| Post HTML median (raw) | `257,208 B` (251 KiB) | **over** the `50 KB` ceiling (dev demo content ships full-theme pages) |
| Post HTML max (raw) | `1,071,317 B` (`posts/markdown-mermaid`) | **over** the `150 KB` ceiling |
| Determinism diff count | `30 / 33` HTML pages differ between identical builds (SSR banner subtitle random) | telemetry |
| Clock-leak count | `1` (`rss.xml` `lastBuildDate` wall-clock stamp) | telemetry |

## Registered baseline debt (outside the WP-11C write scope)

The WP-11C write scope is `.github/workflows/build.yml`, `package.json`
(exports map), the fingerprint/perf-gate libraries and tests, and this
document. Three baseline debts were measured by the new telemetry but their
fixes live in other packages' write scopes; they are registered, not silently
waived:

1. **Critical CSS +35.62 KB gz (ceiling 35 KB)** — `MainGridLayout.css`
   aggregates the full Tailwind output for the whole theme. Trimming it is a
   theme-architecture task (CSS chunking / page-class splitting), not a
   WP-11C file.
2. **Post HTML median 257 KB / max 1.07 MB raw (ceilings 50 / 150 KB)** — the
   demo pages inline 124 SVG icons (56 KB), duplicate the sidebar for mobile
   (34 KB), and embed expressive-code output. Byte-budget work belongs to the
   layout/component packages.
3. **Determinism / clock leaks** — `src/utils/banner-visibility-utils.ts:59`
   (`getRandomSubtitle()` SSR `Math.random()`) and
   `src/pages/rss.xml.ts:46` (`lastBuildDate` from `new Date()`). Both are
   WP-11A-scope files; until they are pinned (deterministic pick / build
   instant), the gate runs its determinism rows in telemetry mode and the
   counts stay visible in every verdict.

The gate fails closed on missing telemetry and on any byte/time ceiling
exceeded; it switches the determinism rows to hard failures with
`strictDeterminism: true` (the default for the pure `evaluateBudget` API),
which CI adopts the moment the registered sources are fixed.

## Manual WCAG 2.1/2.2 AA pre-GA checklist

Automated checks (Playwright RH-28 landmarks, axe in the E2E suite) are a
mandatory zero-violation floor, **not** WCAG conformance. Before GA, a manual
audit must sign off on:

- [ ] Keyboard navigation across all routes (skip-to-main reaches `<main>`,
      focus is visible on every interactive element).
- [ ] Focus-order restoration across `@view-transition` cross-document
      navigations (focus lands at the document top, not mid-list).
- [ ] Screen-reader announcement of route changes and of the code-group
      expand/collapse controls.
- [ ] Visual contrast of text, buttons, and the banner overlays in light and
      dark themes at the configured hue range.
- [ ] `prefers-reduced-motion` disables the view-transition animations and
      the background carousel (verified manually with OS emulation).
- [ ] Zoom/reflow at 200% and at 320 px width without loss of content.
