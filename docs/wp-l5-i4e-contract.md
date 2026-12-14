# WP-L5-I4E — contract revision 1.1 (locale-aware attachment publication)

- **Work Package:** `WP-L5-I4E` (unchanged identifier; this is a revision of the same contract, not a new work package)
- **Acceptance Gate:** `GATE-L5-I4E` (exactly one; rounds 2..N are rounds of this gate)
- **Independent Review:** `REV-L5-I4E`
- **Revision:** 1.1 — prepared 2026-12-14, **supersedes revision 1.0 entirely**
- **Superseded artefacts:** `docs/wp-l5-i4e-contract.md` (v1.0) and `docs/wp-l5-i4e-contract-delta-v1.1.md`. Both are withdrawn as the effective basis and preserved unaltered in history. The delta's scope-allowlist correction is folded into §5 below; nothing else of it survives as a separate instrument.
- **Product baseline:** `352e4388e5ee061baf090021f2416002f0d04023`, tree `4048854eab0fed325cc4780b0ee11f4472f36459`
- **Defect provenance:** reported at `ce93f708`; capture `receipts/captures/i4d-attachment-locale-gap.txt`

## 0. Authority

This revision implements the Owner directive of 2026-12-14, §C. The directive's own words bind:

> Option 1 is approved as the product requirement. Bundle attachments must follow the canonical route
> semantics of their owning post. Authorize exactly one additional bounded product WP and exactly one
> acceptance gate. … The requirements in this section constitute the authorized normative scope for
> preparing and freezing the Item 68 contract. The contract must not add new normative requirements
> without further Project Owner approval.

**No acceptance predicate in this contract exceeds §C.4's eleven.** Where this document states
something else — a preserved behaviour, an evidence standard, a scope limit — it is either a
restatement of a §C.2/§C.3 constraint or a statement of *how* a §C.4 predicate is to be verified. It
is not an additional requirement. Any evaluator who believes a clause does exceed §C must say so and
treat that clause as non-binding.

Approval binds this file's digest. A subsequently altered clause is a new revision needing its own
approval.

## 1. Baseline

Revision 1.0 recorded a baseline measured at `352e4388e`. That measurement stands and is reproduced
here, because §C.4 requires it: the defect must be shown RED against the actual defective baseline.

Capture: `receipts/captures/i4e-baseline-352e4388e.txt`, sha256
`23811e478e51380d4721eafb971a710d737b39e224e6271662d93f0a3730dcd7`; probe
`scratch/i4e-baseline-probe.mjs`, sha256
`46f7f5b1226e5e103d75d1f2e4b53e38df2ad22bc58e59f1bb503e5f67e2c700`.

| Scenario | Fixture | Destination at baseline | Page route |
|---|---|---|---|
| S1 non-default locale | `hello/index.md`, `lang: zh-CN` | `posts/hello/photo.png` | `/<locale>/posts/hello/` |
| S2 default locale | `hello/index.md`, no `lang` | `posts/hello/photo.png` | `/posts/hello/` |
| S3 two locales, one slug, one filename | `hello` (`zh-CN`), `hello-en` (`slug: hello`, `en`) | **`ATTACHMENT_COLLISION`**, build aborts | two pages |
| S4 nested, non-default locale | `hello/index.md`, `img/deep/photo.png` | `posts/hello/img/deep/photo.png` | `/<locale>/posts/hello/` |

One cause, two symptoms: the destination is built from a locale-**unqualified** route slug while the
page route is locale-qualified. S1/S4 misplace the file; S3 makes a legitimate multilingual site
unbuildable.

§C.4 also requires recovering the original capture and independently verifying the current
implementation baseline. Both are done: the original capture is at the path above and the current
baseline was re-measured at `352e4388e`, which is still `origin/dev`.

## 2. Canonical locale form

The directive's table writes `/zh-CN/…`. The product's authoritative form is **lowercase**: the site
config schema constrains every locale to `^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$`
(`src/integration/config-schema.ts:20`), the route builder emits the configured locale verbatim, and
post locales canonicalise to lowercase BCP-47 (`canonicalPostLocale` → `canonicalLocale().normalized`).
A site therefore routes a `lang: zh-CN` post at `/zh-cn/posts/hello/`.

The binding requirement is **equality with the route segment, byte for byte** — not the spelling in
the illustrative table. The locale segment must not be re-cased.

Equality is provable rather than assumed: a post receives a page only when its canonical locale equals
the configured served locale (`getSortedPostsForRoutes`), so for every post that has a page — and
every attachment-bearing entry is routable — the canonical locale and the route segment are the same
string.

§C.2 additionally requires that a **configurable default locale** keep working. The default locale is
whatever the site config declares; a site whose default is not `en` must publish its default-locale
attachments unprefixed and its other locales prefixed. This is acceptance predicate 7 and it was not
in revision 1.0.

