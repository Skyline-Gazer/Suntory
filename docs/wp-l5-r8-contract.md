# WP-L5-R8 — R8 closure contract (frozen at dispatch, 2026-12-13)

Committed verbatim with the implementation. This file is the acceptance basis for `GATE-L5-R8`; any change
requires an explicit contract delta.

## 1. Identities

| Field | Value |
|---|---|
| Repository | `Skyline-Gazer/Suntory` |
| Work package | `WP-L5-R8` |
| Gate / review | `GATE-L5-R8` / `REV-L5-R8` (1:1:1) |
| Base | `dev` at `d90c0e97a4c726f32178412b46ec7a6ca41f4295` |
| Branch | `feat/wp-l5-r8-multilingual-publishing` |
| Frozen SPEC/PLAN | `75e2350a23ff10fd765d4845882fe490d080a7d6` |
| Authority | Owner Directive 2026-12-13, §4.3 |
| Dependency | `WP-L5-R7` closed (gate PASS, review SUPPORTED at `d17b9ce45`) |

Integration is not authorized by this contract.

## 2. Requirement clauses (verbatim, frozen)

Issue #5, "R8 downstream dependency (Owner 2026-11-30)": "Consume #15 approved Multilingual Publishing, SEO &
GEO Contract: mandatory multilingual sitemap and RSS/Atom, canonical/translation/metadata consistency across
HTML and R7 exports, accurate dates, stable feed IDs, visibility/security, deterministic outputs and native-first
reuse. Exact topology and optional feeds/extensions await SPEC/PLAN."

`01-draft-product-spec.md` @ `75e2350a`:

- **Line 143:** "Feeds emit uniform locale-qualified URNs `urn:post:<declaredId>:<locale>` (`isPermaLink="false"`,
  BCP-47 lowercase, RFC 8141 canonical uppercase pct-encoding, no default-locale exception). Full-corpus
  `llms.txt`, `llms-full.txt`, and per-page `.md` mirrors (`R7`). `robots.txt` MUST NOT disallow `/_astro/` and
  MUST be `BASE_URL`-aware (`OD-08`), alongside base-aware `rss.xml`, `atom.xml`, and `Layout.astro`
  `<link rel="alternate">` discovery URLs (`#17`)."
- **Line 142:** "`unlisted: true`: Direct HTML route `/posts/<slug>/` built so direct links work, **excluded from
  ALL public discovery & listing surfaces** — … RSS/Atom feeds (`F-67`), sitemap (`F-68`) …"
- **Line 206:** `ICR-OD-15` — "per-locale sitemap splitting … deferred; core R7/R8 stay mandatory."
- **ICR-OD-03:** "`timeZone` defaults `"UTC"` with bare-date end-of-day semantics."

`03-first-stage-coding-packages.md` @ `75e2350a`, `L5-WP-11A`:

- Case 1: feeds emit uniform locale-qualified URNs (as line 143).
- Case 3: `rss.xml`, `atom.xml` share the single canonical visibility predicate, 0 leakage of
  `draft`/`private`/`noindex`/`unlisted`.
- Independent QA: "verify … `urn:post:<declaredId>:<locale>` output in built `dist/rss.xml` and
  `dist/atom.xml`."

## 3. Required outcomes (observable post-conditions)

1. **Locale-scoped feeds.** For each locale in the supported locale set, `/<locale>/rss.xml` and
   `/<locale>/atom.xml` are emitted and contain exactly the eligible posts whose canonical locale is that
   locale. The root `rss.xml`/`atom.xml` contain only the default locale's posts — they must no longer mix
   locales. On a single-locale site, locale feeds are byte-identical to the root feeds.
2. **Multilingual sitemap.** One sitemap contains every public route across all locales; each URL entry carries
   its `hreflang` alternates and its canonical URL. No per-locale sitemap splitting (`ICR-OD-15`).
