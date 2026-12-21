# #154 Revision 3 delivery evidence — 2026-12-21

Status: OPEN. No merge, cutover, ruleset change, release, deployment or Stage-2 unlock.

## Candidate lineage

- dev baseline: `b6eec48002f4f186b0afa840c81d1a737a90c020`
- initial Revision 3 candidate: `e6db577af7fe066915871546b8f4c4babbff73eb`
- earlier hosted candidate: `76a478cb134b32bf77f55475e40eeaa81e4b3b1e`
- repaired hosted candidate: `8ac334754b548bc7e748154c8deda5d21415438b`
- repaired candidate tree: `2b52aa05e67c7b55ce33582967e2abebd72f48b9`
- Draft PR: <https://github.com/Skyline-Gazer/Suntory/pull/188>

## Preserved failures and limitations

- `76a478cb` PR run `50731437767` failed on the docs Build path because the independent P-15 verifier invoked `tsx` without installing dependencies. The failed log is preserved in `raw/run-50731437767-failed-build.log`.
- Invalid probe branch `ci/s154-perf-r3` is preserved. Its docs and routine commits were conservatively classified as `qualifying`; the scope logs are preserved. These runs are not performance evidence for Tasks 3.1 or 3.2.
- P-07 remains `OPEN_LIMITATION`. `GATE-L5-DEP-COMPAT` remains open. No DEP-COMPAT P-01..P-26 PASS is claimed.
- Historical docs 87s/60s and routine 189s/180s remain `PERFORMANCE_MISS`.
- New docs probe is 77s/60s, `PERFORMANCE_MISS`. New routine probe is 179s/180s and within target.
- Contract activation records remain prospective. No retrospective activation credit is claimed.

## Valid performance probes

| Class | Candidate | Tree | Run | Result |
|---|---|---|---|---|
| Docs | `91249d17c2adb80af7441d6f563572ec7309e85f` | `055721e6e3c4d3c4b910b9b8d013f53e9b808bd8` | `50734668648` | `documentation`; 0 site builds, 0 browser runs, 0 Frozen, Build install skipped; 77s vs 60s, `PERFORMANCE_MISS` |
| Routine | `ab3a576619ea4997e279bb2d2658e48aa53ebfda` | `547fba64e85c0eadd7468ad9b729a1fedebaab84` | `50734782282` | `routine_product`; 1 root build, 1 browser run, 0 Frozen, no qualification; 179s vs 180s |

Machine-readable receipt: `perf-qualification-r3b.json`.

## Rollback rehearsal

A detached worktree was created from `8ac33475`, and the workflow, Playwright and scripts diff was reverse-applied to baseline `b6eec480`. The restored scoped tree matched the baseline exactly. The baseline did not contain `qualification.yml`. Node runtime tests passed using the primary worktree dependency set. Full product build was not repeated in the detached worktree, and that limitation is retained in `rollback-result.json`.

## Role and model routing

All non-GC sessions used `magpie / cursor/composer-2.5`. Singer journal evidence was verified from the Codex session records. Historical sessions remain on disk. Implementer, independent reviewer and Gate Owner remain separate roles and contexts.
