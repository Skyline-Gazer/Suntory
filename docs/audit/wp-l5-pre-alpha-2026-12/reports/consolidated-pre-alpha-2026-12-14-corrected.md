# Consolidated Pre-Alpha closeout — 2026-12-14

Answer to the Owner decision of 2026-12-13, "Pre-Alpha Integration and Remaining Contract Closure",
archived verbatim at `dispatch/owner-decision-pre-alpha-integration-2026-12-13.md` (sha256
`399768354009f5de949dd543a377f40894447034b8fab2cbbb469bfe18524b25`). It reports the eight items that
decision names, in its order.

Every identity and digest below was read from the object or the file on disk during this closeout, not
carried from an earlier report. Where a value I previously reported was wrong, the correction and the
superseded value are recorded in §9 rather than quietly replaced.

`dev` is at `352e4388e5ee061baf090021f2416002f0d04023` (tree
`4048854eab0fed325cc4780b0ee11f4472f36459`). The chain from `d90c0e97` is ten merges, each with its
first parent the previous `dev` head and its second parent the accepted candidate:

| PR | WP | Candidate head | Merge on `dev` | Merge tree |
| --- | --- | --- | --- | --- |
| #130 | R7 | `d17b9ce45` | `4e81cbe09` | `40cf93516` |
| #131 | R8 | `d8d633304` | `2b0b1cb5e` | `af13f33a8` |
| #133 | R8 round 3 | `b6acaa96d` | `c8c1c2170` | `461ffd2fd` |
| #134 | R12 noindex | `ed1a1720a` | `029999473` | `9f8d25cb9` |
| #135 | R9 round 3 | `1220f70cd` | `b8d42713d` | `0d1f9cf7c` |
| #136 | I4-A | `7be3b8f2f` | `289f40dc5` | `f99aa54d1` |
| #137 | I4-B | `9a1868aee` | `dd404b35b` | `b5216f611` |
| #138 | ML1 | `11977d34b` | `bbebca08e` | `aee29232` |
| #139 | I4-C | `aa3272dd6` | `ce93f7085` | `0de582e5` |
| #140 | I4-D | `b46d376c3` | `352e4388e` | `4048854e` |

PR #140 was merged with `--match-head-commit b46d376c3`, and the merge's tree `4048854e` equals both
the precomputed merge tree and the tree `GATE-L5-I4D` accepted. All six required post-merge checks
succeeded at `352e4388e`: `audit`, `quality`, `Astro Check` and `Astro Build` for Node 22 and Node 24.
The integration regressions on the merged tree gave 94 tests, 87 passes, 0 failures and 7 skips — the
seven being the packed ML1 assertions, which skip without `ML1_PACKED_DIST` and are not a failure. The
integration record is `/home/ian/orca/workspaces/Suntory/seapen/.scratch/pr140-integration.md`,
sha256 `7ff3c953e29d9a0495e5c4ee748e50dc7fcf4e8c7411c377d4209cd8e8d6158f`.

---

## 1. R7/R8 integration identities and post-merge verification

R7 (PR #130, head `d17b9ce45`) merged as `4e81cbe09`, tree `40cf93516`. R8 (PR #131, head
`d8d633304`) merged as `2b0b1cb5e`, tree `af13f33a8`. Both merge trees equalled their precomputed
merge trees and their accepted candidate trees.

**The R8 post-merge run was not green, and this is the case the directive warned about.** Run
`49074198271` "Build and Check" failed on job `150954364593` "Astro Build for Node.js 22" at the step
"Test multilingual feeds and sitemap from the packed theme": `not ok 3` "R8.3 HTML, feeds, sitemap and
llms agree on canonical URLs and translations", `error: 'llms.txt'`, assertion at
`scripts/r8-publication.test.mjs:86`. Node 24 passed the same step, and Astro Check 22/24, `quality`
and `audit` passed. Both branches had been green on their own.

It was remediated inside the same round, not waived. PR #133 (head `b6acaa96d`, then `b6acaa96d`'s
corrected successor, two changed paths, test-only) fixed the R8.3 assertion to select the llms surface
by canonical locale; `GATE-L5-R8` round 3 and `REV-L5-R8` round 3 followed, and it merged as
`c8c1c2170`, tree `461ffd2fd`, with all six required checks green post-merge.

