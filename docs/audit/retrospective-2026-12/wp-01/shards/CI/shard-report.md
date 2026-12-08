# WP01-CI shard report — Audit-00 CI run inventory

- Audit WP: `REA-WP-01` (gate `REA-G01`)
- Shard: `WP01-CI`
- Baseline B: `5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd`
- Cutoff (UTC): `2026-12-08T14:56:40Z`
- Source repository: `Skyline-Gazer/Suntory`
- Assigned ID set: `CI-<run_id>` for every run in `evidence/normalized/ci-runs.tsv` (326)

## Method

1. Read the 326 normalized rows from `evidence/normalized/ci-runs.tsv` and the
   matching raw objects from `dispatch/expected-ids/ci-runs.raw.jsonl`; keyed by
   `run_id` and cross-checked for `head_sha`, workflow name and conclusion.
2. Canonical tested-SHA test: `head_sha` must appear in the frozen canonical
   commit list `evidence/git-canonical/commits.tsv` (3309 commits reachable from
   the 269 canonical origin heads/tags/PR refs) and the git object must exist in
   `/home/ian/workspace/Suntory` (`git cat-file -e`, `GIT_OPTIONAL_LOCKS=0`).
   For SHAs outside that list, `git for-each-ref --contains` is run to prove that
   no canonical ref contains them.
3. PR mapping: `pull_request` runs map to `PR#<n>` through the frozen PR snapshot
   (`pulls.raw.json`) by head branch, falling back to head SHA; `push` and
   `dynamic` runs map to `commit:<sha>`.
4. `post_cutoff` compares `created_at` with the cutoff. Verdict policy:
   `success` -> `VERIFIED_STATIC` (workflow event occurred; explicitly **not** a
   product PASS); `failure` -> `FAIL`; `cancelled`, `startup_failure`, empty/null
   conclusion -> `UNVERIFIED` with an infrastructure/incomplete-run reason.
5. Rows are sorted by `run_id`; evidence IDs `EV-WP01-CI-0001`..`0326` follow the
   same order.

Coverage: **326 / 326** assigned IDs completed (0 unverified for lack of an
anchor; every run is represented).

## Counts by conclusion

| conclusion | count |
| --- | ---: |
| `(none)` | 1 |
| `cancelled` | 4 |
| `failure` | 20 |
| `startup_failure` | 1 |
| `success` | 300 |

## Counts by event

| event | count |
| --- | ---: |
| `dynamic` | 17 |
| `pull_request` | 253 |
| `push` | 56 |

## Counts by workflow

| workflow | count |
| --- | ---: |
| R2 candidate verification | 89 |
| Build and Check | 88 |
| Code quality | 88 |
| Asset provenance | 33 |
| Review closure qualification (shadow) | 6 |
| R2 W1 combined candidate validation | 2 |
| Shirone CI | 2 |
| R2 W1 5-WP combined validation | 1 |
| github_actions in /. - Update #1761355021 | 1 |
| npm_and_yarn in / for @astrojs/cloudflare, @astrojs/rss, @astrojs/sitemap, @iconify-json/simple-icons, astro, sharp, svelte, @biomejs/biome, @playwright/test - Update #1760385584 | 1 |
| npm_and_yarn in / for @iconify-json/simple-icons, sharp, svelte, @biomejs/biome - Update #1750251104 | 1 |
| npm_and_yarn in / for @iconify-json/simple-icons, sharp, svelte, @biomejs/biome - Update #1753491766 | 1 |
| npm_and_yarn in / for @iconify-json/simple-icons, sharp, svelte, @biomejs/biome - Update #1757045151 | 1 |
| npm_and_yarn in / for @iconify-json/simple-icons, svelte, @biomejs/biome - Update #1745514101 | 1 |
| npm_and_yarn in / for marked, wrangler - Update #1745514109 | 1 |
| npm_and_yarn in / for marked, wrangler - Update #1750244025 | 1 |
| npm_and_yarn in / for marked, wrangler - Update #1753480234 | 1 |
| npm_and_yarn in / for marked, wrangler - Update #1757045167 | 1 |
| npm_and_yarn in /. - Update #1736862444 | 1 |
| npm_and_yarn in /. - Update #1741140980 | 1 |
| npm_and_yarn in /. - Update #1745513986 | 1 |
| npm_and_yarn in /. - Update #1750052099 | 1 |
| npm_and_yarn in /. - Update #1753425275 | 1 |
| npm_and_yarn in /. - Update #1757045080 | 1 |
| npm_and_yarn in /. - Update #1766937553 | 1 |

## Verdict counts

| verdict | count |
| --- | ---: |
| `FAIL` | 20 |
| `UNVERIFIED` | 6 |
| `VERIFIED_STATIC` | 300 |

## Non-success runs (26)

