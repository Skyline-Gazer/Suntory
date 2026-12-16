# Current-candidate task 5.3 suite summary

Candidate: `300b08f147da1848eef3e969a14713360a092f17`
Tree: `cbc117c6250d320cbdde3a002b1afd57be467c36`

| Suite | Result |
| --- | ---: |
| I4C fetch dedup | 2/2 pass |
| I4C Pagefind loader | 3/3 pass |
| I4C panzoom listeners | 2/2 pass |
| I4D LQIP | 4/4 pass |
| `scripts/base-path.test.mjs` | 5/5 pass |
| `scripts/llms-exports.test.mjs` | 11/11 pass |
| I4D Bilibili build state | 6/6 pass |
| I4D email/mailto | 5/5 pass |
| ML1 packed built artifact | 7/7 pass |
| **Total** | **45/45 pass** |

All nine suites exited 0 with zero failures, skips, or todos. Two initial dependency-preflight attempts failed closed because of pnpm store-location mismatch. Their records remain preserved. The successful run used the unchanged host pnpm store path, overrode only `TMPDIR`, `TMP`, and `TEMP`, and did not alter dependency trees or suppress policy.