## 3. Required behaviour

**B1.** Every bundle attachment is published at `<prefix>/posts/<routeSlug>/<reference>`, where
`<prefix>` is empty for the site's default locale and `/<locale>` for any other supported locale.
The prefix derives from the same canonical route semantics as the owning post (§C.2).

**B2.** The destination is **output-relative**, relative to the build output root, and must not
contain the site base path. With `BASE_URL=/blog/` the file lands at
`<dist>/<locale>/posts/<routeSlug>/<reference>` and is served at
`/blog/<locale>/posts/<routeSlug>/<reference>`. Public URL construction and filesystem publication
destination are distinct, and no duplicate deployment-base directory may appear in generated output
(§C.2).

**B3.** Default-locale publication is unchanged from the baseline: destination, ordering, dedup
result and copy behaviour identical.

**B4.** Identical route slugs and identical attachment filenames in different supported locales
publish to distinct destinations; neither overwrites the other and neither is served in place of the
other (§C.3, §C.4.4).

**B5.** A relative Markdown link or image reference from a generated page resolves to that post's
published attachment bytes (§C.4.3).

**B6.** Every existing guarantee is preserved unchanged: eligibility (exclusion of
`private`/`password`/`passwordHint`/`encrypted` and non-routable posts), protected-bundle boundaries
(`ATTACHMENT_PROTECTED_SOURCE`), lexical and realpath containment (`ATTACHMENT_TRAVERSAL`,
`ATTACHMENT_SYMLINK_ESCAPE`, `ATTACHMENT_BUNDLE_ESCAPE`), missing-file and non-regular-file failures,
the file-versus-directory collision rule, NFC/case-insensitive collision detection,
`ATTACHMENT_OUTPUT_COLLISION`, zero-partial-output cleanup, and the TOCTOU re-verification in
`copyAttachment` (§C.3, §C.4.5, §C.4.8).

**B7.** Nested attachment paths keep their subdirectory structure beneath the post's route, and every
currently supported reference form continues to work (§C.4.9).

**B8.** Same-realpath deduplication still applies within a post: a duplicate resolving to an
already-planned destination is reported in `deduplicated`, not published twice. A source shared
across two locales now publishes once per locale — that is B4, not a regression.

**B9.** A post whose `lang` is not among the configured supported locales receives no page; its
attachments remain orphan output and must not collide with any supported locale's route. The
Contractor records what that case produces; the Gate confirms no cross-locale collision and does not
require a policy change.

## 4. Constraints

**C1.** Reuse the authoritative post-route resolution semantics. Do not create an independent
locale-routing implementation for attachments. The locale used for the destination must come from the
same canonicalisation the route uses.

**C2.** No HTML `<base>` element, no Markdown rewriting, no author-side workaround (§C.3).

**C3.** Preserve eligibility, exclusion, visibility, path-safety, collision detection and rejection
rules exactly (§C.3).

**C4.** No compatibility aliases, redirects, or duplicate unprefixed publication (§C.3).

**C5.** Do not expand or reopen the I4-A, I4-B, I4-C or I4-D scopes, or change their contracts
(§C.3).

**C6.** No version bump, no publication, no dependency change, no CI semantics change beyond wiring
the regression test.

## 5. Scope allowlist

Writes are permitted **only** to these paths.

| Path | Why |
|---|---|
| `src/lib/attachment-containment.ts` | destination computation |
| `src/integration/attachment-publisher.ts` | enumeration supplies the locale |
| `src/utils/url-utils.ts` | only if an existing shared helper is called; prefer no change |
| `scripts/attachment-containment.test.mjs` | existing suite; its `entry()` helper masked the defect |
| `scripts/wp-l5-i4e-attachment-locale.test.mjs` | regression test |
| `scripts/content-publication-consistency.test.mjs` | call site of `planBundleAttachments`; argument addition only — its assertions, fixtures and expectations must not change |
| `package.json` | only to add a `test:wp-l5-i4e` script |
| `.github/workflows/build.yml` | only to run the new test |
| `docs/content-guide.md` | user documentation of attachment behaviour |
| `docs/wp-l5-i4e-contract.md` | revision 1.1 of this contract, committed with the code |
| `receipts/wp-l5-i4e-*.json`, `receipts/wp-l5-i4e-*.md`, `receipts/captures/*` | WP receipt and evidence |

`src/content/**`, `dist/**`, the four earlier WP contracts and their deltas, lockfiles, dependency
fields, and any workflow other than `build.yml` are out of scope. The allowlist is a permission list,
not a prohibition list: anything not named here is out of scope whether or not it is obviously related.

## 6. Acceptance predicates

These are §C.4's eleven, verbatim, each with the evidence standard this contract requires. The Gate
verifies each; a predicate without evidence is `UNVERIFIED`, not passed.

