# WP-L5-I4E — Locale-aware attachment publication

- **Work Package:** `WP-L5-I4E`
- **Acceptance Gate:** `GATE-L5-I4E` (exactly one; single designated Gate Owner)
- **Independent Review:** `REV-L5-I4E` (mandatory immediately after GATE output)
- **Revision:** 1.0 — frozen 2026-12-14
- **Product baseline:** `352e4388e5ee061baf090021f2416002f0d04023`, tree `4048854eab0fed325cc4780b0ee11f4472f36459`
- **Defect provenance:** `ce93f708`; `receipts/captures/i4d-attachment-locale-gap.txt`
- **Prepared by:** GC (coordination). **Implementation:** one accountable Contractor. **Acceptance:** Gate Owner + independent review, neither of them the Contractor.

This contract is frozen before implementation. It is committed to the product repository in the
same batch as the code it governs (`docs/wp-l5-i4e-contract.md`), so that the accepted artefact and
the contract that judged it share one history. Any change requires an explicit Owner amendment, a
revision bump and revalidation of every affected condition.

---

## 0. Authority

The Owner decision of 2026-12-14 on item 68, quoted verbatim:

> Owner Decision: Option 1 — publish bundle attachments under the corresponding post's locale-aware
> route. Authorize one additional, independently scoped Work Package for this defect before
> Pre-Alpha closeout.
>
> ### Contract-Based Engineering (CBE)
> Freeze the contract before implementation. Establish exactly one acceptance gate for this WP, with
> a single designated Gate Owner and independent QA.
>
> ### Required Behaviour
> The attachment publication destination MUST be derived from the same canonical route semantics as
> its owning post.
>
> | Scenario | Post URL | Attachment URL |
> |---|---|---|
> | Default locale | `/posts/hello/` | `/posts/hello/photo.png` |
> | Non-default locale | `/zh-CN/posts/hello/` | `/zh-CN/posts/hello/photo.png` |
> | Non-root base path | `/blog/zh-CN/posts/hello/` | `/blog/zh-CN/posts/hello/photo.png` |
>
> The examples assume the existing routing policy leaves the default locale unprefixed. Preserve the
> approved routing policy rather than introducing a new one.
>
> ### Implementation Constraints
> - Reuse the authoritative post-route resolution logic. Do not introduce an independent
>   locale-routing implementation for attachments.
> - Preserve relative attachment references without requiring Markdown rewriting, HTML `<base>`
>   elements, or author-side workarounds.
> - Preserve existing attachment eligibility, visibility, exclusion, collision-detection and
>   path-safety semantics.
> - Do not introduce compatibility aliases, redirects or duplicate unprefixed publication unless
>   separately authorized.
> - Keep the four previously authorized WPs and their acceptance contracts unchanged.
> - Update affected documentation and remove the workaround once the corrected behaviour has been
>   verified.
>
> ### Acceptance Gate
> The single acceptance gate MUST verify:
> 1. Default-locale attachment publication remains unchanged.
> 2. Non-default-locale attachments are physically published under their owning post's canonical
>    route.
> 3. Identical post slugs and attachment filenames across supported locales do not cause overwrites
>    or cross-locale resource leakage.
> 4. Relative Markdown links and image references resolve successfully against actual generated
>    pages.
> 5. Root and non-root base-path deployments both work.
> 6. Existing publication visibility and attachment security policies remain intact.
> 7. Nested attachment paths and other currently supported attachment-reference forms remain
>    functional.
> 8. The regression test fails against the defective baseline and passes against the corrected
>    candidate.
> 9. Relevant existing regression suites pass against the final candidate.
>
> ### Execution and Closeout
> Use `ce93f708` and `receipts/captures/i4d-attachment-locale-gap.txt` as defect provenance.
> Independently establish the current implementation baseline before dispatch. Apply TDD and
> independent QA. Require machine-verifiable evidence from the real publisher, generated build
> output and runtime resource resolution. Use fail-closed acceptance. Do not inherit historical PASS
> verdicts or treat mocked path construction as sufficient behavioural evidence.
>
> This authorization covers contract preparation and implementation of this bounded WP only.
> Existing merge and Pre-Alpha closeout authorization boundaries remain unchanged.

---

## 1. Baseline, measured (not inherited)

