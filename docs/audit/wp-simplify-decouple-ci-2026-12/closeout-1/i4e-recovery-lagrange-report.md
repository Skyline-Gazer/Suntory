# WP-L5-I4E Git-object recovery closure

## Scope and method

This is a read-only forensic closure over already collected evidence. No repository, worktree, backup, Git object store, contract, GitHub state, or existing evidence was modified. No Git GC, prune, cleanup, checkout, reset, or bulk extraction was run. Credentials and the uncommitted private-key file were not inspected or copied. No reconstructed artifact was produced.

Source roots are referenced with sanitized labels:

| Label | Owner-identified location |
| --- | --- |
| `R1` | `backups/suntory-cleanup-20261215` |
| `R2` | `backups/workspace-retention-20261214-222015` |
| `R3` | `backups/home-cleanup-20261215` |
| `MAIN` | `workspace/Suntory` Git repository |
| `ORCA` | `orca` workspace root, absent during collection |

Evidence destination: `/tmp/s154-i4e-recovery-lagrange`.

## Primary target classifications

| Target | Classification | SHA-256 | Content-addressed Git blob OID | Provenance |
| --- | --- | --- | --- | --- |
| `i4e-baseline-352e4388e.txt` | `EXACT_ORIGINAL` | `23811e478e51380d4721eafb971a710d737b39e224e6271662d93f0a3730dcd7` | `9c1a6f1f5e39fb642ede0132b6dd3e63c650af04` (computed, not present in scanned Git stores) | `R2/suntory-continuity/receipts/captures/i4e-baseline-352e4388e.txt`, 1,404 bytes |
| `i4e-baseline-probe.mjs` | `EXACT_ORIGINAL` | `46f7f5b1226e5e103d75d1f2e4b53e38df2ad22bc58e59f1bb503e5f67e2c700` | `141f7517149cbf0d93b825fe782836e0aeb1d1dd` (computed, not present in scanned Git stores) | `R2/suntory-continuity/scratch/i4e-baseline-probe.mjs`, 3,021 bytes. Exact sanitized copy at `/tmp/s154-i4e-recovery-lagrange/evidence/i4e-baseline-probe.mjs`. |

Both primary targets are `MISSING` as Git objects in every accessible repository and bundle. Neither target filename nor either content-addressed blob OID appears in reachable or unreachable trees across the scanned object stores. `EXACT_ORIGINAL` applies to the recovered backup files.

The capture file contains absolute workspace and temporary paths. It is not duplicated into the sanitized evidence directory. Its exact bytes remain in place at the `R2` location above. The probe contains no credentials or private paths and is copied byte-for-byte.

## Requested commit and object recovery

### `f083146e1bd86bf6eed0d8b3a7ebd5d6d6bc9c84`

Classification: `EXACT_ORIGINAL`, present and unreachable in `MAIN`.

| Field | Value |
| --- | --- |
| Commit | `f083146e1bd86bf6eed0d8b3a7ebd5d6d6bc9c84` |
| Parent | `58143c5bff1af75c9fb725159de7516734bd87b5` |
| Tree | `0ff120c8667ddb7a4c172e2783230a2240631a2a` |
| Subject | `chore(wp-l5-i4e): GATE-L5-I4E round 2 independent PASS receipt` |
| Historical ref | `refs/remotes/origin/markd3ng/gate-l5-i4e-round`, now deleted locally and preserved in the Suntory bundle |

The commit adds `receipts/gate-l5-i4e-verdict-r2.md` and `receipts/wp-l5-i4e-gate-receipt-2026-12-14-r2.json`. Its inherited tree includes the I4E contract, contract delta, contractor receipt, round-2 receipt, and round captures listed below. The commit is unreachable in `MAIN` and absent from current refs, while the deleted ref and commit remain in `R1/suntory-all-refs.bundle`.

### Committed I4E receipt and round/capture objects

All entries below are present as exact Git blobs in the accessible `MAIN` object store. They are exact committed revisions, not matches for the two uncommitted primary targets.

