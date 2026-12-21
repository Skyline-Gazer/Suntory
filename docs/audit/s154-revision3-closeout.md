# Suntory #154 Revision 3 closeout

Status: Gate PASS accepted and candidate integrated to `dev` under Owner authorization.

## Candidate and integration

| Field | Value |
| --- | --- |
| Exact candidate | `c8f487af4bfd2123ed4333b359462fdbff3d3bbd` |
| Candidate tree | `1c0ef00a26d8525ce65da192c4481e6b528a0b8b` |
| Revision 3 baseline / rollback pin | `b6eec48002f4f186b0afa840c81d1a737a90c020` |
| Delivery PR | #188 |
| Integration merge on dev | `a744a04263ff7cea3004b538f64210554c8eb294` |
| Merge tree | `1c0ef00a26d8525ce65da192c4481e6b528a0b8b` |
| Sole Gate verdict | `PASS` from Euclid |

PR #188 was marked ready only to satisfy GitHub's merge API, then merged with the expected candidate head. The candidate remains an ancestor of `dev`. No squash was used.

## Required-check cutover

The active dev ruleset already requires the three check identities preserved by Revision 3:

- `quality`
- `Astro Check for Node.js 24`
- `Astro Build for Node.js 24`

The post-merge dev push run `50765867990` exercised the new orchestration on merge commit `a744a042`. The resolved scope, Astro Check, quality, and asset provenance jobs passed. Qualification completion must be checked in the live workflow record before final closure. Ruleset mutation was not required and was not performed.

## OpenSpec closure

Euclid's final Gate record marks all ten Revision 3 tasks SATISFIED for Gate purposes. The implementation tasks are checked in `openspec/changes/simplify-decouple-ci/tasks.md` after the separate integration and switch authorization. The historical 26-task record remains at 12/26 with Task 5.2 open and is not rewritten.

## Preserved limitations

- `P-07` remains `OPEN_LIMITATION`.
- `GATE-L5-DEP-COMPAT` remains open and no DEP-COMPAT P-01..P-26 PASS is claimed.
- Documentation CI remains `PERFORMANCE_MISS` at `77s / 60s`; the target is unchanged.
- Historical docs `87s / 60s` and routine `189s / 180s` misses remain recorded.
- Task 2.1's factual missing-RED history remains preserved.
- Rollback rehearsal retains the disclosed limitation that the detached worktree did not run a full product build.
- Contract activation is prospective only, with no retrospective credit.

## Still locked

Merging to `main`, formal lifecycle transition, release, deployment, Ruleset changes beyond compatibility verification, and Stage-2 unlock remain unauthorized.