GC measured the current implementation at `352e4388e` on 2026-12-14 by driving the real publisher
(`publishBundleAttachments`, which performs its own bundle enumeration) against synthetic content
roots. Capture: `receipts/captures/i4e-baseline-352e4388e.txt`, sha256
`23811e478e51380d4721eafb971a710d737b39e224e6271662d93f0a3730dcd7`; probe
`scratch/i4e-baseline-probe.mjs`, sha256
`46f7f5b1226e5e103d75d1f2e4b53e38df2ad22bc58e59f1bb503e5f67e2c700`.

| Scenario | Fixture | Measured destination | Page route |
|---|---|---|---|
| S1 non-default locale | `hello/index.md`, `lang: zh-CN` | `posts/hello/photo.png` | `/<locale>/posts/hello/` |
| S2 default locale | `hello/index.md`, no `lang` | `posts/hello/photo.png` | `/posts/hello/` |
| S3 two locales, same slug, same filename | `hello` (`zh-CN`) and `hello-en` (`slug: hello`, `en`) | **throws `ATTACHMENT_COLLISION`** naming `en/hello` and `zh-cn/hello` | two pages |
| S4 nested, non-default locale | `hello/index.md`, `img/deep/photo.png` | `posts/hello/img/deep/photo.png` | `/<locale>/posts/hello/` |

Two symptoms follow from one cause. The destination is built as
`posts/${routeSlug}/${reference}` from a locale-*unqualified* `routeSlug`, while the page route is
locale-qualified:

- **S1/S4** — a relative link from a non-default-locale page resolves under the locale prefix and
  does not find the file. There is no `<base>` element and no relative-link rewriting, so nothing
  corrects it.
- **S3** — two locales legitimately sharing a post slug and an attachment filename collide on one
  physical output path, so the build fails closed. A multilingual site cannot publish that pair.

**The existing unit test does not catch this.** `scripts/attachment-containment.test.mjs` builds its
entries with `routeSlug: qualifiedId`, so its "locale-qualified destinations" case passes a
locale-qualified route slug that production never supplies. It is a mock of path construction, and
the Owner's directive excludes exactly that as behavioural evidence.

---

## 2. Canonical locale form (binding clarification)

The Owner's table writes `/zh-CN/…`. The product's authoritative form is **lowercase**: the site
config schema constrains every locale to `^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$`
(`src/integration/config-schema.ts:20`), the route builder emits the configured `servedLocale`
verbatim, and post locales are canonicalised to lowercase BCP-47
(`canonicalPostLocale` → `canonicalLocale().normalized`, `src/lib/content-identity.ts:242`). A site
therefore routes a `lang: zh-CN` post at `/zh-cn/posts/hello/`.

Consequences the Contractor and Gate must both honour:

- The attachment's locale segment must be **byte-identical** to the post's route segment. It is
  lowercase, and it must not be re-cased, title-cased or "corrected" to the spelling in the Owner's
  illustrative table.
- The Owner's example is illustrative of *shape*, not of case. The binding requirement is
  **equality with the route**, whatever the configured form is.
- Equality is provable rather than assumed: a post receives a page only when its canonical locale
  equals the configured `servedLocale` (`getSortedPostsForRoutes`), so for every post that has a
  page — and every attachment-bearing entry is routable — the canonical locale and the route
  segment are the same string.

---

## 3. Required behaviour (normative)

**B1.** The publication destination of every bundle attachment is derived from the same canonical
route semantics as its owning post. Concretely, for a routable post whose route is
`<prefix>/posts/<routeSlug>/`, every attachment of that bundle is published at
`<prefix>/posts/<routeSlug>/<reference>`, where `<prefix>` is empty for the default locale and
`/<locale>` for any other locale.

**B2.** The destination is **output-relative** (relative to the build output root). It must not
contain the site base path. With `BASE_URL=/blog/` the file still lands at
`<dist>/<locale>/posts/<routeSlug>/<reference>` and is served at
`/blog/<locale>/posts/<routeSlug>/<reference>`; the base path is applied by the server/URL layer,
not baked into the destination. (This is already true of the unprefixed case and must stay true.)

**B3.** Default-locale publication is byte-for-byte unchanged: destination, ordering, dedup result
and copy behaviour are identical to the baseline.

**B4.** Identical route slugs and identical attachment filenames in different supported locales
publish to distinct destinations and neither overwrites nor is served in place of the other.

**B5.** A relative Markdown link or image reference from a generated page resolves to the published
file: for a page at `<prefix>/posts/<routeSlug>/`, `photo.png` and `img/deep/photo.png` resolve to
the published attachment of that same post.