| Path or role | Commit context | Blob OID | SHA-256 | Classification |
| --- | --- | --- | --- | --- |
| `docs/wp-l5-i4e-contract.md` | `f083146e`, inherited | `25bbb4c3ec29585de1c95182e672456a91bf2b52` | `31eb1f28df90df128c17d9fe10ea01fca95fc4984008b3f7dc3477f7ffb7f968` | `EXACT_ORIGINAL` |
| `docs/wp-l5-i4e-contract-delta-v1.1.md` | `f083146e`, inherited | `742b611bb2f4e6775c8b0cdf0bf652960c00c1a1` | `afad21efca5b58029007e00c4757ace5e857d91fbf19b2ad4dd8f664a712d8ba` | `EXACT_ORIGINAL` |
| `receipts/wp-l5-i4e-contractor-receipt.json` | `f083146e`, inherited | `139189ee5c3bce459d68e7bfc2d028843acfefc0` | `170e389923544f12cbe6bf6340f0b3d6e3c08b5a6490583060c0707264b23b6f` | `EXACT_ORIGINAL` |
| `receipts/wp-l5-i4e-gate-receipt-2026-12-14-r2.json` | `f083146e` | `d69ff0ffa8fd625944074365c91dad09cfa2c308` | `e266e61747d39b27632fb62aeb4e96a52da0a6d4e69779a1606251e7953bb0b6` | `EXACT_ORIGINAL` |
| `receipts/gate-l5-i4e-verdict-r2.md` | `f083146e` | `deb79e53b76a1876ee7042b65adb1021e05b6856` | `61f025916781fa4a31d0706f98d1f65c3a1799c19d5e135b34e19d4fd0cc602a` | `EXACT_ORIGINAL` |
| `receipts/wp-l5-i4e-round2-receipt.md` | `f083146e`, inherited | `1325d02efdede794d436ac310ecfca5978c1a769` | `bb7ed14491d5835d23428e1f8f528881a7d279fe17b6a1bfa4e3a2a1c2da9167` | `EXACT_ORIGINAL` |
| `receipts/captures/wp-l5-i4e-red.txt` | `f083146e`, inherited | `2808a89834fc44f0efa188000f6d6c150ffdad29` | `11b3d707bd7707e1ffc0befc2bea2b6d59625cf78565695ae34fbf2776ec8464` | `EXACT_ORIGINAL` |
| `receipts/captures/wp-l5-i4e-green.txt` | `f083146e`, inherited | `8a19dc5fe1018e8f27aed55683bd09e25950179e` | `3b86e0180151111ec99faf9badf4ef410dc2ea6b3779cd27c21fd23fd950336b` | `EXACT_ORIGINAL` |
| `receipts/captures/wp-l5-i4e-packed-consumer.txt` | `f083146e`, inherited | `1cffbe6bef2fdaabfb885ca9e5cf92f8482e26a5` | `ed95760e0e126a2ddcdc0259bd25c66e312f331bf89e93b0c5a996f7e1a88090` | `EXACT_ORIGINAL` |
| `receipts/captures/i4e-baseline-probe-contractor.txt` | `f083146e`, inherited | `04021b805e4dfdfbdacac0a592c998a74282c18b` | `05e7d5f9773967d1b05a3cd79ddb32c7e92e62af793d3c75b193ba5cf15c38bd` | `EXACT_ORIGINAL` transcript |
| `receipts/captures/i4e-candidate-probe-contractor.txt` | `f083146e`, inherited | `d0e8714002765b40c26aa075a81049ee18e7b442` | `f531df8cdb3e1530fac8e6536d85f33f081dadd0b275b86a1f2cdd8e7ab2e5e4` | `EXACT_ORIGINAL` transcript |

The committed contractor receipt records stale round-1 digests, not the two round-2 primary-target digests. Earlier round-1 revisions also remain reachable in history:

| Earlier object | Blob OID | SHA-256 |
| --- | --- | --- |
| Contract revision | `d269ed02783bce4f06087aec0f7ce1d53a3eb983` | `6e349b8adddceaf3571251b9690e254426416a75847dc53695bc0796f7cbbe2e` |
| RED revision | `e3d057f2b6b084406cfe0b29723c1c83ff93fc58` | `a4d0ab000efbe3a27c27a98137cad65e709bb8b0c1092cf6df21c3ea4fe0c718` |
| GREEN revision | `1c5150506a4459dbd116ecc2441fd8f8cebf21d0` | `c298dc54583b6beb9165448f9f3a91478c6a156b62931176ebdc40741699fb99` |

