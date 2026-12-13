# WP-L5-I4A contract — content discovery and listing surfaces (2026-12-13)

Frozen acceptance contract for `WP-L5-I4A`, bound 1:1:1 to `GATE-L5-I4A` and `REV-L5-I4A`.
Base: Suntory `dev` `b8d42713d3d5cd4bbfadb6cfa183e39c9302aabc`.
Owner authority: D-4 extension answer of 2026-12-13 (all 13 applicable adoption fixes from the
38-candidate register), grouped into five bounded WPs; this is group A.

Upstream provenance: `CuteLeaf/Firefly`, baseline pin `5de25c40`. Adopted fixes: PR #741
(`fc3665246a00dd6e2409a7a5b737ec476254df25`, open), PR #380
(`10253b742afcfa6088839cccac947b78b4a14c9a`, closed), PR #390
(`d964d6ae10157786df5c4e61b6cfecf8043bd960`, closed). Every adopted behavior below is traceable
to one of those diffs; no other upstream behavior is in scope.

---

## 1. Scope

Exactly these product paths may change, plus new test and fixture files:

- `src/components/layout/CategoryBar.astro`
- `src/collections.ts`
- `src/plugins/remark-wiki-link.js`
- `src/pages/[...page].astro`
- `src/lib/post-visibility.ts`
- `src/utils/content-utils.ts`
- `src/utils/llms-exports.ts`
- `src/utils/feed-utils.ts`
- `src/integration/theme-sitemap.mjs`
- `src/pages/api/allPostMeta.json.ts`
- `src/components/common/Markdown.astro` and/or the call sites that set `ignorePagefind`
  (only if item D requires it)
- `src/components/layout/PostCard.astro`
- `src/components/layout/PostPage.astro` (only if a caller must pass `updated`)
- `package.json` (`scripts` entries only, if a new test script is added)
- `.github/workflows/build.yml` (additive only, if the new test must run in CI)
- `docs/wp-l5-i4a-contract.md` (this file, byte-identical)
- new files under `scripts/`, `src/components/features/`, `tests/`, and fixture posts under the
  existing fixture content directory

Any other path is a scope violation. `starter/` is explicitly out of scope.

---

## 2. Atomic requirements

### A. Category sentinel collision (upstream PR #741, CategoryBar part)

- **A1.** The archive pill and the "more / categories" pill must be identified by a dedicated
  attribute `data-special-pill="archive"` and `data-special-pill="categories"` respectively. They
  must not carry any `data-category-name` value. No value of `data-category-name` may be treated
  as special.
- **A2.** `initialActive` must receive the special-pill kind explicitly (e.g.
  `initialActive(categoryName, kind?)`) and must not compare `categoryName` against
  `"__archive__"` or `"__categories__"`. The strings `__archive__` and `__categories__` must not
  appear anywhere in `CategoryBar.astro` after this change.
- **A3.** The client script's two highlight paths (the `isCategories` branch and the
  `isArchive && !hasTag && !hasUncategorized` branch) must select by
  `[data-special-pill="…"]`, not by `[data-category-name="…"]`.
- **A4.** Retained behavior: the home pill is active on the home path; the archive pill is active
  on the archive path when no tag or uncategorized filter applies; the categories pill is active
  on `/categories`; a real category pill is active on its own category page; on a post page the
  post's category pill is soft-active.
- **A5.** New behavior: when a real category is named `__archive__` or `__categories__`, that
  category's pill highlights only itself and never activates the archive or categories pill. On
  the archive page exactly one pill is active. On `/categories` exactly one pill is active.
- **A6.** Query-string driven highlighting (`?category=`, `?tag=`, `?uncategorized=`) keeps its
  current behavior for real categories.

### B. Tag and category key normalization (upstream PR #741, schema part)