3. **Canonical/translation consistency.** HTML pages emit `<link rel="alternate" hreflang="…">` for each locale
   variant plus `x-default`, grouped by `declaredId`; the canonical URL on an HTML page equals the URL emitted
   for the same post in feeds, sitemap and the R7 `llms` exports. All are `BASE_URL`-aware.
4. **Stable feed identity in built output.** `dist/rss.xml` and `dist/atom.xml` contain `urn:post:<declaredId>:<locale>`
   with `isPermaLink="false"`, lowercase BCP-47, canonical percent-encoding, no default-locale exception; the
   existing `scripts/content-identity.test.mjs` runs in CI and asserts it.
5. **Deterministic output.** Two consecutive builds of the same tree produce byte-identical `rss.xml`,
   `atom.xml`, sitemap and feeds; no wall-clock value is emitted. `lastBuildDate` (if kept) derives from content
   (`max(updated, published)`), and the registered non-determinism entry in `scripts/perf-budget-gate.mjs` is
   removed or updated to match.
6. **Accurate dates.** Feed dates follow `ICR-OD-03` (`timeZone` default `UTC`, bare-date end-of-day), asserted
   by test.
7. **Taxonomy and pagination coverage** (REV-L5-R7 finding R2). Playwright asserts that `draft`, `private` and
   `unlisted` posts are absent from pagination page 2 and from real `/categories/<x>/` and `/tags/<x>/` pages,
   not only from the home page and archive query URLs.

`noindex` behaviour on on-site listings is **explicitly out of scope** here: spec line 141 keeps `noindex` posts
in listings while 11A case 3 says zero leakage across `/archive/`, `/categories/`, `/tags/`. That conflict is
pending Owner adjudication; do not change it in either direction.

## 4. Write scope

Allowed: `src/pages/rss.xml.ts`, `src/pages/atom.xml.ts`, `src/pages/rss.astro`, `src/pages/atom.astro`,
`src/utils/feed-utils.ts`, `src/integration/theme-sitemap.mjs` (+ its `.d.mts`), `astro.config.mjs` (sitemap
configuration only), `src/layouts/Layout.astro` (alternate/canonical links only), `scripts/lib/content-identity.ts`,
`scripts/content-identity.test.mjs`, new tests under `scripts/`, `scripts/perf-budget-gate.mjs` (only the
non-determinism registration for feeds), Playwright specs under `tests/`, `.github/workflows/build.yml` (test
invocation only), `docs/wp-l5-r8-contract.md`.

Forbidden: `package.json`, `pnpm-lock.yaml`, the R7 `llms` routes and `src/utils/llms-exports.ts`,
`src/content.config.ts`, `docs/ROADMAP.md`, `main`, `audit-and-analysis`, any other repository. No dependency
additions or upgrades.

## 5. TDD and evidence

RED on the base for outcomes 1–7 (the base mixes locales in root feeds, has no locale feeds, no hreflang, no
dist-level URN assertion, emits a wall-clock `lastBuildDate`, and lacks taxonomy/pagination coverage). GREEN on
the candidate. Negative controls: an `unlisted` post must be absent from every feed and from the sitemap while
its HTML route builds; a `draft` post absent everywhere; a doubled `BASE_URL` prefix must fail the URL
assertion; two builds must differ if a wall-clock value is reintroduced (control on the determinism test).

Evidence: RED/GREEN commands and output, `dist` listings for feeds/sitemap at `/` and `BASE_URL=/blog/`,
sitemap excerpt showing hreflang alternates, tarball check, and the regression set (`astro check`, `type-check`,
`biome ci`, `test:security`, `check:links`, `build`, Playwright).

## 6. Gate criteria

An independent Gate Owner verifies each outcome at the exact candidate SHA by re-executing the commands,
confirms RED reproduces on the base, checks scope, and returns one verdict with per-outcome evidence and no
unexecuted mandatory predicate.