### Final I4E tip objects

At `df107ea064aceacf48711b569a5d1315422f2ed7`, the accessible historical commits retain these exact objects:

| Role or path | Blob OID | SHA-256 | Classification |
| --- | --- | --- | --- |
| `receipts/captures/wp-l5-i4e-clean-red-352e4388e.txt` | `12f882269696c500e250c380eba79c9fd325d2d2` | `2f9aef0a051e96281c0ad40fac8b1bd2e96eafea99fd6836ffc27fa22734346b` | `EXACT_ORIGINAL` committed capture |
| `receipts/captures/wp-l5-i4e-candidate-green.txt` | `5e70386552d0929c75401613cb9ed083ae8781e2` | `d2e286c3454cd323d301018dfd481482e6b0d041545e0ceb367bf8c41c7f3804` | `EXACT_ORIGINAL` |
| `receipts/captures/wp-l5-i4e-predicate1-matrix.txt` | `25b4767a183b3629eead5e200d9cb3a45ff455e1` | `070e4f71b62ca15b9df2b5239d8785aaedb5e960d02efe2b33a0cbf097db45dd` | `EXACT_ORIGINAL` |
| `receipts/captures/wp-l5-i4e-predicate1-astro-build.txt` | `023d3f5fa12e9350f7ae68eced2860b8ebb95b97` | `4547c42bd9f12c2b1355075aa7b99a57fdc82513e364e0069b2dbade28179b58` | `EXACT_ORIGINAL` |
| `receipts/wp-l5-i4e-round3-receipt.md` | `c5a524ec268d28cdf48527d91f84b5440fcd3513` | `f88ee96882c4842b4e0836537635603660af5f8138e2c407878e6851d5cb2004` | `EXACT_ORIGINAL` |
| `scripts/wp-l5-i4e-attachment-locale.test.mjs` | `b657d55b47133390dde001ca97768904b599beb9` | `6ebc6eddaf6e9f554e59eec37669701c6988f9a68977eb8bd5005bc4ffe7949d` | `EXACT_ORIGINAL` |

The committed clean RED capture is not byte-identical to the preserved `.scratch` copy described below. It differs in headers, timings, and test line numbers.

### Preserved clean RED derivative

`R2/suntory-continuity/scratch/i4e-gate-clean-red-preserved.txt` contains 6,362 bytes.

| Field | Value |
| --- | --- |
| SHA-256 | `7a8eaaa310f3209e7f09f8050fb310637e18b62ffc5506e3059e07dbddd1d607` |
| Content-addressed blob OID | `790043c8e0b87b5b80460ebaf92eaf834144d8df` |
| Classification | `DERIVATIVE` |
| Provenance | Preservation copy of an uncommitted `ORCA` scratch file. The original hash is unknown. |

The adjacent preservation README has SHA-256 `d357a65156295ce05a40fdaaf060a9cb13e4cc0b774d5b8a3f8dccac7639c490`. The preserved copy contains absolute private paths and was not copied into sanitized evidence.

### Audit-history derivatives

The `audit-and-analysis` history contains only redacted derivatives for the round-2 Gate artifacts and reconciliation:

| Artifact | Blob OID | SHA-256 | Classification |
| --- | --- | --- | --- |
| Redacted round-2 gate receipt | `f9ccb7b60e0cbada318e6f25b18ec6e9102a68ed` | `dfb33424d1f73ba8c19cb226e260877513b96f46ec0654b3a855f02bd4ce0981` | `DERIVATIVE` |
| Redacted round-2 Gate verdict | `06998a25e9a8ad5841ee9e2011f084b73495a0bb` | `40a8bd608274aba61117ae8f1ef3f9b173ccce7c10c01f5710dc2ff5520836fe` | `DERIVATIVE` |
| I4E reconciliation note | `0af8a30abd7359b8199b911bc2545ec75886062f` | `1828f2e0b1c30efb04703aad48ac36f5477d504639010c8d40844eec8227df2c` | `DERIVATIVE` |

## Inaccessible and missing objects