**B6.** Every existing guarantee is preserved unchanged: eligibility (`readBundle`'s exclusion of
`private`/`password`/`passwordHint`/`encrypted` and non-routable posts), protected-bundle
boundaries (`protectedPost`, `ATTACHMENT_PROTECTED_SOURCE`), lexical and realpath containment
(`ATTACHMENT_TRAVERSAL`, `ATTACHMENT_SYMLINK_ESCAPE`, `ATTACHMENT_BUNDLE_ESCAPE`), the
missing/non-regular-file failures, the file-versus-directory collision rule, NFC/case-insensitive
collision detection, the output-collision guard (`ATTACHMENT_OUTPUT_COLLISION`), the zero-partial-
output guarantee, and the TOCTOU re-verification in `copyAttachment`.

**B7.** Nested attachment paths keep their subdirectory structure beneath the post's route
(`<prefix>/posts/<routeSlug>/img/deep/photo.png`), and every currently supported reference form
continues to work.

**B8.** Same-realpath deduplication still applies where it applied before: a duplicate that resolves
to an already-planned destination within the same post is reported in `deduplicated`, not published
twice. A shared source file referenced from two different locales now legitimately publishes once
per locale — that is B4, not a regression.

**B9.** A post whose `lang` is not among the configured supported locales is a pre-existing
out-of-scope condition: it receives no page, and its attachments remain orphan output. The
destination must not collide with any supported locale's route. The Contractor must record what
that case now produces; the Gate must confirm it creates no cross-locale collision and must not
require a policy change for it.

---

## 4. Implementation constraints (binding)

**C1.** Reuse the authoritative post-route resolution logic. Do not introduce an independent
locale-routing implementation for attachments. The locale value used for the destination must come
from the same canonicalisation the route uses — the canonical locale already computed for the
bundle entry is acceptable; a second, parallel locale parser is not.

**C2.** Do not rewrite Markdown, do not add an HTML `<base>` element, and do not require any
author-side workaround.

**C3.** Preserve eligibility, visibility, exclusion, collision-detection and path-safety semantics
exactly as listed in B6.

**C4.** Do not introduce compatibility aliases, redirects, or duplicate unprefixed publication
unless separately authorised. In particular, do not publish both `posts/x/a.png` and
`zh-cn/posts/x/a.png` for one non-default-locale post.

**C5.** The four previously authorised work packages and their acceptance contracts
(`docs/wp-l5-i4a-contract.md`, `docs/wp-l5-i4b-contract.md`, `docs/wp-l5-i4c-contract.md`,
`docs/wp-l5-i4d-contract.md` and their deltas) stay unchanged.

**C6.** No version bump, no publication, no dependency change, no change to CI semantics beyond
wiring the new regression test if needed.

---

## 5. Scope allowlist

Writes are permitted **only** to these paths. Anything else is out of scope and fails the Gate.

| Path | Why |
|---|---|
| `src/lib/attachment-containment.ts` | destination computation |
| `src/integration/attachment-publisher.ts` | bundle enumeration supplies the locale |
| `src/utils/url-utils.ts` | only if an existing shared helper must be called; prefer no change |
| `scripts/attachment-containment.test.mjs` | existing suite; its `entry()` helper masks the defect |
| `scripts/wp-l5-i4e-attachment-locale.test.mjs` | new regression test (preferred) |
| `package.json` | only to add a `test:wp-l5-i4e` script |
| `.github/workflows/build.yml` | only to run the new test |
| `docs/content-guide.md` | user documentation of attachment behaviour |
| `docs/wp-l5-i4e-contract.md` | this contract, committed with the code |
| `receipts/wp-l5-i4e-*.json` / `receipts/wp-l5-i4e-*.md` | WP receipt |

`src/content/**`, `dist/**`, the four earlier WP contracts, `docs/wp-l5-*-contract-delta-*.md`,
`package.json` dependency fields, lockfiles, workflows other than `build.yml`, and any file outside
this table are out of scope.

---

## 6. Acceptance criteria

The Owner's nine criteria (§0) are binding and are not restated or weakened here. In addition, the
Gate must satisfy the following, because the Owner's directive forbids mocked path construction as
behavioural evidence:

