# WP #154 I4E historical recovery — Curie closure report

## Scope and method

- Read-only bounded recovery under group/free-deepseek only. No paid or cross-group route was used.
- No backup, worktree, contract, GitHub, or existing evidence was modified. No network actions, Git GC, prune, checkout, reset, whole-archive extraction, or Git object database scan was performed.
- Direct files were inspected with bounded read-only traversal and SHA-256 hashing. Archives were inspected by streaming tar/zip member reads without extraction. Session logs were inspected as JSONL/text with exact SHA-256 checks and marker-reference metadata only.
- Closure totals from `ledger/search-ledger.json`: 38 searched roots, 162,529 direct files, 31 archives streamed, 1 Git bundle excluded, 200 pruned directories, 41 credential-like paths excluded from content reads, 0 direct-file inaccessible errors, and 1 missing root.
- Session-log totals from `ledger/session-exact-scan.json`: 600 files scanned, 28 exact matches, 49 marker-reference files, 852 marker strings, and 19 clean-red-like strings.
- Paths in this report use `$HOME` for the user home prefix. The sanitized ledgers replace the home prefix, redact encoded home slugs, collapse the 41 sensitive-excluded filenames into root/category counts, and redact 2 secret-like path components. No credential contents were copied.

## Preserved exact primary copies

Both preserved files were re-hashed during closure. Each preserved copy and its backup source match the exact expected SHA-256.

| Artifact | Backup provenance | Preserved path | Size | SHA-256 | Classification |
|---|---|---|---|---:|---|---|
| `i4e-baseline-352e4388e.txt` | `$HOME/backups/workspace-retention-20261214-222015/suntory-continuity/receipts/captures/i4e-baseline-352e4388e.txt` | `/tmp/s154-i4e-recovery-curie/exact/i4e-baseline-352e4388e.txt` | 1404 | `23811e478e51380d4721eafb971a710d737b39e224e6271662d93f0a3730dcd7` | `EXACT_ORIGINAL` |
| `i4e-baseline-probe.mjs` | `$HOME/backups/workspace-retention-20261214-222015/suntory-continuity/scratch/i4e-baseline-probe.mjs` | `/tmp/s154-i4e-recovery-curie/exact/i4e-baseline-probe.mjs` | 3021 | `46f7f5b1226e5e103d75d1f2e4b53e38df2ad22bc58e59f1bb503e5f67e2c700` | `EXACT_ORIGINAL` |

## Contractor receipt, contract, and RED/GREEN revisions

These committed artifacts were observed with exact SHA-256 matches as members of `$HOME/workspace/tmp/s154-5-i4e/archives/candidate-300b08f1.tar` (archive SHA-256 `98cd68cd9ab1bbe6dd6ba64e12ab1bf205b317f861346e30d9f94fabc85f942d`) and recur in retained scratch copies.

| Artifact path | Size | SHA-256 | Classification |
|---|---:|---|---|
| `receipts/wp-l5-i4e-contractor-receipt.json` | 6053 | `170e389923544f12cbe6bf6340f0b3d6e3c08b5a6490583060c0707264b23b6f` | `EXACT_ORIGINAL` |
| `docs/wp-l5-i4e-contract.md` | 15576 | `31eb1f28df90df128c17d9fe10ea01fca95fc4984008b3f7dc3477f7ffb7f968` | `EXACT_ORIGINAL` |
| `receipts/captures/wp-l5-i4e-red.txt` | 6599 | `11b3d707bd7707e1ffc0befc2bea2b6d59625cf78565695ae34fbf2776ec8464` | `EXACT_ORIGINAL` |
| `receipts/captures/wp-l5-i4e-green.txt` | 882 | `3b86e0180151111ec99faf9badf4ef410dc2ea6b3779cd27c21fd23fd950336b` | `EXACT_ORIGINAL` |
| `receipts/wp-l5-i4e-round2-receipt.md` | 3565 | `bb7ed14491d5835d23428e1f8f528881a7d279fe17b6a1bfa4e3a2a1c2da9167` | `EXACT_ORIGINAL` |
| `receipts/wp-l5-i4e-round3-receipt.md` | 5457 | `f88ee96882c4842b4e0836537635603660af5f8138e2c407878e6851d5cb2004` | `EXACT_ORIGINAL` |
| `receipts/captures/wp-l5-i4e-clean-red-352e4388e.txt` | 6829 | `2f9aef0a051e96281c0ad40fac8b1bd2e96eafea99fd6836ffc27fa22734346b` | `EXACT_ORIGINAL` |
| `receipts/captures/wp-l5-i4e-candidate-green.txt` | 845 | `d2e286c3454cd323d301018dfd481482e6b0d041545e0ceb367bf8c41c7f3804` | `EXACT_ORIGINAL` |
| `receipts/captures/wp-l5-i4e-packed-consumer.txt` | 8056 | `ed95760e0e126a2ddcdc0259bd25c66e312f331bf89e93b0c5a996f7e1a88090` | `EXACT_ORIGINAL` |
| `receipts/captures/wp-l5-i4e-predicate1-matrix.txt` | 3871 | `070e4f71b62ca15b9df2b5239d8785aaedb5e960d02efe2b33a0cbf097db45dd` | `EXACT_ORIGINAL` |
| `receipts/captures/wp-l5-i4e-predicate1-astro-build.txt` | 7044 | `4547c42bd9f12c2b1355075aa7b99a57fdc82513e364e0069b2dbade28179b58` | `EXACT_ORIGINAL` |
| `receipts/captures/i4e-baseline-probe-contractor.txt` | 869 | `05e7d5f9773967d1b05a3cd79ddb32c7e92e62af793d3c75b193ba5cf15c38bd` | `EXACT_ORIGINAL` |
| `receipts/captures/i4e-candidate-probe-contractor.txt` | 588 | `f531df8cdb3e1530fac8e6536d85f33f081dadd0b275b86a1f2cdd8e7ab2e5e4` | `EXACT_ORIGINAL` |

