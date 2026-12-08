# REA-WP-01 / PR shard report (Audit-00 inventory)

Shard: `PR` | WP: `REA-WP-01` | Gate: `REA-G01`

## Method

Built by `shards/PR/build_pr_shard.py` (deterministic; no network). Inputs are the frozen normalized TSVs and raw API snapshots under the WP root. Merge-object existence and ancestry are checked read-only with `GIT_OPTIONAL_LOCKS=0 git cat-file -t` and `GIT_OPTIONAL_LOCKS=0 git merge-base --is-ancestor` against `/home/ian/workspace/Suntory`.

Exact command:

```sh
python3 -I /home/ian/workspace/rea/Suntory-rea-audit/docs/audit/retrospective-2026-12/wp-01/shards/PR/build_pr_shard.py
```

Classification rules:

- `lineage_class`: PR #10 -> `other` (legacy/orphan root `02b0a653`); dependabot author/head -> `dependency-bot`; base `audit-and-analysis` -> `docs`; base/head in `research|poc|qualification|r2|attempt|evidence|chore/r2-|fix/r2-|agent/` -> `research-candidate`; base/head `ci/` or title `CI-only` -> `ci-only`; else `product`.
- `authority_ref`: title `#issue` > title WP ID > title decision ID > body WP ID > body decision ID > body valid issue ref; otherwise `not-stated`. Dependabot bodies are ignored for issue refs (upstream changelog numbers).
- `merge_in_product_lineage`: merged PRs -> `YES` when the merge commit is an ancestor of B or reachable from a frozen product ref, else `NO`; non-merged PRs -> `UNVERIFIED` because the API `merge_commit_sha` is null or a non-existent test-merge preview.
- Matrix rows are sorted lexicographically by `source_id` (`PR-*` < `PRC-*` < `PRR-*`), which fixes the `EV-WP01-PR-NNNN` assignment order.

## Coverage

| ID kind | Assigned | Completed | Coverage |
| --- | ---: | ---: | ---: |
| PR | 87 | 87 | 87/87 (100.0%) |
| PRR | 601 | 601 | 601/601 (100.0%) |
| PRC | 1155 | 1155 | 1155/1155 (100.0%) |
| **total** | **1843** | **1843** | **1843/1843 (100%)** |

Verdicts: UNVERIFIED=22, VERIFIED_STATIC=1821.

Lineage classes (all rows; PRR/PRC inherit the parent PR): ci-only=87, dependency-bot=6, docs=131, other=1, product=554, research-candidate=1064.

Lineage classes (PR rows only): ci-only=6, dependency-bot=6, docs=4, other=1, product=24, research-candidate=46.

Merge-in-product-lineage (all rows; PRR/PRC inherit the parent PR): NO=1057, UNVERIFIED=491, YES=295.

Merge-in-product-lineage (PR rows only): NO=44, UNVERIFIED=22, YES=21.

PR dispositions: CLOSED=18, MERGED=65, OPEN=4.

Docs-lineage PRs: `#67`, `#97`, `#106`, `#107`.

## Exceptions

### PR #10 legacy lineage

PR #10 is a dependabot PR whose head lives on the legacy/orphan lineage root `02b0a653` (2023-10-18, markd3ng). It is classified `other`, not `dependency-bot`, so the cross-lineage exception is explicit. Its API `merge_commit_sha` (`e924efb174212db4d1a3984bc73d50cb66322f92`) is not a git object; the PR is closed-unmerged.

### Open PRs (frozen API snapshot)

`#88`, `#112`, `#113`, `#116` are `OPEN` in the frozen snapshot. The live git repo shows post-cutoff merges of #112 (`c005c5bd`) and #113 (`e0e7868e`) on `origin/dev`; these are flagged and not used as baseline verdicts.

### PRs with missing source head refs

37 PRs have a source head branch absent from the frozen `origin` refs (deleted after merge/close). All PR head SHAs remain resolvable via `refs/pull/<n>/head` and as commit objects.

No PR has an empty `head_ref` in the frozen snapshot (0/87); the exception is source-branch absence, not a missing ref field.

`#10`, `#11`, `#12`, `#13`, `#14`, `#25`, `#26`, `#30`, `#34`, `#35`, `#36`, `#37`, `#38`, `#39`, `#40`, `#43`, `#45`, `#46`, `#48`, `#51`, `#52`, `#54`, `#57`, `#61`, `#62`, `#65`, `#98`, `#99`, `#100`, `#101`, `#102`, `#103`, `#104`, `#108`, `#109`, `#110`, `#111`

