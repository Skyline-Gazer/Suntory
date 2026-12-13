# WP-L5-R7 — R7 closure contract (frozen at dispatch, 2026-12-13)

Committed verbatim with the implementation in the same branch. This file is the acceptance basis for
`GATE-L5-R7`; any change requires an explicit contract delta with Owner authorization.

## 1. Identities

| Field | Value |
|---|---|
| Repository | `Skyline-Gazer/Suntory` |
| Work package | `WP-L5-R7` |
| Acceptance gate | `GATE-L5-R7` (1:1:1 with `REV-L5-R7`) |
| Base | `dev` at `d90c0e97a4c726f32178412b46ec7a6ca41f4295` |
| Branch | `feat/wp-l5-r7-llms-exports` |
| Frozen SPEC/PLAN reference | `75e2350a23ff10fd765d4845882fe490d080a7d6` |
| Authority | Owner Directive — Complete Remaining Pre-Alpha Product Scope, 2026-12-13 (room `WP-l5`, message `897ffcc0-2eba-4813-b55f-368c9d123daa`), §4.2 |

Integration into `dev` is **not** authorized by this contract. The deliverable is a candidate branch plus
independent gate and review verdicts; merge requires separate Owner integration authorization.

## 2. Requirement clauses (verbatim, frozen)

From `docs/specs/2026-12-06-l5-implementation-readiness/01-draft-product-spec.md` @ `75e2350a`:

- **F-69 (line 104):** "`llms.txt` / LLM exports | `KEEP` | Full-corpus locale-scoped `llms.txt`, `llms-full.txt`, and per-page `/posts/...md` mirrors (R7); exclude `draft`/`private`/`noindex`/`unlisted`"
- **Line 142:** "`unlisted: true`: Direct HTML route `/posts/<slug>/` built so direct links work, **excluded from ALL public discovery & listing surfaces** — post lists/pagination, `/archive/`, `/categories/`, `/tags/`, `/series/`, `/api/allPostMeta.json` (`F-82`), RSS/Atom feeds (`F-67`), sitemap (`F-68`), `llms.txt`/`llms-full.txt` (`F-69`), and Pagefind (`F-13`, `data-pagefind-ignore`)."
- **Line 143:** "Full-corpus `llms.txt`, `llms-full.txt`, and per-page `.md` mirrors (`R7`). `robots.txt` MUST NOT disallow `/_astro/` and MUST be `BASE_URL`-aware (`OD-08`), alongside base-aware `rss.xml`, `atom.xml`, and `Layout.astro` `<link rel="alternate">` discovery URLs (`#17`)."

From `docs/specs/2026-12-06-l5-implementation-readiness/03-first-stage-coding-packages.md` @ `75e2350a`, `L5-WP-11A` case 3:

- "**RED→GREEN (Publication/Feed/Index-Export, R7 Per-Page `.md` Mirrors & Static Taxonomy Alignment)**: `llms.txt`, `llms-full.txt`, per-page `/posts/...md` mirrors (`src/pages/posts/[...slug].md.ts`), `rss.xml`, `atom.xml`, `allPostMeta.json`, `/archive/`, `/categories/`, `/tags/` share the single canonical visibility predicate (locale-scoped, 0 leakage of `draft`/`private`/`noindex`/`unlisted`)"

From Issue #5 (Owner, 2026-11-30), "Mandatory R7 implementation dependency":

- "`llms.txt` and `llms-full.txt` (including locale-scoped equivalents) are mandatory product capabilities, with shared public-content filtering, Markdown export, canonical routing and incremental build consistency."

Scope note, also verbatim (line 206): `ICR-OD-15` records "per-locale sitemap splitting … deferred; core R7/R8 stay mandatory". Per-locale sitemap splitting is therefore **out of scope** for R7.

## 3. Observed state on the base commit (evidence, not requirement)

- `src/pages/posts/[...slug].md.ts:23-25` filters only `entry.data.noindex !== true`, so `unlisted` posts are emitted into `.md` mirrors — a direct deviation from F-69 and 11A case 3.
- `src/pages/llms-full.txt.ts` has no executable assertion anywhere in the repository.
- `llms.txt` and `llms-full.txt` exist only at the site root; no locale-scoped equivalents exist.
- `astro.config.mjs:99` declares `locales: { default: lang, supported: [lang] }` — the locale set is the single configured site locale, while content entries carry per-post `lang`.

