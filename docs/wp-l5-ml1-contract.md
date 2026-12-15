# WP-L5-ML1 contract — multilingual content routing and locale isolation (2026-12-13)

Frozen acceptance contract for `WP-L5-ML1`, bound 1:1:1 to `GATE-L5-ML1` and `REV-L5-ML1`.
Base: the `dev` head stated in the dispatch message, verified by `git ls-remote` before any change.
Owner authority: D-3 of the 2026-12-13 directive — multilingual scope is confirmed and mandatory
within Pre-Alpha, and where genuine topology gaps remain the smallest necessary residual deliverable
is authorized.

This WP closes the topology gap recorded in
`receipts/d3-multilingual-topology-verification-2026-12-13.md`. It does not re-open R7 or R8.

---

## 1. Why this WP exists, in the product's own terms

The SPEC deferred the exact multilingual topology: `01-draft-product-spec.md` `ICR-OD-15` says
"per-locale sitemap splitting … deferred; core R7/R8 stay mandatory", and the R8 contract records
that "exact topology and optional feeds/extensions await SPEC/PLAN". R7 and R8 therefore delivered
the locale *export* layer only: locale-scoped feeds, locale-scoped `llms` exports, a locale-qualified
feed URN, and `hreflang` alternates.

What was never built is the locale *routing* layer. At the base commit:

- `src/pages/posts/[...slug].astro` emits `{ params: { slug } }` — no locale parameter.
- `getPostUrlBySlug` (`src/utils/url-utils.ts:46-50`) returns `/posts/<slug>/` for every post.
- `getRawSortedPosts`, `getTagList`, `getCategoryList` and `getSortedPostsForRoutes`
  (`src/utils/content-utils.ts:60-67, 156-170, 291-295, 318-322`) filter on visibility only.
- The only `[locale]` routes in the tree are `[locale]/llms.txt.ts` and `[locale]/llms-full.txt.ts`.

The observable defect: a post whose `lang` is not the default locale is published at the
default-locale URL shape, and its `hreflang` alternate claims a locale the URL does not encode. That
is the cross-locale substitution D-3 prohibits. This contract fixes it and nothing else.

---

## 2. The topology this contract fixes

- The default locale is served **unprefixed**: `/posts/<slug>/`, `/`, `/archive/`, `/tags/`,
  `/categories/`, `/series/`.
- Every other supported locale is served **prefixed**: `/<locale>/posts/<slug>/`, `/<locale>/`,
  `/<locale>/archive/`, and so on.
- A post's locale comes from its existing `lang` frontmatter through the existing
  `canonicalPostLocale(post, default)`; this WP adds no new field and no new configuration key.
- `/rss.xml`, `/atom.xml`, `/llms.txt`, `/llms-full.txt` keep their current meaning: the default
  locale. `/<locale>/…` for those stays as R8 built it.

This is the smallest scheme that satisfies every D-3 condition. A locale switcher, translated
navigation and per-locale sitemap files are **not** in scope.

---

## 3. Write scope

Exactly these paths may change, plus new test and fixture files:

- `src/utils/url-utils.ts` — the locale-aware post URL builder
- `src/utils/content-utils.ts` — locale-parameterised listing and taxonomy predicates
- `src/lib/post-visibility.ts` — only if a locale-aware helper belongs beside the visibility
  predicates; the existing predicates' behaviour must not change
- `src/pages/posts/[...slug].astro`, `src/pages/posts/[...slug].md.ts`
- `src/pages/[...page].astro`, `src/pages/archive.astro`, `src/pages/tags/index.astro`,
  `src/pages/categories/index.astro`, `src/pages/series/index.astro`
- `src/pages/tags/[...tag].astro`, `src/pages/categories/[...category].astro` if they exist at the
  base; if a taxonomy has no per-term route, do not create one
- `src/pages/[locale]/` — new locale-prefixed route files mirroring the unprefixed ones
- `src/components/controls/ArchivePanel.astro`, `src/components/layout/PostPage.astro`,
  `src/components/misc/RecommendedPost.astro`, `src/components/misc/SeriesNav.astro`