| # | §C.4 predicate | Evidence standard |
|---|---|---|
| 1 | Default-locale attachment publication remains conformant | Byte-for-byte comparison of default-locale output between baseline and candidate on the same fixture matrix |
| 2 | Non-default-locale attachments are physically published under the route corresponding to their owning post | In a real build, the attachment's parent directory **is** the generated page's directory; compared as directories, never as re-derived strings |
| 3 | Generated relative attachment links and images resolve to the intended resource bytes | Read the built HTML, resolve the reference against the page URL, confirm the bytes at the resolved path |
| 4 | Supported same-slug and same-filename combinations do not produce unintended cross-locale mixing | S3 fixture: two locales, one slug, one filename, different bytes → two files with the correct bytes each |
| 5 | Combinations prohibited by existing collision policy remain rejected | Negative control: a genuine same-locale collision still fails closed with `ATTACHMENT_COLLISION` |
| 6 | Root and non-root base-path deployments work | Two real builds of the same candidate, default base and `BASE_URL=/blog/`; destination contains no base segment in either |
| 7 | Configurable default-locale behaviour remains correct | A real build of a fixture whose configured default locale is not `en`: that locale's attachments unprefixed, others prefixed |
| 8 | Existing attachment visibility, eligibility, exclusion and path-safety requirements remain intact | The existing security and publication suites, plus targeted protected-bundle and escape controls |
| 9 | Supported nested attachment paths remain functional | Nested fixture under a non-default locale, resolved per predicate 3 |
| 10 | The actual defective baseline produces RED and the corrected candidate produces GREEN | The delivered regression test, run by the Gate itself at `352e4388e` and at the candidate, with both transcripts committed and their digests matching the files |
| 11 | Applicable existing regression suites pass | Named suites, exact commands, exit statuses and pass/fail counts |

§C.4 additionally requires **packed-consumer verification where the affected publication behaviour
forms part of the packaged theme contract**. Attachment publication runs at `astro:build:done` from
the packaged integration, so it does form part of that contract: the Gate verifies at least one
genuine packed consumer build, not only a build from the repository tree.

**Evidence standards that apply to every predicate:**

- **A1.** Predicates 2, 4, 10 are driven through the real publisher (`publishBundleAttachments`,
  which performs its own enumeration), not hand-built `BundleAttachmentEntry` objects.
- **A2.** No test may supply a `routeSlug` that production cannot produce. The masking in
  `scripts/attachment-containment.test.mjs` must be gone, and the Gate must show the production
  enumeration path is covered.
- **A3.** Every digest an evaluator reports must be computed from the file on disk, and every
  `output_sha256` recorded in a verdict must match a committed capture. Round 1 of this Gate failed
  this standard: several recorded digests matched no committed file. Round 2 captures inline stdout
  alongside each digest.
- **A4.** Mocked path construction is not evidence. Historical PASS verdicts are not inherited.

## 7. TDD

- The regression test is written first and fails for the right reason: the observed destination lacks
  the locale prefix. A RED failing on a missing import, fixture or syntax error is not a RED.
- The RED is captured at `352e4388e` with the command and exit status.
- The GREEN is captured at the candidate with the same command.
- No fabricated RED. Where a genuine RED cannot be produced for a scenario, the Contractor says so and
  gives the structural argument instead of manufacturing one.

## 8. Fail-closed conditions

The Gate fails if any of the following holds:

- Any of the eleven predicates is unverified or verified only by path construction.
- The destination locale segment differs from the route segment in case or content.
- Default-locale output changes in any way.
- An unprefixed duplicate is published for a non-default-locale post.
- A same-locale collision no longer fails closed.
- The base path appears in a destination.
- The regression test does not fail on the baseline.
- A file outside §5 changed.
- A recorded digest does not match the file it names.
- The candidate's base is not `352e4388e` or a descendant, or the working tree is not clean apart
  from `receipts/`, `docs/` and the contract commit.

## 9. Deliverables

1. The corrected implementation within §5.
2. `docs/wp-l5-i4e-contract.md` carrying revision 1.1, in the same batch as the code.
3. The regression test, driving the real publisher.
4. Documentation updated; obsolete workaround guidance removed (§C.3).
5. A WP receipt naming the last code commit, the receipt-only commits, the candidate SHA and tree, and
   every command with its exit status and digest.
6. Evidence per §6, with digests matching committed captures.
7. A PR against `dev`. **Not merged.**

## 10. Authorisation boundary

Contract preparation, validation and implementation proceed within the scope the directive approved.
This contract does **not** authorise:

- merging the PR — integration authorisation is a separate Owner decision (§C.4: "No blanket merge
  authorization is implied");
- any change to `main`, npm publication, version bump, or public deployment;
- lifecycle advancement — D-6 HOLD stands, Stage-2 stays locked;
- any change to Ordo, Officina or another repository;
- any change to the four earlier work packages or their contracts.
