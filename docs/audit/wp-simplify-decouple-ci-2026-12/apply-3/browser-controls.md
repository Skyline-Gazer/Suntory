# Issue 154 browser evidence controls (4.2 / 4.4)

## Evidence
- Commit: `95833755181f9b02902592523b7da69cb5254d51`
- `docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/browser-results.json` (SHA-256 `2f2efd3e37e7ae4c2d9d69597abd11f6c1087b8df8c7ca8926e18b07c7e9fdd4`)
- `docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/union.list` (SHA-256 `561e7a2e846a2b27a09e90c45b6f8bed7d63424c368b229b13f178110ce69000`)

## Method
- Parsed `union.list` test lines into IDs `[project, file, line, title]`, using the final ` › ` segment as the title.
- Parsed `browser-results.json` cases with fields `project`, `file`, `line`, `title`, `singlePassedAttemptMs`.
- Checked exact ID-set equality, duplicate rejection, expected project coverage, routine/I4C counts, `Total` line consistency, positive single-passed durations, and zero skipped/unexpected/flaky stats.
- Ran disposable mutations against temporary copies of the two files. No browser run, product change, repository edit, or extra infrastructure.

## Positive Control
- Accepted.
- 71 unique IDs, 71 JSON cases, 71 union.list tests, 11 files.
- Projects: `features` 37, `wp-l5-i4a` 2, `wp-l5-i4b` 21, `r8` 5, `i4c` 6.
- Routine count 65 (`features` + `wp-l5-i4a` + `wp-l5-i4b` + `r8`) plus I4C increment 6 (`tests/wp-l5-i4c-pagefind.spec.ts` 5, `tests/wp-l5-i4c-panzoom.spec.ts` 1) equals 71.
- R12 inventory: 6 cases in `src/components/features/NoindexAmendmentConformance.spec.ts`. R8: 5 cases. I4C: 6 cases.
- Stats: `expected=71`, `skipped=0`, `unexpected=0`, `flaky=0`.
- Set differences: 0 only in JSON, 0 only in union.list. Duplicates: 0 on both sides.

## Negative Controls
| Control | Mutation | Outcome | Rejection signal |
| --- | --- | --- | --- |
| Omission (R12) | Remove one R12 case from JSON | REJECTED | 1 union.list ID missing from JSON; routine count 64 |
| Omission (R8) | Remove one R8 case from JSON | REJECTED | 1 union.list ID missing from JSON; routine count 64 |
| Omission (union) | Remove one test line from union.list | REJECTED | 1 JSON ID missing from union.list |
| Duplicate (JSON) | Duplicate one JSON case | REJECTED | Duplicate ID; routine count 66 |
| Duplicate (union) | Duplicate one union.list test line | REJECTED | Duplicate ID |
| Skipped | Set `stats.skipped=1` | REJECTED | Skipped results rejected |
| Flaky | Set `stats.flaky=1` | REJECTED | Flaky results rejected |
| Unexpected | Set `stats.unexpected=1` | REJECTED | Unexpected results rejected |
| Empty synthetic | `cases=[]`, `stats.expected=0` | REJECTED | Empty cases and non-positive expected count |
| Fabricated rows | 71 blank case rows | REJECTED | Missing project/file/title and invalid line/duration |
| Missing project (JSON) | Remove all `i4c` cases | REJECTED | Missing `i4c` project; 6 IDs missing |
| Missing project (union) | Remove all `i4c` lines | REJECTED | Missing `i4c` project; 6 IDs missing |
| Missing project field | Blank one case project | REJECTED | Missing/empty project field; set mismatch |
| Single-pass duration | Set one `singlePassedAttemptMs=0` | REJECTED | Duration must be positive finite |

All 14 negative controls were rejected; the positive control was accepted.

## Limitations
- Evidence verification only. No browser execution, test re-run, product edit, or infrastructure change was performed.
- The retained JSON exposes skipped/flaky status only through `stats`; per-case status is absent. The `singlePassedAttemptMs` check enforces one positive-duration passed attempt per ID.
- Findings cover the retained 4.2/4.4 ID-set and result-shape controls, not the underlying browser assertions or traces.