**A1.** Criterion 8 is demonstrated with a regression test that **drives the real publisher**
(`publishBundleAttachments`) against a real content root, not hand-built `BundleAttachmentEntry`
objects. The test must be shown RED against `352e4388e` (or the frozen baseline commit) and GREEN
against the candidate, with both transcripts captured and the exact commands recorded.

**A2.** The existing unit test's masking must be removed or justified: after the change, no test may
supply a locale-qualified `routeSlug` that production cannot produce. If the helper is kept, the
Gate must show that the production enumeration path is covered by A1's test.

**A3.** Criterion 2 is verified on a **case-sensitive** filesystem by comparing directories, not
strings: the attachment's parent directory must be the same directory as the generated page's
`index.html` for that post in the real build output. Re-deriving the expected path from the same
code under test is not acceptable evidence.

**A4.** Criterion 4 is verified against **actual generated pages**: the built HTML for a
non-default-locale post is read, the relative reference is resolved against the page URL, and the
resulting output file is confirmed present. A path-construction assertion alone does not satisfy it.

**A5.** Criterion 5 is verified with two real builds of the same candidate: default base and
`BASE_URL=/blog/`, each checked for the physical output path and the served URL relationship, and
each confirming that the destination contains no base-path segment.

**A6.** Criterion 3 is verified with the S3 fixture shape (two locales, one slug, one filename,
different bytes) producing two distinct files with the correct bytes in each, plus a negative
control that a genuine same-locale collision still fails closed with `ATTACHMENT_COLLISION`.

**A7.** Criterion 9 names the exact suites run, their commands, and pass/fail counts. At minimum:
`test:content-publication`, `test:security`, the attachment suite, and the CI job that runs them.

**A8.** The Gate records the candidate's exact SHA and tree, and confirms the commit's parent chain
reaches `352e4388e` (the base must not be stale).

**A9.** Documentation: the Gate confirms the affected documentation states the corrected behaviour
and that no "link from the site root" workaround remains anywhere in scope.

---

## 7. TDD requirements

- The regression test is written first and must fail for the **right reason**: the observed
  destination lacks the locale prefix. A RED that fails on a missing import, a missing fixture or a
  syntax error is not a RED.
- The RED transcript is captured from the frozen baseline commit, with the command and exit status.
- The GREEN transcript is captured from the candidate, same command.
- No fabricated RED. If a genuine RED cannot be produced for some scenario, the Contractor must say
  so and give the structural argument instead of manufacturing one.

---

## 8. Evidence requirements

Machine-verifiable, reproducible from the delivered tree, and recorded with command, exit status and
content digest:

1. Real-publisher probe output at baseline and at candidate.
2. Real `pnpm build` output (default base) with the published attachment paths and the generated
   page paths.
3. Real `BASE_URL=/blog/ pnpm build` output, same shape.
4. Runtime resolution: the built page's relative reference resolved against the page URL and the
   target file confirmed on disk.
5. The regression test's RED and GREEN transcripts.
6. The named suites' commands and results.

Mocked or hand-built path construction is not evidence. Historical PASS verdicts are not inherited.

---

## 9. Fail-closed conditions

The Gate fails if any of the following holds:

- Any acceptance criterion is unverified or verified only by path construction.
- The destination locale segment differs from the route segment in case or content.
- Default-locale output changes in any way.
- An unprefixed duplicate is published for a non-default-locale post.
- A same-locale collision no longer fails closed.
- The base path appears in a destination.
- The regression test does not fail on the baseline.
- A file outside the §5 allowlist changed.
- The candidate's base is not `352e4388e` or a descendant, or the working tree is not clean apart
  from `receipts/` and the contract commit.

---

## 10. Deliverables

1. The corrected implementation, within §5.
2. `docs/wp-l5-i4e-contract.md` — this contract — in the same batch.
3. A new regression test driving the real publisher.
4. Documentation updated; workaround removed.
5. A WP receipt naming the candidate SHA and tree, the last code commit, and the receipt-only commit.
6. Evidence per §8.
7. A PR against `dev`. **Not merged.**

---

## 11. Authorisation boundary

This contract authorises contract preparation and implementation only. It does **not** authorise:

- merging the PR (separate Owner authorisation required);
- any change to `main`, npm publication, version bump, or public deployment;
- lifecycle advancement — Pre-Alpha remains active and Stage-2 stays locked;
- any change to Ordo, Officina or another repository;
- any change to the four earlier work packages or their contracts.

The PR is delivered ready for merge and stops there.
