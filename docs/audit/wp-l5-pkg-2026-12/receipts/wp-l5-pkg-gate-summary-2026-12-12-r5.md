# GATE-L5-PKG independent revalidation · 12 December 2026 · round 5

**PASS_WITH_LIMITATIONS for WP-L5-PKG (publication-consistency remediation on candidate `f7517d19c`). All 14 predicates executed with passing evidence under recorded limitations. PR #127 remains on HOLD.**

Independent Gate Owner `orca_session_id:851baddd-dbd4-4de2-8767-46beb6514972` · Cursor Composer 2.5

| Item | Value |
| --- | --- |
| Contract SHA-256 | `9cdb3fae69c770c370eace6927fa23b7dfe381975ad3659c47b526ffae33d418` |
| Delta SHA-256 (in-tree) | `883ba11c691a29670e9f7b57e8622695645a12ad96f2b99000fbe5060f0099c3` |
| Candidate | `f7517d19c601a7c9df1d746c0dcac6816b631f95` |
| Tree | `efd9836b451efd2b824acb5ce31c8bd8065da393` |
| Independent tarball | `5facbcaba342a79066be6c97b090eb0d0b3f34a8ea0246d6244488c897cfd7b8` · **303** members |
| Packed integration SHA-256 | `313f790151f28015454275c5adc978a9217ceeac5214a187b32622a42a99c0fd` |

## Focus checks D1–D7 (r5 remediation)

| Focus | Result | Notes |
| --- | --- | --- |
| D1 bundle classification | PASS | Repo `content-publication-consistency.test.mjs` + packed npm/pnpm `r5d1` |
| D2 dual bundle indexes | PASS | `ATTACHMENT_DUAL_BUNDLE_INDEX` names both files |
| D3 wiki metadata | PASS | Legacy private/password plain text; no cards for unbacked extensions |
| D4 sitemap symlinks | PASS | Symlinked unlisted posts/dirs excluded |
| D5 sitemap slug ids | PASS | `my-note` hidden id for spaced directory |
| D6 Pagefind | PASS | Query evidence: unlisted absent; listed hello + body indexed (consumer + repo dist) |
| D7 docs | PASS | `pnpm check:links` green; guides match loader glob |
| Retained r4 | PASS | Legacy `private`/`encryption` fail-closed; `devPrivatePreview` warn; draft dev preview 200 |

## Predicates P-01…P-14

| ID | Result | Primary evidence |
| --- | --- | --- |
| P-01 | PASS | pack.json + artifacts inventory controls |
| P-02 | PASS | headtests export matrix + more.py alias |
| P-03 | PASS | headtests install-script audit |
| P-04 | PASS | headtests adapter negatives |
| P-05 | PASS | clean npm consumer `green.npm.public` |
| P-06 | PASS | clean pnpm consumer `green.pnpm.public` (native OG binding noted below) |
| P-07 | PASS | starter-test build |
| P-08 | PASS | upgrade npm author-tree hash guard |
| P-09 | PASS | npm + pnpm upgrade/rollback cycle |
| P-10 | PASS | config-root canary in `p10.log` |
| P-11 | PASS | BASE_URL=/blog/ artifacts |
| P-12 | PASS | assert_r5 + publication-consistency + legacy case matrix |
| P-13 | PASS | devPrivatePreview warn + unknown-key fail closed |
| P-14 | PASS | provenance script on tarball inventory |

## Required CI on `f7517d19c`

| Check | Status | Conclusion |
| --- | --- | --- |
| quality | COMPLETED | SUCCESS |
| audit | COMPLETED | SUCCESS |
| Astro Check for Node.js 22 | COMPLETED | SUCCESS |
| Astro Check for Node.js 24 | COMPLETED | SUCCESS |
| Astro Build for Node.js 22 | COMPLETED | SUCCESS |
| Astro Build for Node.js 24 | COMPLETED | SUCCESS |

PR mergeable: **MERGEABLE** (no merge authority conferred).

## Tarball vs contractor receipt

Independent pack at `f7517d19c` matches contractor sha256 `5facbcab…`, 303 members, integration `313f7901…`. Contractor `pack_commit` field `db829bc7f` is a labeling discrepancy only.

## Limitations

- Disk pressure: root ~91%, `/tmp` quota critical; all gate work under `/home/ian/workspace/l5-pkg-gate-scratch/gate-r5`.
- P-06 Linux pnpm: add `@takumi-rs/core-linux-x64-gnu@2.23.2` after frozen install for OG on full public fixture (contractor-equivalent hoist).
- `controls.py` positive matrix with `private: true` article is obsolete post-amendment; regression harness uses green asserts instead.

Receipt: `/home/ian/workspace/suntory-continuity/receipts/wp-l5-pkg-gate-receipt-2026-12-12-r5.json`  
Evidence root: `/home/ian/workspace/l5-pkg-gate-scratch/gate-r5`