| Item | Classification | Basis |
| --- | --- | --- |
| Original `ORCA/starfish/.scratch/gate-i4e-clean-red.txt` | `INACCESSIBLE` | The `ORCA` workspace root is absent. Only the `R2` preservation copy exists. |
| Round-3 Gate workspace `cownose` and commit `47eb33bc8d09b3faca0b090cff240a6350edd1d2` | `INACCESSIBLE` in `ORCA`, `MISSING` from accessible Git stores | The workspace root is absent, and the commit was not found in the already enumerated accessible refs, objects, or bundles. |
| `receipts/gate-l5-i4e-verdict-r3.md` expected SHA-256 `8a723ac9ddf39d5495e5410dfde90aaa224d2a422e51c971e700cd3c1ce898e9` | `MISSING` from accessible stores, `INACCESSIBLE` in `ORCA` | Dispatch reference was not recovered. |
| `receipts/wp-l5-i4e-gate-receipt-2026-12-14-r3.json` expected SHA-256 `987ccf8008a6d16360838e188d8b94e23772151d51ef4e8eeb5107beaaf9853d` | `MISSING` from accessible stores, `INACCESSIBLE` in `ORCA` | Dispatch reference was not recovered. |
| `receipts/captures/wp-l5-i4e-gate-r3-clean-red-cownose.txt` | `MISSING` from accessible stores, `INACCESSIBLE` in `ORCA` | Dispatch reference was not recovered. |
| `receipts/captures/wp-l5-i4e-gate-r3-green-cownose.txt` | `MISSING` from accessible stores, `INACCESSIBLE` in `ORCA` | Dispatch reference was not recovered. |
| `receipts/rev-l5-i4e-review-r3.json` expected SHA-256 `c0454c7c8577e40e633251247c6980f70f9f142c18fbca7a1756b3308981c5d0` | `MISSING` from accessible stores, `INACCESSIBLE` in `ORCA` | Dispatch reference was not recovered. |
| Both primary target blobs in Git history or object stores | `MISSING` | No accessible blob matches either target SHA-256, and no reachable or unreachable tree names the files or blob OIDs. |
| Reconstructed primary targets | None | No `RECONSTRUCTED` artifact was created or accepted. |

## Bundles, object stores, and coverage

All 15 accessible Git bundles passed `git bundle verify` with exit 0. There was no incomplete or corrupt bundle among the accessible set.

| Bundle group | Count | Result |
| --- | --- | --- |
| `R1/suntory-all-refs.bundle` | 1 | 170,951,362 bytes, SHA-256 `812c7a3f55e4369681eed3edc0b09dc67b5eb1cd2ba8fb68f0fbe77a2eda2bbb`, 275 refs, 267 unique heads. Contains `refs/remotes/origin/markd3ng/gate-l5-i4e-round` at `f083146e`. No primary-target blob or path. |
| ALNILAM, Ordo, and folixel bundles | 14 | Verified exit 0. No Suntory I4E refs, primary-target filenames, or target blob OIDs. |

Accessible object-store coverage and existing results:

- 22 valid Git object stores were enumerated, including `MAIN`, backup, scratch, clone, and retained workspace repositories. None contained either primary target as a Git blob or tree entry.
- `MAIN` contains 27,340 blobs, 4,331 commits, 138 tags, and 22,288 trees. `origin/audit-and-analysis` reaches 146 commits and 2,395 objects. The archived audit baseline tag reaches 66 commits.
- `git fsck --full --unreachable --no-reflogs` reported zero errors in `MAIN`, with 579 unreachable blobs, 346 unreachable trees, and 106 unreachable commits. None matched a primary target by SHA-256, filename, or content-addressed blob OID.
- The existing reflog collection found no reference to `f083146e` or to either primary target.
- Supplementary archive inspection covered 53 archives and 23,109 members. No archive member matched either primary target.

No accessible bundle or object store was reported incomplete during the existing collection. Any object store or bundle that may have existed under the absent `ORCA` root is `INACCESSIBLE` and could not be assessed.

## Sanitized evidence files

| Path under `/tmp/s154-i4e-recovery-lagrange` | Content |
| --- | --- |
| `report.md` | This closure report. |
| `evidence/i4e-baseline-probe.mjs` | Exact sanitized primary-target copy, SHA-256 `46f7f5b1226e5e103d75d1f2e4b53e38df2ad22bc58e59f1bb503e5f67e2c700`. |
| `SHA256SUMS` | SHA-256 manifest for the sanitized evidence files. |
