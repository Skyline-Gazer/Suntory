# #154 Revision 3 delivery evidence — 2026-12-21

Status: OPEN. Independent QA round 2 is `CONDITIONAL`; no Gate verdict has been
issued. No merge, cutover, ruleset change, release, deployment or Stage-2
unlock.

## Candidate lineage

- dev baseline: `b6eec48002f4f186b0afa840c81d1a737a90c020`
- initial Revision 3 candidate: `e6db577af7fe066915871546b8f4c4babbff73eb`
- earlier hosted candidate: `76a478cb134b32bf77f55475e40eeaa81e4b3b1e`
- repaired hosted candidate: `8ac334754b548bc7e748154c8deda5d21415438b`
- repaired candidate tree: `2b52aa05e67c7b55ce33582967e2abebd72f48b9`
- activation candidate: `c8f487af4bfd2123ed4333b359462fdbff3d3bbd`
- activation candidate tree: `1c0ef00a26d8525ce65da192c4481e6b528a0b8b`
- Draft PR: <https://github.com/Skyline-Gazer/Suntory/pull/188>

## Preserved failures and limitations

- `76a478cb` PR run `50731437767` failed on the docs Build path because the independent P-15 verifier invoked `tsx` without installing dependencies. The failed log is preserved in `raw/run-50731437767-failed-build.log`.
- Invalid probe branch `ci/s154-perf-r3` is preserved. Its docs and routine commits were conservatively classified as `qualifying`; the scope logs are preserved. These runs are not performance evidence for Tasks 3.1 or 3.2.
- P-07 remains `OPEN_LIMITATION`. `GATE-L5-DEP-COMPAT` remains open. No DEP-COMPAT P-01..P-26 PASS is claimed.
- Historical docs 87s/60s and routine 189s/180s remain `PERFORMANCE_MISS`.
- New docs probe is 77s/60s, `PERFORMANCE_MISS`. New routine probe is 179s/180s and within target.
- Contract activation records remain prospective. No retrospective activation credit is claimed.
- The original QA findings file in this directory was compiled by GC and is not
  an independent signature. It remains preserved as historical material.
- Task 2.1 retains an evidence gap: the first observed `ci-routing.test.mjs` run
  passed the combined negative-reporting assertion for missing receipt,
  cancellation, skipped dependency and duplicate producer. No separate
  historical RED for those four scenarios exists, and the archived receipt does
  not fabricate one.

## Valid performance probes

| Class | Candidate | Tree | Run | Result |
|---|---|---|---|---|
| Docs | `91249d17c2adb80af7441d6f563572ec7309e85f` | `055721e6e3c4d3c4b910b9b8d013f53e9b808bd8` | `50734668648` | `documentation`; 0 site builds, 0 browser runs, 0 Frozen, Build install skipped; 77s vs 60s, `PERFORMANCE_MISS` |
| Routine | `ab3a576619ea4997e279bb2d2658e48aa53ebfda` | `547fba64e85c0eadd7468ad9b729a1fedebaab84` | `50734782282` | `routine_product`; 1 root build, 1 browser run, 0 Frozen, no qualification; 179s vs 180s |

Machine-readable receipt: `perf-qualification-r3b.json`.

## Exact activation candidate hosted evidence

Two fresh runs on `c8f487af` completed successfully.

| Event | Run | Qualification | Build | Playwright | Receipt |
|---|---|---|---|---|---|
| Pull request | `50744678927` | success | success | 71 passed | `raw/run-50744678927.json` and `.log` |
| Trusted RC dispatch | `50744792168` | success | success | 71 passed | `raw/run-50744792168.json` and `.log` |

The exact-candidate qualification jobs reported npm package graph 1454 with
SHA-256 `47be11d9fc767ca5fff923cb4ed4b6f49fb7a681f685f6253f0e021fc9f29d52`
and pnpm package graph 1547 with SHA-256
`a571c63cb934de8263e22fac78ba7654196215b85625598e242e685820baa1ea`.
Both package managers installed the same tarball, SHA-256
`5b44aefda773b91c8e447f38fa298994dee45d0e44292ecbfafa886f34563f6d`.
The root `pnpm-lock.yaml` SHA-256 is
`9e4cc5c6ad92a09f8e2a97099fa47724e38ec0dd79fc7e44e0d2a8c64f3d7d06`.

The machine-readable run binding is `exact-candidate-hosted-receipt.json`.

## Independent QA

Two fresh isolated Composer sessions reviewed the exact candidate.

- Round 1 (`01a2975e-7657-7f72-9139-04df2475dda2`) completed before the
  exact-tip hosted runs and red-green receipt were archived. It authorized no
  task box. The independent record is `pontus-round1-independent-qa.md`.
- Round 2 (`01a29773-c5d1-70f2-ba50-deba4e7cfaa5`) verified both exact-tip
  hosted runs as successful and returned `CONDITIONAL`. It authorized Gate/GC
  consideration of Tasks 2.2, 3.2, 4.1 and 3.1, with Task 3.1 carrying the
  mandatory `PERFORMANCE_MISS` footnote. It did not authorize checking Tasks
  2.1, 4.2, 5.1 or 5.2. The independent record is
  `pontus-round2-independent-qa.md`.

Both reviewer sessions recorded `magpie / cursor/composer-2.5`. Their selected
original routing and final events are preserved under `raw/`.

Euclid remains the sole `GATE-SIMPLIFY-DECOUPLE-CI` Owner. This README does not
issue or predict a Gate verdict.

## Rollback rehearsal

A detached worktree was created from `8ac33475`, and the workflow, Playwright and scripts diff was reverse-applied to baseline `b6eec480`. The restored scoped tree matched the baseline exactly. The baseline did not contain `qualification.yml`. Node runtime tests passed using the primary worktree dependency set. Full product build was not repeated in the detached worktree, and that limitation is retained in `rollback-result.json`.

## Role and model routing

All non-GC sessions used `magpie / cursor/composer-2.5`. Singer journal evidence was verified from the Codex session records. Historical sessions remain on disk. Implementer, independent reviewer and Gate Owner remain separate roles and contexts.
