# Task 2.1 routing and reporting red-green receipt

Status: ARCHIVED EVIDENCE. This receipt records observed Singer-session
events. It does not alter the historical timeline or issue a Gate verdict.

## Source sessions

| Singer session | Journal SHA-256 | Required binding |
|---|---|---|
| `01a29676-d01f-7a42-94f4-ec359f97bdb4` | `2b47553fb1b43ee16954b017d8a50ff6c9bd7f098fa74ef4f041d80de5359ae9` | `magpie / cursor/composer-2.5` |
| `01a2968f-4f2f-7e43-bd07-b900c6797ad5` | `ee3fc8ab25df9d44782bbafbe27f7f7317dab0427eed8c8e2c43265d798d05c9` | `magpie / cursor/composer-2.5` |
| `01a296d8-7930-7dc1-8f18-d065df9541f3` | `28f3c9103dbaf48d81d7a231cf44da3d87c80a92a7246fe87945d03cdcd0ac42` | `magpie / cursor/composer-2.5` after thread settings were applied |

The selected original JSONL event records are preserved verbatim in
`raw/task-2.1-red-green-events.jsonl` with source path, source digest and source
line number. The unmodified source journals remain at the recorded paths.

## Observed sequence

| UTC | Command | Observed result |
|---|---|---|
| `2026-12-21T02:42:26.285Z` | `node --test scripts/ci-routing.test.mjs` | Red: 4 pass, 2 fail. The failed assertions were `Git union retains obligations from parent-edge comparisons` and `unknown target blocks classification`. The same run printed the combined negative reporting assertion `duplicate producer, missing receipt, cancellation and skipped dependency fail reporting` as passing. |
| `2026-12-21T02:43:10.058Z` | `node --test scripts/ci-routing.test.mjs scripts/ci-docs-zero-work.test.mjs` | Green: 7 pass, 0 fail. Both previously failing routing tests passed. |
| `2026-12-21T03:09:23.666Z` | `node -e "import('./scripts/ci-rc-dispatch.test.mjs').catch(e=>console.error(e))"` | Red: 3 pass, 1 fail. `RC workflow_dispatch binds check to scope target_sha with RC-only identity verification` failed on the asserted `needs` representation. |
| `2026-12-21T03:09:36.985Z` | CI dispatch and P-15 test invocation recorded in session | Green: 4/4 files passed, including `ci-rc-dispatch.test.mjs`, `ci-p15-invocation.test.mjs`, `ci-routing.test.mjs` and `ci-workflow-inventory.test.mjs`. |
| `2026-12-21T04:42:56.059Z` | `node --test scripts/ci-routine-build.test.mjs scripts/ci-p15-invocation.test.mjs scripts/ci-rc-dispatch.test.mjs scripts/ci-routing.test.mjs scripts/ci-docs-zero-work.test.mjs scripts/ci-blob-routing.test.mjs scripts/ci-prose-routing.test.mjs` | Red: 36 pass, 3 fail. Failures were `P-15 negative control: check removal fails for intended reason`, `Git union retains obligations from parent-edge comparisons` and `reachable-history union retains reverted package edits as qualifying`. |
| `2026-12-21T04:49:16.771Z` | `node --test scripts/ci-p15-invocation.test.mjs` | Green: 5 pass, 0 fail. Guard removal, check removal and independent-verifier removal all failed for their intended reasons. |
| `2026-12-21T04:55:42.415Z` | Every `scripts/ci-*.test.mjs` plus strict OpenSpec validation | Green: all 9 CI suites passed, including the 11 routing assertions and P-15 controls. `Change 'simplify-decouple-ci' is valid`. |

## Required scenario coverage

| Task 2.1 scenario | Evidence |
|---|---|
| Git history | `reachable-history union retains reverted package edits as qualifying`; red in the 04:42 run and green in the 04:55 run. |
| Union | `Git union retains obligations from parent-edge comparisons`; red in the 02:42 run and green in the 02:43 run. |
| Unknown | `unknown target blocks classification`; red in the 02:42 run and green in the 02:43 run. |
| Target | `RC workflow_dispatch binds check to scope target_sha with RC-only identity verification`; red in the 03:09:23 run and green in the 03:09:36 suite. |
| Missing receipt | Included in the combined negative reporting assertion; observed green in the first 02:42 run and green in the final suite. No separate historical red observation was found. |
| Cancellation | Included in the combined negative reporting assertion; observed green in the first 02:42 run and green in the final suite. No separate historical red observation was found. |
| Skipped dependency | Included in the combined negative reporting assertion; observed green in the first 02:42 run and green in the final suite. No separate historical red observation was found. |
| Duplicate producer | Included in the combined negative reporting assertion; observed green in the first 02:42 run and green in the final suite. No separate historical red observation was found. |

The raw sequence is preserved without replacing the initial passing combined
reporting assertion with a fabricated red result. Independent QA and Euclid must
decide whether that historical fact is acceptable under Task 2.1.
