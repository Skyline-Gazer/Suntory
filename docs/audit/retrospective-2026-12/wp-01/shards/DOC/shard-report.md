# REA-WP-01 DOC shard report

Shard: `WP01-DOC` (Audit-00 documentation/receipt inventory).
Baseline B: `5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd` (tree `9a91e06e1928f55a2088b42f379e4abb22a133a6`).
Cutoff: `2026-12-08T14:56:40Z`. Source: `Skyline-Gazer/Suntory`.

## Method

Deterministic builder `build-doc-shard.py` reads `evidence/artifacts/doc-artifacts.tsv` (3349 rows), deduplicates by `path`, and emits `DOC-0001..DOC-3276` in ascending path order. For each path it records the distinct blob count, the lexicographically smallest `(ref, blob_sha)` as representative, the representative size and class, plus lineage and baseline availability. Every input row was re-verified with `git cat-file --batch-check` against the source repository (`ref:path` -> exact blob and size; one row whose ref was pruned from the local clone was verified as `snapshot-commit:path`); all 3349 rows matched.

## Coverage

- Assigned unique artifact paths: **3276**
- Completed rows: **3276** (denominator 3276)
- Input artifact rows (pre-dedupe): 3349
- Paths with >1 distinct blob: 51
- Verdicts: {'VERIFIED_STATIC': 3276}
- Classes: {'analysis': 120, 'audit': 3, 'case-study': 2, 'evidence': 2807, 'plan': 1, 'product-doc': 58, 'receipt': 52, 'report': 226, 'spec': 7}
- Lineage (per path, may span): {'DOCS': 612, 'ORPHAN': 28, 'PRODUCT': 640, 'RESEARCH': 2015}
- Availability: {'CANONICAL_NON_B': 3249, 'PRESENT_AT_B': 27}

## Source locators

| locator | source_id | kind | status | object |
| --- | --- | --- | --- | --- |
| LOC-01 | LOC-R1-R11-BRIEF | file | VERIFIED_STATIC | `df9fcbbb7aa8383bf4ada27b5d7d2b8a3e63bcc4` |
| LOC-02 | LOC-RESEARCH-ARCHIVE-ANALYSIS | tree | VERIFIED_STATIC | `5262635b5ed31c9201742e690cb480aaabccab3f` |
| LOC-03 | LOC-RESEARCH-ARCHIVE-EVIDENCE | tree | VERIFIED_STATIC | `e3b98f072fafb9e0b8d65080e169a2aab67022c2` |
| LOC-04 | LOC-P2-CLOSEOUT-ANALYSIS | file | VERIFIED_STATIC | `e3253d7be94568eaf2560d4ea5a4d8906084b16d` |
| LOC-05 | LOC-P2-CLOSEOUT-EVIDENCE | tree | VERIFIED_STATIC | `c4a2294d23ffa17e822295bb987ceecf2d7e67ce` |
| LOC-06 | LOC-ROUND2-PLANNING-CLOSEOUT | tree | VERIFIED_STATIC | `15183adc31ee0fec4ec7890bd83971135e148559` |
| LOC-07 | LOC-L5-SPEC-PLAN | tree | VERIFIED_STATIC | `813a861406d749a763f7d81effe77b34604b51b5` |
| LOC-08 | LOC-SHARED-POC-Q-FIXTURE | tree | VERIFIED_STATIC | `d8d42a0c5a63878a8732ddd7dcd0858075852c46` |
| LOC-09 | LOC-SHARED-POC-Q-SP | tree | VERIFIED_STATIC | `1542a51b09ee227f6207a65c4b0c44d1462a25e7` |
| LOC-10 | LOC-SHARED-POC-CANDIDATE-SOURCE | tree | VERIFIED_STATIC | `87e636fed552865d5deca3310623d6c055e1d8b5` |
| LOC-11 | LOC-SHARED-EFFECTIVE-DEPENDENCY-MODEL | file | VERIFIED_STATIC | `6df69c2217beff4524475572089037b3a7d19fa4` |
| LOC-12 | LOC-SHARED-POC-REGISTER | file | VERIFIED_STATIC | `d4c42199b2be09f4dd9aa38de641a9fed2160b1c` |
| LOC-13 | LOC-PERFORMANCE-PROPOSAL | file | VERIFIED_STATIC | `0096ade4f928cea8b3da8373c275f5a3e2e6e654` |
| LOC-14 | LOC-DISPATCH-2026-12-03T02-30-00Z | tree | VERIFIED_STATIC | `d6b79f279a3fc36d24cb210a500bc1e79c74f067` |
| LOC-15 | LOC-DISPATCH-2026-12-03T03-05-00Z | tree | VERIFIED_STATIC | `43933f6e8af52338255adf382ba81a515fe0241c` |
| LOC-16 | LOC-DISPATCH-2026-12-03T05-00-00Z | tree | VERIFIED_STATIC | `3423dd2e587858687eceee78ecd2b82ac33d901a` |
| LOC-17 | LOC-AUDIT-AND-ANALYSIS-PURITY | purity | VERIFIED_STATIC | `e9daa9bee85de51038a767fd55b755f18bc941f2` |
| LOC-18 | LOC-ORPHAN-ROOT-02B0A653 | orphan | VERIFIED_STATIC | `4b825dc642cb6eb9a060e54bf8d69288fbee4904` |
| LOC-19 | LOC-ORPHAN-ROOT-4BA2E893 | orphan | VERIFIED_STATIC | `d03738f6fb17239d96814bfa48b1565c4950c69d` |
| LOC-20 | LOC-LOCAL-ONLY-KIRARI-TAGS | local_tags | VERIFIED_STATIC | `8 tags` |