| run_id | head_sha | conclusion | workflow | event | verdict | reason |
| --- | --- | --- | --- | --- | --- | --- |
| 46264206804 | `fd40ac4f32d2f27ee8f5d05080de04ffd41d2771` | `cancelled` | Build and Check | push | `UNVERIFIED` | workflow conclusion=cancelled (infrastructure/superseded run, no product verdict; not a product defect) |
| 47287528967 | `369a2730a704354e1bf2fb27197dfc1bbfb8c8fe` | `cancelled` | Build and Check | pull_request | `UNVERIFIED` | workflow conclusion=cancelled (infrastructure/superseded run, no product verdict; not a product defect) |
| 47288445750 | `600afde6ff0915ba71055ec14bddca31d1e7df70` | `cancelled` | Build and Check | pull_request | `UNVERIFIED` | workflow conclusion=cancelled (infrastructure/superseded run, no product verdict; not a product defect) |
| 47288983918 | `3b9ade52431a3510961431548707d63eb8dbe20a` | `cancelled` | Build and Check | pull_request | `UNVERIFIED` | workflow conclusion=cancelled (infrastructure/superseded run, no product verdict; not a product defect) |
| 47328629980 | `7e7226d24940ba74327ddcb7a8aabf3d3c52c094` | `failure` | R2 candidate verification | pull_request | `FAIL` | workflow conclusion=failure at tested SHA (product/check defect indicated; job logs are not in the snapshot, so root cause is not independently verified) |
| 47408358937 | `c95256eabfe7b79a258dc2ccb57ed1ae87b273b3` | `failure` | Build and Check | pull_request | `FAIL` | workflow conclusion=failure at tested SHA (product/check defect indicated; job logs are not in the snapshot, so root cause is not independently verified) |
| 47505090795 | `0efb75a7b04f727fbe1be9210e266ce9950bad0e` | `failure` | R2 candidate verification | pull_request | `FAIL` | workflow conclusion=failure at tested SHA (product/check defect indicated; job logs are not in the snapshot, so root cause is not independently verified) |
| 47598761492 | `f882e87bc91b68f8bd4ef2e493888eda85e8b8a2` | `failure` | R2 candidate verification | pull_request | `FAIL` | workflow conclusion=failure at tested SHA (product/check defect indicated; job logs are not in the snapshot, so root cause is not independently verified) |
| 47628256763 | `7d980e270e932c24ec1b955892e7ae38aa067a52` | `failure` | R2 W1 combined candidate validation | push | `FAIL` | workflow conclusion=failure at tested SHA (product/check defect indicated; job logs are not in the snapshot, so root cause is not independently verified) |
| 47637319686 | `00b41a7ead45f5ba65761ef12cc7b420fd860f2f` | `failure` | R2 candidate verification | pull_request | `FAIL` | workflow conclusion=failure at tested SHA (product/check defect indicated; job logs are not in the snapshot, so root cause is not independently verified) |
| 47637320345 | `d6dee93a4c436e073aa3bcf0f653138fe9b47497` | `failure` | R2 candidate verification | pull_request | `FAIL` | workflow conclusion=failure at tested SHA (product/check defect indicated; job logs are not in the snapshot, so root cause is not independently verified) |
| 47637570936 | `77d2cc2b3a442ab8d5727f8175ec910a2cad96ba` | `failure` | R2 candidate verification | pull_request | `FAIL` | workflow conclusion=failure at tested SHA (product/check defect indicated; job logs are not in the snapshot, so root cause is not independently verified) |
| 47643530660 | `832cf931f699a773c6e451d6c6936e1e66fa2fd2` | `failure` | R2 W1 5-WP combined validation | push | `FAIL` | workflow conclusion=failure at tested SHA (product/check defect indicated; job logs are not in the snapshot, so root cause is not independently verified) |
| 47644916179 | `acaa7c9b5aafdd38b7b04b2a898184e81fcb2db0` | `failure` | R2 candidate verification | pull_request | `FAIL` | workflow conclusion=failure at tested SHA (product/check defect indicated; job logs are not in the snapshot, so root cause is not independently verified) |
| 47645112493 | `b2db2ae72322fc7c8f52bd0e3afc87180add7862` | `failure` | R2 candidate verification | pull_request | `FAIL` | workflow conclusion=failure at tested SHA (product/check defect indicated; job logs are not in the snapshot, so root cause is not independently verified) |
| 47645220021 | `9485a3e585c50b14270a4082add75b1221bfba05` | `failure` | R2 candidate verification | pull_request | `FAIL` | workflow conclusion=failure at tested SHA (product/check defect indicated; job logs are not in the snapshot, so root cause is not independently verified) |
| 47656719207 | `47daae77fda97ddbc77994932c7632a8a4bb3c5b` | `failure` | R2 candidate verification | pull_request | `FAIL` | workflow conclusion=failure at tested SHA (product/check defect indicated; job logs are not in the snapshot, so root cause is not independently verified) |
| 47657132765 | `0e2b959be8452809088f68f844136ff71d650470` | `failure` | R2 candidate verification | pull_request | `FAIL` | workflow conclusion=failure at tested SHA (product/check defect indicated; job logs are not in the snapshot, so root cause is not independently verified) |
| 47658412591 | `172a6407e22ef977e48cd13a34966e17e6add7ec` | `failure` | R2 candidate verification | pull_request | `FAIL` | workflow conclusion=failure at tested SHA (product/check defect indicated; job logs are not in the snapshot, so root cause is not independently verified) |
| 47658648704 | `dc5869573cafc8ee7abd0150c24fe9e2771333cf` | `failure` | R2 candidate verification | pull_request | `FAIL` | workflow conclusion=failure at tested SHA (product/check defect indicated; job logs are not in the snapshot, so root cause is not independently verified) |
| 47728188057 | `667745e8ae443ce7f78222001ce5e1fbb11b4633` | `failure` | R2 candidate verification | pull_request | `FAIL` | workflow conclusion=failure at tested SHA (product/check defect indicated; job logs are not in the snapshot, so root cause is not independently verified) |
| 47850338532 | `22a978ec21aa85808ea2fb6949479f6142f0328f` | `failure` | Code quality | pull_request | `FAIL` | workflow conclusion=failure at tested SHA (product/check defect indicated; job logs are not in the snapshot, so root cause is not independently verified) |
| 47900495413 | `4b9519372c18311b7a09ed38feff980aeff5d714` | `startup_failure` | npm_and_yarn in /. - Update #1766937553 | dynamic | `UNVERIFIED` | workflow conclusion=startup_failure (workflow startup/configuration failure, no job executed; infrastructure/configuration, not a product defect) |
| 48031239194 | `5afa59dd797a6171ba78e5751266a3653e5b08e1` | `failure` | Build and Check | pull_request | `FAIL` | workflow conclusion=failure at tested SHA (product/check defect indicated; job logs are not in the snapshot, so root cause is not independently verified) |
| 48086599243 | `22bbcc63b419e7e8a6a901f526f3848f4cbf7310` | `failure` | Code quality | pull_request | `FAIL` | workflow conclusion=failure at tested SHA (product/check defect indicated; job logs are not in the snapshot, so root cause is not independently verified) |
| 48087446927 | `1074a325ae742b412137e3a5cced7254790ec1ed` | `(none)` | Build and Check | pull_request | `UNVERIFIED` | run not completed at snapshot (status=in_progress, conclusion absent); no product verdict; updated_at is after cutoff but created_at is not |