The lesson is recorded rather than asserted away: individually green branches did not imply a green
combined product, the post-merge run caught it, and the remedy was a corrected candidate plus a fresh
gate and review — not an override.

## 2. R9 evidence re-adjudication, bounded correction, independent acceptance and integration

R9's original candidate `3c0d011f` (PR #132) was **re-adjudicated, not accepted**. The re-adjudication
found the round-2 test harness defective in a way that made its `PASS` meaningless for outcome O-03:
one pack directory for both artifacts, so the second `npm pack` overwrote the first and the two
reported artifact digests were two readings of the same file; pnpm never exercised, though the outcome
claims both package managers; and no rebuild after upgrade and no build after rollback. That record is
`reports/r9-readjudication-digest-reconciliation-2026-12-13.md`, sha256
`10760631da50d9657ce7eb6cc5b87a30e4cc6685842beb99ea4b4efa34f55ae8`.

The directive's clause "reconcile the three incorrect worker-reported receipt digests against
authoritative on-disk evidence" is discharged in Part B of the same record: three worker-reported
digests did not match the files on disk, the on-disk value is stated as authoritative in each case, and
no historical receipt was altered to make itself right.

The bounded correction is PR #135 (head `1220f70cd`), accepted by `GATE-L5-R9` round 3 and
`REV-L5-R9`, and merged as `b8d42713d`, tree `0d1f9cf7c`, with all six required checks green. GitHub
reports PR #132 as merged against that same commit because #135's branch carried `3c0d011f` as an
ancestor; `3c0d011f` is an ancestor of `dev`, so R9's original content and its correction both reached
`dev` through one merge. Item 59, "R9 closure", is closed.

## 3. Noindex amendment and affected acceptance results

Owner decision D-2 fixed the normative visibility semantics: `draft` has no route; `unlisted` is
reachable by direct URL only and excluded from listings, search and discovery; `noindex` keeps direct
access and on-site listings but is excluded from sitemap, RSS/Atom, LLM exports, markdown mirrors,
Pagefind and `allPostMeta.json`; where flags coexist the most restrictive wins. It supersedes the
WP-L5-11A case-3 reading.

Implemented as PR #134 (head `ed1a1720a`), merged `029999473`, tree `9f8d25cb9`, all six required
checks green post-merge. Its acceptance is carried in CI by the step "WP-L5-R12 noindex amendment
conformance (outcomes 3–6)", which passed at the merge and passes at the current head. `GATE-L5-R12`
and `REV-L5-R12` both closed on the amended basis; the affected earlier reading is superseded in the
record, not reinterpreted.

## 4. Multilingual topology completion status

D-3 is met on the surfaces it names, with one genuine residual that is an Owner decision rather than a
defect.