- `src/pages/atom.astro`, `src/pages/rss.astro`, `src/pages/llms.txt.ts`,
  `src/pages/llms-full.txt.ts`
- `src/utils/feed-utils.ts`, `src/layouts/Layout.astro` — alternate and canonical hrefs only
- `src/integration/theme-sitemap.mjs` — only if its `serialize`/`filter` must follow the new URLs
- `src/plugins/remark-wiki-link.js` — only if internal link resolution must become locale-aware
- `docs/wp-l5-ml1-contract.md` (this file, byte-identical)
- new files under `scripts/`, `tests/`, `src/components/features/`
- `package.json` (`scripts` entries only) and `.github/workflows/build.yml` (additive only) if a new
  suite must run in CI

Any other path is a scope violation. In particular: no new configuration key, no change to the
content schema, no change to the feed URN scheme, no change to any visibility predicate's decision
for a given post, and no change to `src/config/siteConfig.ts`'s `lang` semantics.

---

## 4. Atomic requirements

- **M1 — Route generation.** Every content route that serves a post, the home page, pagination, the
  archive, a tag index or term page, a category index or term page, and the series index emits a
  locale parameter. The default locale produces the unprefixed path it produces today; every other
  supported locale produces the same path under `/<locale>/`. The unprefixed and prefixed route sets
  are generated by the same code path, not by duplicated page files where a shared
  `getStaticPaths` will do.

- **M2 — One locale-aware URL builder.** `getPostUrlBySlug` is replaced or superseded by a builder
  that takes a locale and returns the correct URL for it, respecting `BASE_URL`. Every call site
  listed in §3 uses it. No call site may construct a post URL by string concatenation.

- **M3 — Locale-isolated discovery.** The listing and taxonomy predicates take a locale and return
  only that locale's posts. The home page, pagination, the archive, tag and category indexes and
  term pages, and the series index each show only the locale they are serving. The visibility
  predicate is unchanged and composes with the locale filter: `draft`, `unlisted`, `noindex` and
  future-dated behaviour stay exactly as they are for a given post.

- **M4 — Canonical and alternates.** Each page's `<link rel="canonical">` is its own locale's URL.
  `<link rel="alternate" hreflang>` still groups by `declaredId` across locales with `x-default`
  pointing at the default-locale variant, and each alternate's `href` is that variant's own locale
  URL. The canonical URL for a post equals the URL the same post carries in `rss.xml`, `atom.xml`,
  `llms.txt`, `llms-full.txt` and the sitemap.

- **M5 — Feeds and exports follow the routes.** Locale-scoped feeds and `llms` exports keep their
  current membership rules and their URNs, and their entry URLs equal the HTML canonical for the
  same post. A non-default-locale post's feed entry points at `/<locale>/posts/<slug>/`.

- **M6 — Sitemap.** One sitemap contains every public route across all locales, each entry carrying
  its `hreflang` alternates and its canonical URL. No per-locale sitemap splitting (`ICR-OD-15`).

- **M7 — No cross-locale substitution, and collision safety.** A post is served only at its own
  locale's URL. Two posts in different locales may share a slug only because their routes differ by
  the locale segment; two posts in the same locale with the same slug fail the build closed, with a
  diagnostic naming the slug and the locale and not echoing file content. A non-default-locale post
  must not be reachable at an unprefixed URL.

- **M8 — Single-locale invariance.** With `locales.supported` containing one locale and no post
  declaring a different `lang`, the built output is byte-identical to the build of the base commit.
  Prove it by building both trees and comparing `dist/` recursively, excluding nothing.

- **M9 — Retained visibility behaviour.** Every visibility decision from R12 and I4-A is preserved:
  `draft` has no production route, `unlisted` keeps its direct URL and stays out of listings, feeds,
  sitemap and indexes, `noindex` keeps its direct URL and on-site listings while staying out of
  sitemap, feeds, `llms` exports, per-page Markdown mirrors, Pagefind and `allPostMeta.json`, and a
  future-dated post stays out of every discovery and export surface while keeping its direct route.
  These are asserted per locale, not only for the default locale.