## Runs whose tested SHA is not canonical (2)

| run_id | head_sha | head_branch | workflow | event | conclusion | git evidence |
| --- | --- | --- | --- | --- | --- | --- |
| 46496243516 | `8a092dce5776dc3d618b59b5629c49fb9f20966e` | `dependabot-npm_and_yarn-minor-updates-5b37b18255` | Build and Check | pull_request | `success` | object_exists=True; canonical_refs_containing=0 |
| 46496243535 | `8a092dce5776dc3d618b59b5629c49fb9f20966e` | `dependabot-npm_and_yarn-minor-updates-5b37b18255` | Code quality | pull_request | `success` | object_exists=True; canonical_refs_containing=0 |

## Post-cutoff runs (created_at > 2026-12-08T14:56:40Z): 0

None. Three runs were created at `2026-12-08T14:56:38Z` (2 seconds before
the cutoff) and updated after it; by the contract's `created_at` rule they
are in scope, not post-cutoff. Run `48087446927` was still `in_progress` with
no conclusion at snapshot and is marked `UNVERIFIED`.

## Limitations

- The snapshot has no job logs or check-run details. A `failure` conclusion is
  recorded as `FAIL` but its root cause is not independently verified here.
- `success` is a workflow conclusion, not evidence that product acceptance
  criteria passed; no green run is treated as a product PASS.
- `cancelled` runs are treated as infrastructure/superseded cancellations
  (`UNVERIFIED`), not product defects. `startup_failure` is treated as an
  infrastructure/configuration failure (`UNVERIFIED`).
- PR mapping uses the frozen PR head snapshot. Runs on earlier commits of a PR
  map through the head branch, which is stable in this snapshot; branch
  `ci/r2-candidate-verification-base` maps to PR#63 and PR#64.
- Orphan tested SHA `8a092dce5776dc3d618b59b5629c49fb9f20966e` (2 runs) exists in
  the git object database but no canonical ref contains it at the snapshot.

## Reproduction

```sh
python3 -I /home/ian/workspace/rea/Suntory-rea-audit/docs/audit/retrospective-2026-12/wp-01/shards/CI/generate_ci_shard.py
```