The contractor receipt and contract v1.1 also produced exact session-log matches (18 and 8 matches respectively). The backup dispatch copy `$HOME/backups/workspace-retention-20261214-222015/suntory-continuity/dispatch/wp-l5-i4e-contract.md` has a different digest `6e349b8adddceaf3571251b9690e254426416a75847dc53695bc0796f7cbbe2e` and is not the matching v1.1 revision. The uncommitted original receipt in the missing ORCA workspace was not separately recoverable.

## Round-2 Gate findings

| Artifact | Status | Size | SHA-256 | Provenance |
|---|---|---:|---|---|
| `receipts/gate-l5-i4e-verdict-r2.md` | `EXACT_ORIGINAL` | 1476 | `61f025916781fa4a31d0706f98d1f65c3a1799c19d5e135b34e19d4fd0cc602a` | Direct exact match in the Codex session log for 2026-12-16 at lines 1255 and 1256, and as the prefix of the line 1095 output. |
| `receipts/wp-l5-i4e-gate-receipt-2026-12-14-r2.json` | `EXACT_ORIGINAL` | 10571 | `e266e61747d39b27632fb62aeb4e96a52da0a6d4e69779a1606251e7953bb0b6` | Lossless reassembly of complementary original commit-output fragments at session lines 1095 and 1109. The line 1102 overlap matches exactly. Reassembled file has 194 lines and matches the expected SHA-256. |
| `redacted-derivative-wp-l5-i4e-gate-receipt-2026-12-14-r2.json` | `DERIVATIVE` | 10565 | `dfb33424d1f73ba8c19cb226e260877513b96f46ec0654b3a855f02bd4ce0981` | `/tmp/suntory-audit-154.am6yLw0n/docs/audit/wp-simplify-decouple-ci-2026-12/apply-4/i4/redacted-derivative-wp-l5-i4e-gate-receipt-2026-12-14-r2.json` |
| `redacted-derivative-gate-l5-i4e-verdict-r2.md` | `DERIVATIVE` | 1473 | `40a8bd608274aba61117ae8f1ef3f9b173ccce7c10c01f5710dc2ff5520836fe` | `/tmp/suntory-audit-154.am6yLw0n/docs/audit/wp-simplify-decouple-ci-2026-12/apply-4/i4/redacted-derivative-gate-l5-i4e-verdict-r2.md` |

The round-2 receipt and verdict are recorded as exact originals in `ledger/search-ledger.json` and were not separately copied into `exact/` during this closure. The existing preserved exact copies are the two primary baseline files above.

## Round-3 Gate, clean-red capture, and commit pointer

