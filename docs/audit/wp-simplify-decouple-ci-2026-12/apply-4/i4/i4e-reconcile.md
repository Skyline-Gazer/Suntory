# WP #154 task 5.3 — I4E A1–A3 reconciliation

## Scope

Read-only reconciliation of the task 5.3 report, active `docs/wp-l5-i4e-contract.md` revision 1.1, and local Git objects. No tests, builds, qualification replay, worktree edits, activation, or cutover were performed.

## Local historical evidence

- Active contract digest is `31eb1f28df90df128c17d9fe10ea01fca95fc4984008b3f7dc3477f7ffb7f968`.
- Product history: I4E implementation `05970976`, PR #142 merge `e870ed06`, final I4E tip `df107ea0`. I4E source and test files at `df107ea0` are byte-identical to canonical `dev` `b6eec480`. The task 5.3 report evaluated `f8dd11b`. The assigned worktree has since advanced independently and was not modified.
- `origin/audit-and-analysis` at `0eab032001eb1062005423c0a7a4cf8280ae5ce7` contains no I4E path, commit, or `GATE-L5-I4E` reference.
- Unreachable local commit `f083146e1bd86bf6eed0d8b3a7ebd5d6d6bc9c84` (parent `58143c5bff1af75c9fb725159de7516734bd87b5`, no branch or tag contains it) preserves the independent round-2 Gate PASS:
  - `receipts/gate-l5-i4e-verdict-r2.md` sha256 `61f025916781fa4a31d0706f98d1f65c3a1799c19d5e135b34e19d4fd0cc602a`
  - `receipts/wp-l5-i4e-gate-receipt-2026-12-14-r2.json` sha256 `e266e61747d39b27632fb62aeb4e96a52da0a6d4e69779a1606251e7953bb0b6`
  - Candidate `58143c5bff1af75c9fb725159de7516734bd87b5`, tree `7b59c9fe57cf2acd8b395fd982c85660807950b7`, contract v1.1, 11/11 predicates PASS, A1–A4 PASS, packed consumer PASS.
- Contract §1 references `receipts/captures/i4e-baseline-352e4388e.txt` and `scratch/i4e-baseline-probe.mjs`. Neither is in the tree or local history. The contractor JSON records `present_in_tree: false`.

## A1 — real publisher enumeration

Exact text: “Predicates 2, 4, 10 are driven through the real publisher (`publishBundleAttachments`, which performs its own enumeration), not hand-built `BundleAttachmentEntry` objects.”

Finding: `scripts/wp-l5-i4e-attachment-locale.test.mjs` imports and calls `publishBundleAttachments` for S1–S5 and S3-negative. No hand-built `BundleAttachmentEntry` objects are used. The historical round-2 Gate marked A1 PASS. No A1 production-shape gap remains. Predicate 10’s baseline evidence gap is addressed under A3.

## A2 — production-shaped inputs and enumeration coverage

Exact text: “No test may supply a `routeSlug` that production cannot produce. The masking in `scripts/attachment-containment.test.mjs` must be gone, and the Gate must show the production enumeration path is covered.”

Finding:

- `entry()` in `scripts/attachment-containment.test.mjs` now takes an unqualified `routeSlug` and derives `qualifiedId` as `${locale.normalized}/${routeSlug}`. The former `routeSlug: qualifiedId` masking is gone.
- Production `enumerateBundleEntries` emits `qualifiedId = ${locale.normalized}/${routeSlug}` and is exercised through `publishBundleAttachments`.
- Three direct fixture objects still set `qualifiedId === routeSlug`:
  - `scripts/attachment-containment.test.mjs:281-282` (`routeSlug: "aliased"`, `qualifiedId: "aliased"`)
  - `scripts/content-publication-consistency.test.mjs:238-239` (`routeSlug: "pub"`, `qualifiedId: "pub"`)
  - `scripts/content-publication-consistency.test.mjs:256-257` (`routeSlug: "pub"`, `qualifiedId: "pub"`)