### Merged PRs whose merge commit is not in product lineage

44 merged PRs resolve to a real commit object that is not an ancestor of B and not reachable from frozen product refs. These are the docs/candidate/research merges.

`#34`, `#37`, `#38`, `#39`, `#48`, `#55`, `#56`, `#57`, `#58`, `#59`, `#60`, `#61`, `#62`, `#63`, `#64`, `#66`, `#67`, `#68`, `#69`, `#70`, `#71`, `#72`, `#73`, `#74`, `#75`, `#76`, `#77`, `#78`, `#79`, `#80`, `#81`, `#82`, `#83`, `#84`, `#85`, `#86`, `#87`, `#89`, `#90`, `#92`, `#93`, `#94`, `#95`, `#96`

### Post-cutoff activity (`updated_at`/event time > `2026-12-08T14:56:40Z`)

- PR `updated_at`: `#112`, `#116`
- Reviews: `6243161083` (PR #112), `6243163391` (PR #116)
- Review comments: `4842713508` (PR #112), `4842715037` (PR #116)
- Git merges absent from snapshot: PR #112 `c005c5bd5e57`, PR #113 `e0e7868ee4dd`

### Null/absent merge SHA (non-merged PRs)

22 non-merged PRs carry a null or non-existent test-merge `merge_commit_sha`; their `merge_in_product_lineage` is `UNVERIFIED` with reason. PR #54 is the only literal null.

`#10`, `#25`, `#30`, `#35`, `#36`, `#40`, `#43`, `#44`, `#45`, `#49`, `#50`, `#52`, `#54`, `#88`, `#91`, `#97`, `#105`, `#106`, `#107`, `#112`, `#113`, `#116`

## UNVERIFIED / FAIL rows

No row is `FAIL`: every normalized PR/review/comment row matched its raw snapshot (including body SHA-256 for reviews and comments).

22 PR rows are `UNVERIFIED` solely because they were never merged and the API `merge_commit_sha` is null/absent (see above); their inventory fields are otherwise fully verified. No PRR/PRC row is `UNVERIFIED`.

## Inputs

| Path | SHA-256 |
| --- | --- |
| `dispatch/expected-ids/pulls.raw.json` | `f6fbfe25e26a5a7105f32ab3dfc0e6aa12d693fbcb2ac30a621ef089e559b5e3` |
| `dispatch/expected-ids/pr-reviews.raw.json` | `7886d59afb38b3b74e3d7fc13e9b5e37336d49601fc8df6417a46b767686f1ee` |
| `dispatch/expected-ids/pr-review-comments.raw.json` | `72f1e6282b7c7affbc7420b71f150231a7d699da8a2d9cda3d51fb5a022eca89` |
| `dispatch/expected-ids/origin-ls-remote.raw.txt` | `0ed2c20bfeaf2d61d6276b6ad5105de18d0f91e02520a9a961bcb938fa43e178` |
| `evidence/normalized/prs.tsv` | `deddb3122bb5185e17d178546f395c8e6433b2a43f387f69e0b897fef3a8fb21` |
| `evidence/normalized/pr-reviews.tsv` | `4a6979993cc33f50d4f4f557ff402d9c2a37359a00e1319dd769201f1e21c248` |
| `evidence/normalized/pr-review-comments.tsv` | `70b588c1839d83e0d5fb6473e975cccebbc9495552d67d03db8ae3ede2ecd1f3` |

## Limitations

- merge_commit_sha object existence and ancestry verified against live read-only git at /home/ian/workspace/Suntory; frozen product refs are HEAD/dev=B and main=9df2a1a2 (ancestor of B).
- Live origin/dev advanced after the cutoff; post-cutoff merges of #112/#113 are flagged and are not used as baseline verdicts.
- 37 source head branches are absent from the frozen origin refs; every PR head SHA remains resolvable via refs/pull/<n>/head and as a commit object.
- authority_ref is a deterministic heuristic over title/body; full candidate refs are not expanded in the matrix.
- PRR/PRC rows inherit parent PR lineage, authority, merge SHA and merge-lineage status.
- PR conversation comments (issue comments on PRs) are out of this shard's assigned ID set.