ML1 (PR #138, head `11977d34b`, merged `bbebca08e`, tree `aee29232`) is where the routing topology was
built and verified: a configurable default locale with unprefixed routes for it and `/<locale>`-prefixed
routes for the others; locale-isolated content and discovery; canonical URLs per locale; locale-scoped
feeds and LLM exports; a multilingual sitemap; and reciprocal `hreflang`. The seven packed ML1
assertions that carry the route-path and locale-isolation claims were confirmed on genuine packed
consumer builds — twice independently, by the `GATE-L5-I4D` and `REV-L5-I4D` sessions — from archives
taken at both the named base and the exact head, not from an ordinary `dist/`.

Four bounded work packages carried the remaining multilingual-adjacent fixes, each naming its upstream
provenance: I4-A (#380 scheduled discovery, #390 updated-date display, #741 category sentinel and
responsive pagination), I4-B (#423 nav icons, #650 iOS link colours, #736 tablet sidebar, #743 focus
and `aria-current`), I4-C (#742 pagefind init and panzoom listener multiplication), I4-D (#745 UTF-8
mailto, #744 Bilibili failure state, #747 LQIP regeneration).

**Residual topology gap, escalated and not fixed unilaterally.** A post's page URL now carries its
locale, but its bundle attachments are published at `posts/<slug>/<file>` with no locale segment. I
measured this at `ce93f708` with the real publisher: a `lang: zh-CN` bundle at `content/posts/hello/`
plans and publishes `photo.png` to `posts/hello/photo.png` while its page is `/zh-CN/posts/hello/`.
Capture: `receipts/captures/i4d-attachment-locale-gap.txt`. That is item 68, set to Needs you, with
the recommendation that non-default-locale attachments be published under `/<locale>/posts/<slug>/`.
D-3 authorises "the smallest necessary residual deliverable" where a genuine gap remains; this one
changes public URLs, so the choice is the Owner's.

## 5. Issue #4 candidate dispositions and applicable adoption results

The authorized twelve were not where the work was. `reports/issue4-equivalence-2026-12-13.md`
(sha256 `f95d29cf0a698048e7b2dd290b53c942dea9b9fd8aa0e0ce688a61c030cc329c`) records both registers
verified at their exact SHAs: the twelve-row targeted-verification register yields 8 `BLOCKED`,
3 `OUT_OF_SCOPE`, 1 `EQUIVALENT_IMPLEMENTED` and 0 `APPLICABLE`; the separate 38-row adoption register
yields 15 `APPLICABLE`, 3 `EQUIVALENT`, 14 `OUT_OF_SCOPE`, 2 `OBSOLETE_AFTER_TRIM` and 4 `BLOCKED`.
The thirteen bounded scopes built from the applicable subset are the four work packages in §4 plus
#739 and #746, and all thirteen are accounted for:

- #739 (`minimumReleaseAgeExclude` in `pnpm-workspace.yaml`) is **not applicable**: `minimumReleaseAge`
  is configured nowhere in the repository, so the entries would exempt nothing.
- #746 part A (moving `@astrojs/check`, `@types/hast`, `@types/mdast`, `tsx`, `typescript` to
  `devDependencies`) is **already adopted**: all five are already there.
- #747 is adopted as the requirement it actually is: upstream **removes** the skip-existing filter and
  recomputes everything. My earlier description of it as an "incremental merge" was wrong and is
  corrected in §9.

Three of my own dispositions were wrong when first reported and were corrected on evidence before any
contract was written; the corrections are in §9 with the superseded values. Nothing was cherry-picked:
each adoption carries its upstream PR and file provenance in the contract that governs it, and the
unrelated hunks bundled in the same upstream PRs are excluded with reasons.

## 6. Firefly-Docs integration and the deployment question

D-5's three documentation PRs are merged on `Skyline-Gazer/Firefly-Docs` `main`: #6 (`bee33f506`),
#9 (`6c399a7eb`), #10 (`eb3019d4c`), all on 2026-12-13 between 10:13 and 10:14Z. A fourth, #11
(`ff18542ca`), merged at 15:54Z, carries the locale-prefix correction after ML1 — the earlier guides
described a single-locale layout that the product no longer has. `main` is at `63b5aa3c`.

D-5 says the absence of a deployment workflow is insufficient proof, so I checked the mechanisms
rather than the file: the repository has **no workflows at all**, GitHub Pages returns 404 (not
enabled), the deployments API returns 0, and the environments API returns 0. There is no path by which
merging to that repository's `main` publishes anything, so nothing had to be held.

One incident is worth recording because it was nearly a cross-repository write: `gh pr create` run
inside the fork opens the pull request against the **parent**, `CuteLeaf/Firefly-Docs`, not the fork.
The worker's correction PR landed upstream as CuteLeaf #10 while its branch existed only in our fork. I
closed that PR with an explanation, verified no branch existed upstream, and reopened the same commit
as #11 on the fork with explicit `--repo` and `--base`. No content was written to the upstream
repository.

## 7. Archive integrity and remaining mandatory blockers

**Archive: appended for this round.** The append-only archive branch `audit-and-analysis` advanced from
`f85f577e5` (the WP-L5-PKG closeout) through two commits:
`6d7aa7189c825b3c02e96b2af95d6822a5a7f3f4` "preserve the Pre-Alpha integration round records", 21 files,
2542 insertions, and `92701bb86c5c89192f355c47a306b78a40c69928` "index the Pre-Alpha integration round",
which is the current remote head. `docs/_meta/tools/verify_index.py` passes with 1152 catalog paths.
Nothing existing was modified or deleted; the only pre-existing files touched were
`docs/MASTER-INDEX.md` and `docs/_meta/manifest.json`, and only by addition.

The archived set is the Owner decision verbatim, all twelve I4 contract and delta files as integrated
at `352e4388e`, the I4-D gate and review reports, the Issue #4 equivalence register, the R9
re-adjudication, both consolidated reports, the shared-dependency relink record, and an integration
record written from the merge and check-run evidence. **One ordering defect, recorded rather than
hidden:** the closeout copy in that commit was taken before I added the PR #140 post-merge paragraph
and this section, so the archived copy at `reports/consolidated-pre-alpha-2026-12-14.md` (sha256
`054047ac2a20024b185b326b143d9f1d5f1abbe4d010168258825791c1e27773`) is superseded by this text; an
errata file and the corrected copy are appended under the same append-only policy, in the same style as
the WP-L5-PKG section-6 errata.

What does survive and is preserved today, outside the repository, under
`/home/ian/workspace/suntory-continuity/`: the Owner decision verbatim, the four I4 contracts and
their deltas, the I4-D gate and review reports, the Issue #4 equivalence register, the R9
re-adjudication, the previous consolidated report, and the workspace-binding history. What does **not**
survive as files is the earlier rounds' gate and review reports — R7, R8, R9, R12, ML1 and I4-A/B/C
verdicts exist as GitHub PR reviews, check runs and item comments, not as archived documents. That is a
gap in evidence retention for this round and is stated as one.

Remaining mandatory blockers, all Owner-reserved or outside this directive:

- **Item 68** — the attachment locale-path decision in §4.
- **D-6** — lifecycle advancement is on HOLD; Pre-Alpha remains active; the historical Stage-2
  admission is preserved without conferring unrestricted authority.
- Stage-2 stays **LOCKED**. No merge to `main`, no npm publication, no version bump, no deployment.
- The retained Alpha/Beta qualification boundaries — Issue #24, Issue #53, asset distribution
  clearance and release readiness — are untouched and not promoted into Pre-Alpha blockers.
- Items 55 (Ordo ruleset coverage) and 40 (Officina/Ordo realignment) remain separate and unaffected,
  as do Ordo and Officina themselves.

## 8. Readiness against `PRE_ALPHA_ENGINEERING_COMPLETE`

The previous consolidated report withheld this because two things were outstanding: three accepted PRs
unmerged, and decisions D-2 through D-4 open. Both are now closed — the PRs are merged in §1–§4, and
D-2 is implemented, D-3 is confirmed and met apart from the escalated residual, D-4 is implemented
across four bounded work packages, and D-5 is merged with no deployment path.

**Engineering readiness: reached for the authorized deliverables.** Every work package in this round
has an exact candidate, an independent gate, an independent review and a merge whose tree equals the
accepted candidate tree, with post-merge CI verified on the merge revision rather than inferred from
the pull request.

**Programme completion: not declared, and deliberately not.** `PRE_ALPHA_ENGINEERING_COMPLETE` is a
lifecycle statement the Owner makes; D-6 says to report readiness and not to enter Alpha. Two things
stand between the current state and that decision, and neither is an engineering defect: the
attachment-locale choice in item 68, and the Owner's own lifecycle decision against the retained
qualification boundaries.

Nothing further is blocked on GC or on any worker. The round is closed.

## 9. Superseded values and corrections

Recorded rather than replaced, per the directive's "preserve superseded values, failed attempts and
re-adjudications".

- **AC-PR-739.** I first recorded #739 as applicable. It is not: `pnpm config get minimumReleaseAge`
  is undefined and no `minimumReleaseAge` is set anywhere, so the `minimumReleaseAgeExclude` entries
  would exempt nothing.
- **AC-PR-746 part A.** I first recorded it as requiring adoption. All five packages are already in
  `devDependencies` at the base commit; nothing to adopt.
- **AC-PR-747.** I first described it as adding an incremental merge. Upstream removes the skip-existing
  filter and recomputes every image. The requirement was restated before the contract was frozen.
- **D2's premise.** The frozen I4-D contract predicted that a post with a non-ASCII mailto link fails
  the build. It does not: markdown link, autolink, reference link and titled link all percent-encode
  the href before the plugin sees it, and raw HTML never reaches it. The real defect is at the plugin's
  own boundary, where `btoa` throws `InvalidCharacterError` for a raw UTF-8 href. Delta v1.1 restated
  D2 as a boundary guarantee, classified the end-to-end path `NOT_VERIFIED_ORDER`, and required removal
  of a percent-decoding heuristic that had been added in `cd548a97f`/`2eedbca3e` and that no
  requirement asked for. The contractor had reported the failed premise against its own interest.
- **My integration-spec claim about `2eedbca3e`.** I told the gate that the `2eedbca3e` tree and the
  final tree "differ only in the plugin". They do not — the range also changes the email test, the
  delta and the evidence files, and the changed plugin is an indirect build input to D3 through the
  fixture's use of the repository Astro config. `GATE-L5-I4D` caught the first half and `REV-L5-I4D`
  the second.
- **`GATE-L5-I4D`'s own understatements.** It described the dependency rewrite as "one inspected
  dependency link"; it was 80 of the shared tree's 81. It described the D3/D4 inputs as unchanged;
  the plugin is an indirect input. `REV-L5-I4D` corrected both and still returned
  `SUPPORTED_WITH_LIMITATIONS`, which is the right remedy: a corrected record plus an independent
  review, not an override of the verdict.
- **The seven packed ML1 assertions.** I stated in writing that they are unexercised. That is true only
  of the default path: no CI workflow runs `pnpm test:wp-l5-ml1-packed`, and they skip without
  `ML1_PACKED_DIST`/`R8_PACKED_DIST`. It is not true of the packed path, where two independent sessions
  ran them to green on genuine packed consumer builds at both revisions.
- **The shared dependency tree.** During `GATE-L5-I4D`, `pnpm` repointed 80 of the 81 symlinks in
  `mizuchi/node_modules` into the gate's disposable scratch. Every Suntory worktree resolves through
  that tree, so deleting the gate workspace would have broken all of them. I repointed all 80 into
  `mizuchi/node_modules/.pnpm`, verified resolution from two worktrees and ran a real Astro build, and
  recorded the mapping at `reports/shared-node-modules-relink-2026-12-14.txt`. `REV-L5-I4D` then
  verified the repair independently across 2,388 symlinks with no dangling link and no link into the
  scratch.

## 10. Evidence index

| Record | Path | sha256 |
| --- | --- | --- |
| Owner decision (this round) | `dispatch/owner-decision-pre-alpha-integration-2026-12-13.md` | `39976835…` |
| I4-D contract | `dispatch/wp-l5-i4d-contract.md` | `a2432562…` |
| I4-D delta v1.1 | `dispatch/wp-l5-i4d-contract-delta-v1.1.md` | `e2f008a5…` |
| `GATE-L5-I4D` report | `reports/gate-l5-i4d-2026-12-14.md` | `f1d13455…` |
| `REV-L5-I4D` review | `reports/rev-l5-i4d-2026-12-14.md` | `9eb92e0c…` |
| Issue #4 equivalence register | `reports/issue4-equivalence-2026-12-13.md` | `f95d29cf…` |
| R9 re-adjudication and digest reconciliation | `reports/r9-readjudication-digest-reconciliation-2026-12-13.md` | `10760631…` |
| Previous consolidated report | `reports/consolidated-pre-alpha-2026-12-13.md` | `ba0ae5ec…` |
| Shared dependency relink record | `reports/shared-node-modules-relink-2026-12-14.txt` | — |
| Workspace binding (current) | `workspace-binding/workspace-binding.v1.json` | verified `CHECK_OK` |

Workspace binding: `record_id` `pre-alpha-i4d-2026-12-14`, `product_baseline` `352e4388e` / tree
`4048854e`, verified with `node scripts/verify-workspace-binding.mjs --worktree
/home/ian/orca/workspaces/Suntory/cetacean` → `CHECK_OK:workspace_identity`. Note in
`dispatch/binding-update-2026-12-14-i4d.md`.

Storage: root is at 96% used with about 4.7 GiB free, and `/tmp` is a tmpfs. No cleanup was performed
outside task-owned scratch, and no other task's scratch, cache or worktree was removed; the large
directories under `workspace/tmp` belong to earlier campaigns and were left alone.