Locators FOUND/VERIFIED: 20/20; VERIFIED_UNAVAILABLE: 0.

## Exceptions

- `EXC-01` (EXCLUDED_RECONCILED) local-only-tags: KIRARI lineage local tags v0.1.0..v0.5.1 are absent from origin and excluded from the canonical denominator; not deleted.
- `EXC-02` (FLAGGED) orphan-root: Orphan PR #10 root (2023-10-18, legacy markd3ng); reachable via refs/remotes/origin/pr/10 only; not an ancestor of B; its root commit has an empty tree (0 files).
- `EXC-03` (FLAGGED) orphan-root: Orphan multica-v3 assets root (2026-12-07); reachable via refs/tags/archive/multica-v3-assets-4ba2e893 and archive/multica-v3-assets-6afe7e42; not an ancestor of B.
- `EXC-04` (FLAGGED) docs-lineage-refs: 6 canonical refs descend from docs root 7a847bec (separate history, non-product).
- `EXC-05` (FLAGGED) research-lineage-refs: 17 canonical refs carry research/shared-PoC lineage (descendants of docs root, non-product).
- `EXC-06` (FLAGGED) other-lineage-refs: Non-product, non-docs lineage refs (tmp merge lineage) present in canonical scope.
- `EXC-08` (NONE_UNAVAILABLE) source-locator-availability: All named source locators were found and verified.
- `EXC-09` (FLAGGED) baseline-ref-observation: Frozen baseline commit B=5e14fcfa is an ancestor of the current origin/dev tip e0e7868e; 9 commits exist after B. B commit and tree 9a91e06e match the frozen plan; those post-B commits are outside B and not used as baseline verdicts.
- `EXC-10` (RESOLVED_VIA_SNAPSHOT) ref-absent-locally: Canonical refs present in dispatch/expected-ids/refs-snapshot.txt but absent from the local clone; resolved to their snapshotted commits for object verification.

## Limitations

- `representative_ref` is a deterministic lexicographic choice, not a claim that the blob is the latest or the baseline version.
- Availability is measured against frozen commit B only; canonical refs may contain post-B versions.
- The input TSV's classification (`class`) is accepted as supplied; the shard re-verifies object identity, not semantic classification.
- Local-only KIRARI tags are verified from the dispatch snapshot and local refs; no network `ls-remote` was used.
- Two canonical refs absent from the local clone (`origin/feat/l5-wp-11a-content-feed-identity`, `origin/feat/l5-wp-11b-view-transition-router`) were resolved to their `refs-snapshot.txt` commits; only the latter backs a DOC row.