## 4. Required outcomes (observable post-conditions)

1. The `.md` mirror route and both `llms` routes derive eligibility from one canonical, shared predicate
   module; no surface re-implements the filter. The predicate excludes `draft`, `private`, `noindex` and
   `unlisted` from all three surfaces.
2. `llms.txt`, `llms-full.txt` and `/posts/<slug>.md` contain zero entries for `draft`/`private`/`noindex`/`unlisted`
   posts. Direct HTML routes for `unlisted` posts are unchanged (they still build and remain reachable).
3. Locale-scoped equivalents exist for `llms.txt` and `llms-full.txt`: for each locale in the site's
   supported locale set, `/<locale>/llms.txt` and `/<locale>/llms-full.txt` are emitted, contain exactly the
   eligible posts whose `lang` is that locale, and are byte-identical to the root surface when the supported
   set is a single locale and all posts share it (root remains the default-locale surface).
4. Every URL emitted by the three surfaces is canonical and base-aware: under `BASE_URL=/blog/` the emitted
   URLs carry `/blog/` exactly once, and the root build is unchanged.
5. Incremental/duplicate-build consistency: two consecutive builds of the same tree produce identical bytes
   for the three surfaces (the surfaces themselves must not embed wall-clock values).
6. Packed consumer cleanliness: the published tarball's route set includes the locale-scoped routes, and a
   clean consumer build emits them (verified from `npm pack` output, not from the source tree).

## 5. Write scope

Allowed to modify:

- `src/pages/llms.txt.ts`, `src/pages/llms-full.txt.ts`, `src/pages/posts/[...slug].md.ts`
- a new shared predicate module under `src/utils/` (or `src/lib/`) and its wiring in the above routes only
- `scripts/` — new and existing test files that assert the above
- `docs/wp-l5-r7-contract.md` (this file, verbatim)
- `.github/workflows/build.yml` **only** to run the new/updated R7 tests (no other workflow change)

Forbidden to modify: `package.json`, `pnpm-lock.yaml`, `astro.config.mjs`, `src/content.config.ts`, feeds
(`rss.xml.ts`, `atom.xml.ts`, `feed-utils.ts`), `Layout.astro`, any Playwright spec, `scripts/perf-budget-gate.mjs`,
`docs/ROADMAP.md`, or any archived file. Do not edit `main` or `audit-and-analysis`.

## 6. TDD and evidence

- RED first: a test that fails on the base commit for each of outcomes 1–6 (the `unlisted` leak, missing
  locale routes, missing `llms-full` assertions, base-path handling, byte determinism, packed consumer route set).
  Record the RED output with the exact command and the base commit SHA.
- GREEN: the same tests pass after the change; record the output.
- Negative controls that must fire their intended predicate: an `unlisted` fixture must be absent from all three
  surfaces while its HTML route still builds; a `draft` and a `noindex` fixture likewise; a base-path build must
  fail the URL assertion if the prefix is doubled.
- Regression: `pnpm astro check`, `pnpm type-check`, `pnpm exec biome ci ./src ./scripts`, `pnpm test:security`,
  `pnpm build`, and the existing Playwright `PublicationSurfaces.spec.ts` must all pass.
- Evidence to deliver: commit SHA, tree SHA, test commands and outputs, `dist` file listing for the three
  surfaces plus locale routes, tarball member listing, and a short report of what each test asserts.

## 7. Prohibitions

Do not obtain the outcomes by: disabling or removing routes; suppressing errors; emitting placeholder or empty
locale surfaces that do not contain the locale's eligible posts; excluding `unlisted` from its HTML route;
introducing dependencies, hooks or build scripts; blanket dependency upgrades; reintroducing `private` status,
`devPrivatePreview`, encryption or Swup; adding a CLI, CMS, engine, router or AI runtime; changing the feed or
sitemap surfaces (they belong to WP-L5-R8); editing `main`, `audit-and-analysis`, or any other repository.

## 8. Gate criteria (`GATE-L5-R7`)

An independent Gate Owner, who did not write the candidate, verifies every outcome in §4 against the exact
candidate SHA by re-running the commands from the delivered tree, checks the RED evidence reproduces on the
base commit, confirms the write scope was respected, and returns one verdict with per-outcome evidence and no
unexecuted mandatory predicate.