- Production enumeration never emits that `qualifiedId` form. The `routeSlug` values themselves are producible, so the literal `routeSlug` sentence is not contradicted. These fixtures do exercise the legacy `qualifiedId === routeSlug` fallback in `src/lib/attachment-containment.ts:193-194`.

Historical adjudication: the round-2 Gate marked A2 PASS based on the `entry()` fix and production enumeration coverage. Its scrutiny record explicitly notes that `qualifiedId===routeSlug` is a test-only legacy branch with low risk. That adjudication reconciles the remaining test-shape divergence for Gate purposes. A stricter reading that also prohibits production-impossible `qualifiedId` fixtures would require an explicit Owner or Gate interpretation.

## A3 — on-disk digests and committed captures

Exact text: “Every digest an evaluator reports must be computed from the file on disk, and every `output_sha256` recorded in a verdict must match a committed capture. Round 1 of this Gate failed this standard: several recorded digests matched no committed file. Round 2 captures inline stdout alongside each digest.”

Finding:

- The round-2 Gate receipt’s contract digest and round-2 red/green capture digests match current on-disk files. Round-3 clean RED (`2f9aef0a051e96281c0ad40fac8b1bd2e96eafea99fd6836ffc27fa22734346b`), candidate GREEN (`d2e286c3454cd323d301018dfd481482e6b0d041545e0ceb367bf8c41c7f3804`), predicate 1 captures, and packed consumer capture (`ed95760e0e126a2ddcdc0259bd25c66e312f331bf89e93b0c5a996f7e1a88090`) also match disk.
- Current `receipts/wp-l5-i4e-contractor-receipt.json` still records stale digests:
  - Contract `6e349b8adddceaf3571251b9690e254426416a75847dc53695bc0796f7cbbe2e` versus on-disk `31eb1f28df90df128c17d9fe10ea01fca95fc4984008b3f7dc3477f7ffb7f968`
  - Red capture `a4d0ab000efbe3a27c27a98137cad65e709bb8b0c1092cf6df21c3ea4fe0c718` versus on-disk `11b3d707bd7707e1ffc0befc2bea2b6d59625cf78565695ae34fbf2776ec8464`
  - Green capture `c298dc54583b6beb9165448f9f3a91478c6a156b62931176ebdc40741699fb99` versus on-disk `3b86e0180151111ec99faf9badf4ef410dc2ea6b3779cd27c21fd23fd950336b`
- The contract §1 baseline capture and probe remain absent from the tree and local history. Round-3 receipts provide superseding clean RED and candidate GREEN captures, while the stale JSON receipt and missing §1 references remain committed inconsistencies.
- The packed-consumer capture names candidate `654ab0e7`, not a later candidate. The round-2 Gate receipt records packed-consumer PASS at `58143c5b` while referencing that same capture hash. No current-candidate packed I4E consumer capture was found.
- The round-2 Gate recorded the clean baseline RED transcript only at `.scratch/gate-i4e-clean-red.txt` without a committed digest. Round-3 later committed a clean RED transcript, which supersedes that gap operationally.

Historical adjudication: the round-2 Gate marked A3 PASS for the digests and captures in its own receipt at judgment time. It did not reconcile the later stale contractor JSON digests, the missing contract §1 baseline artifacts, the uncommitted round-2 clean RED transcript, or the absence of a current-candidate packed consumer capture.

## Conclusion and limitations

- A1 is reconciled and has no remaining production-shape gap.
- A2’s remaining `qualifiedId === routeSlug` fixtures were explicitly adjudicated as a test-only legacy branch by the round-2 Gate. The exact `routeSlug` and masking requirements are satisfied.
- A3 has round-2 and round-3 coverage, but current-tree stale digests, missing contract §1 baseline files, and the older packed-consumer candidate remain genuine evidence gaps.
- The historical Gate PASS exists only as an unreachable local Git object and is absent from `origin/audit-and-analysis`.
- No tests, builds, or qualification replay were run. No postactivation evidence is claimed.