- **B1.** In `src/collections.ts`, the posts `tags` schema must trim every entry, drop entries
  that are empty after trimming, and deduplicate per post, so that tag counts, tag URLs and
  category aggregation all use one key. `tags: ["  foo ", "foo", ""]` must yield exactly
  `["foo"]`.
- **B2.** The posts `category` schema must trim the value; an empty or whitespace-only category
  must normalize to `""`; `null` must keep its current handling.
- **B3.** Schema strictness is retained: unknown keys are still rejected, the legacy `private`
  rejection and the encryption-key fail-closed behavior are unchanged, `published: z.date()` is
  unchanged, and every other field keeps its current validation.
- **B4.** `src/plugins/remark-wiki-link.js` reads raw frontmatter through gray-matter and bypasses
  the schema transform. Its wiki-link card must apply the same trim, empty-drop and dedupe to
  `tags`, and the same trim to `category`, so a preview card and the rendered post agree on the
  tag set.
- **B5.** `starter/src/content.config.ts` is not modified by this WP. This is a recorded
  limitation, not a defect.

### C. Pagination device-class switch (upstream PR #741, pagination part)

- **C1.** In `src/pages/[...page].astro`, the hardcoded `const responsiveEnabled = true` branch
  and its stale `// ${siteConfig.pagination.responsive}` comment must be removed. The
  `device-mobile` / `device-tablet` / `device-desktop` class is applied on `DOMContentLoaded`
  unconditionally, and the debounced resize handler replaces it across breakpoints.
- **C2.** Retained behavior: the device class is present on `body`, and the `.pagination-info`
  rules at `src/styles/main.css:668-681` apply. This item changes no behavior; it must be
  classified honestly (see §4), never as fabricated RED.

### D. Future-dated posts excluded from discovery (upstream PR #380)

- **D1.** A post whose `published` is later than the build-time clock must be excluded from every
  discovery, listing and export surface: homepage and pagination, archive listing, categories
  listing and every category page, tags listing and every tag page, series listing and every
  series page, related posts, RSS, Atom, LLM exports, per-page Markdown mirrors, sitemap,
  Pagefind, and `allPostMeta.json`.
- **D2.** The post's direct route and its attachments (including its OG image) remain available:
  a request for its route returns the rendered post. This matches upstream #380, which filters
  listings only.
- **D3.** A post whose `published` is at or before the build clock is unaffected on every surface.
- **D4.** The comparison is against the build-time clock, not a hardcoded date. It must be
  evaluated once per build so that a single build cannot produce a surface that disagrees with
  another.
- **D5.** The existing visibility model is preserved exactly and additively: `draft`, `unlisted`
  and `noindex` semantics, the R12 noindex conformance behavior, and locale isolation are
  unchanged. A future-dated post that is also `noindex` or `unlisted` stays excluded from the
  union of both rule sets.
- **D6.** The condition lives in one shared predicate in `src/lib/post-visibility.ts` and every
  surface uses it. No surface may re-implement the date comparison inline. Surfaces that read raw
  frontmatter rather than collection entries (`src/integration/theme-sitemap.mjs`) must use the
  same predicate.
- **D7.** A future-dated post's title, URL or slug must not appear in the prev/next navigation of
  a post that is itself listed. If this cannot be achieved without changing accepted unlisted
  neighbor behavior, stop and report rather than widening the change.
- **D8.** No new configuration key, no opt-out flag, no environment variable.

### E. Updated date on list cards (upstream PR #390)

- **E1.** `src/components/layout/PostCard.astro` must accept the `updated` prop, pass it to
  `PostMetadata`, and must not pass `hideUpdateDate={true}`.
- **E2.** A list card shows the updated date exactly when `updated` exists and differs from
  `published`; otherwise it shows only `published`. `PostMeta.astro` already implements that
  predicate and is not changed.
- **E3.** `src/components/layout/PostPage.astro` already passes `updated`; no caller change is
  required unless a caller omits it, in which case that caller must pass it.
- **E4.** No new configuration key.