| Target | Status | Size or expected digest | Provenance |
|---|---|---|---|
| `receipts/wp-l5-i4e-gate-receipt-2026-12-14-r3.json` | `INACCESSIBLE` | expected `987ccf8008a6d16360838e188d8b94e23772151d51ef4e8eeb5107beaaf9853d` | No exact match in bounded non-Git roots or session logs. The excluded Git object database remains the unsearched location in the Lagrange lane. |
| `receipts/gate-l5-i4e-verdict-r3.md` | `INACCESSIBLE` | expected `8a723ac9ddf39d5495e5410dfde90aaa224d2a422e51c971e700cd3c1ce898e9` | No exact match in bounded non-Git roots or session logs. The excluded Git object database remains the unsearched location in the Lagrange lane. |
| `$HOME/orca/workspaces/Suntory/starfish/.scratch/gate-i4e-clean-red.txt` | `INACCESSIBLE` | original bytes not found | `$HOME/orca` does not exist in the searched lane, so the original is missing from the available filesystem. |
| `$HOME/backups/workspace-retention-20261214-222015/suntory-continuity/scratch/i4e-gate-clean-red-preserved.txt` | `DERIVATIVE` | 6362, SHA-256 `7a8eaaa310f3209e7f09f8050fb310637e18b62ffc5506e3059e07dbddd1d607` | Retention preservation copy. Companion README has size 792 and SHA-256 `d357a65156295ce05a40fdaaf060a9cb13e4cc0b774d5b8a3f8dccac7639c490`. This is not the original `.scratch` file. |
| `f083146e1bd86bf6eed0d8b3a7ebd5d6d6bc9c84` in `$HOME/backups/suntory-cleanup-20261215/refs-before.txt` | `EXACT_ORIGINAL` pointer | file size 24335, SHA-256 `4376c09f1551bc472c0a95b673ace4ceb3244136d0d0193d53a0438a5713e2a8b` | Line 94 records `refs/remotes/origin/markd3ng/gate-l5-i4e-round`. The commit object itself is `INACCESSIBLE` because `$HOME/backups/suntory-cleanup-20261215/suntory-all-refs.bundle` (170,951,362 bytes) was excluded as a Git object database. |

Related branch references appear in `$HOME/backups/suntory-cleanup-20261215/candidates.txt` (size 3584, SHA-256 `5869d51ace8da7a1d0f95a6bd0503c7fa51d1d4ab0cc17267230ba7560d9a051`) and `$HOME/backups/suntory-cleanup-20261215/delete-execution.log` (size 32944, SHA-256 `7581fd4067cd133121e86bacda93eea404a4f43885af09dd5a305eb1350116d1`). These are token references, not original commit objects.

## Session-log findings

- The bounded session scan covered 600 files and produced 28 exact matches. The exact labels were `contract-v1.1` (8 matches), `contractor-receipt-json` (18 matches), and `r2-gate-verdict` (2 matches).
- The round-2 verdict is a direct exact match in the Codex session log. The round-2 receipt required complementary-fragment reassembly, as recorded above.
- Marker references for the round-3 Gate receipt and verdict, the clean-red capture, and the `f083146e` identity occur in session logs, but no round-3 Gate receipt or verdict exact hash match was found.
- The preserved clean-red copy digest `7a8eaaa3...` is distinct from the committed candidate capture digest `2f9aef0a...`. Neither was substituted for the missing original `.scratch` capture.
- Filenames and narrative references were not treated as authenticity evidence. Only exact SHA-256 matches were classified as `EXACT_ORIGINAL`.

## Limitations and negative results

- The Git bundle and Git object databases were not inspected. No recovery claim is made for the `f083146e` commit object or for round-3 Gate files that may exist only in those objects.
- `$HOME/orca/workspaces/Suntory/starfish` is absent. Nearby retained ORCA/dispatch references and scratch copies were inspected only within the bounded non-Git roots.
- The original uncommitted `.scratch/gate-i4e-clean-red.txt` was not recovered. The retained preservation copy is classified `DERIVATIVE`.
- No exact round-3 Gate receipt or verdict was recovered in this lane.
- No credentials or unsanitized private artifacts were copied into the evidence directory.

## Evidence files

- `/tmp/s154-i4e-recovery-curie/report.md`
- `/tmp/s154-i4e-recovery-curie/SHA256SUMS`
- `/tmp/s154-i4e-recovery-curie/exact/i4e-baseline-352e4388e.txt`
- `/tmp/s154-i4e-recovery-curie/exact/i4e-baseline-probe.mjs`
- `/tmp/s154-i4e-recovery-curie/ledger/search-ledger.json`
- `/tmp/s154-i4e-recovery-curie/ledger/session-exact-scan.json`