- **M10 — No new burden for a single-locale site.** No new configuration key, no new frontmatter
  field, no build step, and no change to the starter's configuration.

---

## 5. Acceptance surfaces and their level

| Req | Level | What must be shown |
| --- | --- | --- |
| M1 | built artifact | a post in the default locale exists at `/posts/<slug>/index.html`; a post in a non-default locale exists at `/<locale>/posts/<slug>/index.html` and not at `/posts/<slug>/` |
| M2 | unit + built artifact | the builder returns the right URL for each locale with and without `BASE_URL`; every call site's rendered href matches |
| M3 | built artifact | a two-locale fixture: each locale's home, page 2, archive, tag and category pages list only that locale's posts |
| M4 | built artifact | canonical and each alternate href for a translated pair, on both locale variants |
| M5 | built artifact | a non-default-locale post's entry URL in `/<locale>/rss.xml`, `/<locale>/atom.xml`, `/<locale>/llms.txt` and `/<locale>/llms-full.txt` equals its HTML canonical |
| M6 | built artifact | the sitemap contains both locale URLs for a translated pair, each with alternates |
| M7 | build failure + built artifact | a same-locale duplicate slug fails the build with the named diagnostic; a two-locale fixture builds; the non-default post is absent from the unprefixed path |
| M8 | build comparison | recursive `diff -r` of the two `dist/` trees is empty |
| M9 | built artifact | each visibility case asserted per locale |
| M10 | diff review | no new config key, no schema change, `starter/` untouched |

---

## 6. TDD

Every requirement in §4 that changes behaviour (M1, M2, M3, M4, M5, M6, M7) requires genuine RED
before GREEN: the failing assertion must fail for its intended predicate, the capture must be
retained with its command line and the shell's own exit status, and the item's GREEN must be a
separate run. M8 and M10 are verification-only; classify them honestly and do not manufacture a RED.
Every test needs a negative control that fires its own predicate — an unprefixed path that must 404,
a default-locale listing that must not contain a foreign-locale post, an alternate that must not
point at the wrong locale.

Fixtures for the two-locale case are new content files under the existing content tree, clearly
named, and they must not appear in the shipped default configuration's discovery surfaces once the
suite is done — if a fixture must be routable, it must be `unlisted` or `noindex` so the default
site's listings are unchanged, and M8's byte-identical comparison must still hold for the
single-locale tree.

---

## 7. Prohibited

No version bump, no dependency or lockfile change, no `starter/` change, no content-schema change, no
new configuration key, no feed URN change, no per-locale sitemap split, no locale switcher UI, no
translated navigation, no content translation, no CI matrix change, no deployment or credentials
change, no unrelated refactor, no `main` merge, no registry publication, no change to any visibility
decision, no change to the site's visible default output for a single-locale site.

---

## 8. Retained obligations

Every existing suite stays green without a weakened assertion: `pnpm astro check`,
`pnpm type-check`, `pnpm exec biome ci ./src ./scripts`, `pnpm test:security`, `pnpm check:links`,
`pnpm build`, `pnpm exec playwright test`, `pnpm test:content-publication`,
`pnpm test:package-boundary`, `pnpm test:scheduled-discovery`, `pnpm test:wp-l5-i4a-schema`,
`pnpm test:links`, and every R7/R8/R12/I4-A suite. A suite that asserts the current unprefixed URL
for a non-default-locale post is asserting the defect; change the assertion and say which one you
changed and why.

---

## 9. Evidence

For every requirement: command, exit code, log path under the worker's own scratch, and the digest of
the log computed after it is final. For M8, the two build commands and the `diff -r` exit status.

---

## 10. Deliverables

One branch, one pull request against `dev`, this contract committed byte-identically at
`docs/wp-l5-ml1-contract.md`. The Contractor does not merge. `GATE-L5-ML1` accepts or fails the exact
candidate SHA; `REV-L5-ML1` reviews the gate. Integration follows the I4-A/I4-B rules.