---

## 3. Acceptance surfaces and their level

Each requirement is verified at the level named here. A requirement proven only at a lower level
than named is unproven.

| Req | Level | What must be shown |
| --- | --- | --- |
| A1–A3 | production build HTML | archive page and `/categories` page HTML: special pills carry `data-special-pill`, carry no `data-category-name`, and the sentinel strings are absent from the component source |
| A4–A5 | production build HTML | with a fixture category named `__archive__`: exactly one `data-active` pill on the archive page and exactly one on `/categories`; that category's own page highlights its own pill |
| A6 | browser (Playwright) | `?category=` still highlights the matching real category |
| B1–B3 | unit | the collection schema, imported directly, applied to synthetic frontmatter |
| B4 | unit | the wiki-link card builder applied to raw frontmatter with padded, duplicated and empty tags |
| C1–C2 | production build HTML + browser | device class present on `body`; the script no longer contains `responsiveEnabled`; `.pagination-info` rule still applies at a mobile viewport |
| D1 | production build output | for a post dated `2099-01-01`: absent from `dist/index.html`, every pagination page, the archive page, `dist/categories/**`, `dist/tags/**`, `dist/series/**`, every `rss.xml` and `atom.xml`, every `llms.txt`/locale llms export, every per-page `.md` mirror, `sitemap-*.xml`, the Pagefind index, and `allPostMeta.json` |
| D2 | production build output | `dist/<route>/index.html` exists for that post, and its OG image exists |
| D3 | production build output | a post dated `2020-01-01` is present on every surface listed in D1 |
| D5 | existing suites | R12 noindex conformance, R8 publication, content-publication-consistency and locale isolation stay green unchanged |
| D7 | production build HTML | a listed post's rendered prev/next links never point at the future-dated post |
| E1–E2 | production build HTML | a list card for a post with `updated` ≠ `published` renders the updated date; a card for a post with no `updated` renders only the published date |

---

## 4. TDD classification

- A4/A5, B1/B2/B4, D1/D2/D3, E1/E2 are behavior changes and require genuine RED before GREEN:
  the failing assertion must fail for the intended predicate, not for a missing fixture or a
  build error, and the RED capture must be retained.
- C1/C2 change no behavior. Classify as `NOT_VERIFIED_ORDER` with a regression test proving the
  retained behavior. Do not manufacture a RED.
- Each test must include a negative control that fires its own predicate: a category name that is
  not special, a tag that needs no trim, a post dated in the past, a card without `updated`.

---

## 5. Prohibited

No version bump, no dependency or lockfile change, no `starter/` change, no CI matrix change, no
deployment or credentials change, no unrelated refactor, no restoration of removed features, no
new configuration key for any of these behaviors, no `main` merge, no registry publication.

---

## 6. Retained obligations

Every existing test suite must stay green without weakening an assertion:
`pnpm astro check`, `pnpm type-check`, `pnpm exec biome ci ./src ./scripts`, `pnpm test:security`,
`pnpm check:links`, `pnpm build`, `pnpm exec playwright test`, `pnpm test:content-publication`,
`pnpm test:package-boundary`, `pnpm test:links`, `pnpm test:workspace-binding`. If a new fixture
forces an exact-count assertion in an existing suite to change, the change may touch only the
count and must be reported with the reason; a weakened predicate is a FAIL.

---

## 7. Evidence

For every requirement: the command, its exit code, the log path under the worker's own scratch,
and the digest of the log. Every digest is recomputed from the file after it is written; a
digest reported before the file is final is a process defect.

---

## 8. Deliverables

One branch, one pull request against `dev`, this contract committed byte-identically at
`docs/wp-l5-i4a-contract.md`. The Contractor does not merge. `GATE-L5-I4A` accepts or fails the
exact candidate SHA; `REV-L5-I4A` reviews the gate. Integration into `dev` is authorized after
both, subject to required CI.
