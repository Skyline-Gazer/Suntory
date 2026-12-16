# GATE-RESOURCE-CLOSEOUT — #154 bounded cleanup report

Generated: `2026-12-16T15:44:23.191326Z`

Accountable Owner: incumbent Codex/GPT GC. Independent verification: Gibbs. This report addresses cleanup and storage control only; it does not close #154 or alter its fail-closed DEP-COMPAT P-15 boundary.

## Storage accounting

The report separates nominal directory accounting from directly measured filesystem deltas. It does not substitute one for the other.

| Phase | Removed targets | Nominal or root-accounted reclaim | Directly measured reclaim |
|---|---:|---:|---:|
| Phase 1 — dependency/cache trees | 46 | 14,799,436 KiB | Not available; no before/after `df` snapshot |
| Phase 2 — allowlisted duplicates | 43 | 4,097,252 KiB | 4,195,356,672 bytes (3.91 GiB): 4,110,548,992 tmpfs + 84,807,680 ext4 |
| Phase 3 — post-publication obsolete roots | 3 | 7,663,012 KiB | 3,253,821,440 bytes (3.03 GiB) for the captured ext4 deletion; no `df` capture for the first two |
| **Recorded total** | **92** | **26,559,700 KiB (25.33 GiB)** | **7,449,178,112 bytes (6.94 GiB)** |

These are sequential, non-overlapping phases. The measured total excludes Phase 1 and the two Phase 3 deletions lacking before/after df snapshots; nominal totals are not substituted for measured capacity.

Phase 3 removed:

- `/tmp/s154-final-matrix-final` — 3,148,380 KiB nominal (tmpfs); no captured `df` delta. Canonical exact-candidate matrix evidence published before deletion.
- `/home/ian/workspace/tmp/s154-tarball-control-20261216` — 1,279,020 KiB nominal (ext4); no captured `df` delta. Canonical tarball and reconciliation published before deletion.
- `/home/ian/workspace/tmp/s154-final-matrix` — 3,235,612 KiB nominal (ext4); measured `3,253,821,440` bytes. Obsolete a8bbb30e matrix retained remotely at 90d731e0 before deletion. Root ext4 used bytes moved from 83844538368 to 80590716928.

Current snapshot:

- `/tmp` (tmpfs): 2,766,843,904 bytes used of 16,824,721,408 (17%).
- `/` (ext4): 76,738,875,392 bytes used of 126,493,868,032 (61%).
- Root used capacity relative to the Phase 3 post-deletion snapshot: -3,851,841,536 bytes. This later snapshot reflects ongoing filesystem activity after Phase 3. It is not attributed to this gate and does not alter the independently recorded Phase 3 before/after deletion delta.

## Preservation and disposition

- All three published cleanup targets are absent. No target was removed before its immutable evidence was published.
- Protected dirty hashes remain identical to the continuity checkpoint.
- Candidate, original dirty, audit and P-15 negative-control worktrees remain intact.
- Shared dependency caches and unrelated project resources were not removed.
- Every retained top-level #154 environment or scratch artifact within the documented inventory scope is listed in the JSON report with an explicit reason.
- Retained top-level #154 scratch/evidence total at snapshot: 3,220,672 KiB (3.07 GiB). Broad cleanup remains deferred until #154 closeout.

Inventory scope: Top-level entries in /tmp or /home/ian/workspace/tmp with a #154-specific name, plus top-level /tmp artifacts independently tied to #154 by content or provenance. Generic runtime, agent and unrelated-project entries without #154 attribution are excluded.

## Root cause

The ext4 routing requirement was not enforced at qualification-runner entry. The exact-candidate runner accepted /tmp/s154-final-matrix-final as runner_root, placed its private temporary tree, tool copy, candidate and consumer node_modules, npm cache, pnpm stores, and compile cache below it, while /tmp resolves to tmpfs.

Evidence:

- matrix/evidence/run.json: runner_root=/tmp/s154-final-matrix-final; environment.tmpdir=tmp; npm_config_cache=cache/npm; pnpm stores and 2,390 candidate dependency symlinks were private to that run
- findmnt: /tmp is tmpfs; / is ext4
- cleanup-phase1-completion.json and cleanup-phase1-store-cache-pass.json: repeated node_modules, build-prefix stores, npm/pnpm caches and node compile caches under per-attempt roots

## Prevention plan

- Fail closed at qualification runner entry unless the resolved runner root is on the required ext4 filesystem; do not fall back silently to /tmp.
- Provide an explicit ext4-backed per-run root and install a lifecycle-bound cleanup trap that removes that exact run directory on completion or failure.
- Reuse immutable, lock-verified disk-backed dependency caches and a single verified pnpm tool copy without sharing a mutable node_modules tree.
- Keep per-run consumer and candidate dependency trees isolated where qualification requires it, and remove them only after compact evidence is durably persisted.
- Emit before/after df and du accounting plus the resolved mount type in each run receipt so storage reclaim is auditable without repeating broad inventories.
- After #154 reaches closeout, perform one final allowlisted removal of every remaining obsolete qualification environment; retain active worktrees, protected dirty work, published evidence and shared caches.

## Retained top-level #154 environments and scratch

These paths are retained intentionally. Small logs and review scratch are included so the disposition is complete within the documented scope rather than inferring deletion safety.

| KiB | Disposition | Reason | Path |
|---:|---|---|---|
| 142,572 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/home/ian/workspace/tmp/s154-5-budget` |
| 193,856 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/home/ian/workspace/tmp/s154-5-gate` |
| 40,052 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/home/ian/workspace/tmp/s154-5-i4e` |
| 482,816 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/home/ian/workspace/tmp/s154-5-pack` |
| 924,276 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/home/ian/workspace/tmp/s154-compat` |
| 11,248 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/home/ian/workspace/tmp/s154-final-controls` |
| 37,256 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/home/ian/workspace/tmp/s154-final-env` |
| 3,348 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/home/ian/workspace/tmp/s154-final-peer` |
| 20,840 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/home/ian/workspace/tmp/s154-final-r9` |
| 132,004 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/home/ian/workspace/tmp/s154-final-trial` |
| 16 | retained_historical_evidence_or_scratch | Verified #154 task 4.1/4.2 browser inventory, capture or invalid-input scratch; retained until closeout evidence consolidation. | `/tmp/browser-results.95833755.json` |
| 12 | retained_historical_evidence_or_scratch | Verified #154 CI script, patch or mktemp fixture artifact; retained until closeout evidence consolidation. | `/tmp/ci154-commit.patch` |
| 12 | retained_historical_evidence_or_scratch | Verified #154 CI script, patch or mktemp fixture artifact; retained until closeout evidence consolidation. | `/tmp/ci154.patch` |
| 4 | retained_historical_evidence_or_scratch | Verified #154 CI script, patch or mktemp fixture artifact; retained until closeout evidence consolidation. | `/tmp/ci154.py` |
| 4 | retained_historical_evidence_or_scratch | Verified #154 npm probe/cache configuration artifact; retained until closeout evidence consolidation. | `/tmp/npm-cache-test` |
| 8 | retained_historical_evidence_or_scratch | Verified #154 npm probe/cache configuration artifact; retained until closeout evidence consolidation. | `/tmp/npm-correct-env.json` |
| 0 | retained_historical_evidence_or_scratch | Verified #154 npm probe/cache configuration artifact; retained until closeout evidence consolidation. | `/tmp/npm-env-test.err` |
| 8 | retained_historical_evidence_or_scratch | Verified #154 npm probe/cache configuration artifact; retained until closeout evidence consolidation. | `/tmp/npm-env-test.out` |
| 12 | retained_historical_evidence_or_scratch | Verified #154 task 4.1/4.2 browser inventory, capture or invalid-input scratch; retained until closeout evidence consolidation. | `/tmp/playwright.default.after.list` |
| 12 | retained_historical_evidence_or_scratch | Verified #154 task 4.1/4.2 browser inventory, capture or invalid-input scratch; retained until closeout evidence consolidation. | `/tmp/playwright.default.archived.list` |
| 12 | retained_historical_evidence_or_scratch | Verified #154 task 4.1/4.2 browser inventory, capture or invalid-input scratch; retained until closeout evidence consolidation. | `/tmp/playwright.default.before.list` |
| 12 | retained_historical_evidence_or_scratch | Verified #154 task 4.1/4.2 browser inventory, capture or invalid-input scratch; retained until closeout evidence consolidation. | `/tmp/playwright.default.guard.list` |
| 4 | retained_historical_evidence_or_scratch | Verified #154 task 4.1/4.2 browser inventory, capture or invalid-input scratch; retained until closeout evidence consolidation. | `/tmp/playwright.invalid-empty.out` |
| 4 | retained_historical_evidence_or_scratch | Verified #154 task 4.1/4.2 browser inventory, capture or invalid-input scratch; retained until closeout evidence consolidation. | `/tmp/playwright.invalid-value.out` |
| 4 | retained_historical_evidence_or_scratch | Verified #154 task 4.1/4.2 browser inventory, capture or invalid-input scratch; retained until closeout evidence consolidation. | `/tmp/playwright.parity.before.list` |
| 12 | retained_historical_evidence_or_scratch | Verified #154 task 4.1/4.2 browser inventory, capture or invalid-input scratch; retained until closeout evidence consolidation. | `/tmp/playwright.qualifying.after.list` |
| 12 | retained_historical_evidence_or_scratch | Verified #154 task 4.1/4.2 browser inventory, capture or invalid-input scratch; retained until closeout evidence consolidation. | `/tmp/playwright.qualifying.guard.list` |
| 12 | retained_historical_evidence_or_scratch | Verified #154 task 4.1/4.2 browser inventory, capture or invalid-input scratch; retained until closeout evidence consolidation. | `/tmp/playwright.routine.after.list` |
| 12 | retained_historical_evidence_or_scratch | Verified #154 task 4.1/4.2 browser inventory, capture or invalid-input scratch; retained until closeout evidence consolidation. | `/tmp/playwright.routine.archived.list` |
| 12 | retained_historical_evidence_or_scratch | Verified #154 task 4.1/4.2 browser inventory, capture or invalid-input scratch; retained until closeout evidence consolidation. | `/tmp/playwright.routine.guard.list` |
| 12 | retained_historical_evidence_or_scratch | Verified #154 task 4.1/4.2 browser inventory, capture or invalid-input scratch; retained until closeout evidence consolidation. | `/tmp/playwright.union.archived.list` |
| 0 | retained_probable_related_probe | Adjacent #154 pnpm probe candidate with no internal marker; retained conservatively rather than deleted without attribution. | `/tmp/pnpm-home-test` |
| 68 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-42-consolidated` |
| 128 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-42-scripts` |
| 896 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-42-v2` |
| 0 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-42-v2-check.err` |
| 4 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-42-v2-check.out` |
| 12 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-42-v2-dist-check.out` |
| 104 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-5-browser` |
| 152 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-5-peer` |
| 1,740 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-apply5-final` |
| 45,796 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-browser` |
| 0 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-budget-check.err` |
| 4 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-budget-check.out` |
| 8 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-candidate-run-49823116393.json` |
| 4,104 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-candidate-run-49823116393.log` |
| 8 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-candidate-run-latest.json` |
| 4 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-catalog2.py` |
| 4 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-catalog3.py` |
| 28 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-closeout-review` |
| 99,988 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-compare` |
| 0 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-config-probe` |
| 32 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-dep-p06-gibbs` |
| 109,596 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-dep-p06-godel` |
| 32,904 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-distinct` |
| 44 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-final-contract` |
| 76 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-final-controls-prep` |
| 60 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-final-env-runner.mjs` |
| 152 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-final-peer-staging` |
| 8 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-final-qa-pre.md` |
| 36 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-final-upstream` |
| 20 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-gate-owner-closeout` |
| 12 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-gate2.md` |
| 8 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-gh-repo.json` |
| 48 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-godel-check.out` |
| 48 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-godel-verify.out` |
| 1,256 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-handoff` |
| 12,436 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-i4` |
| 744 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-i4e-recovery-curie` |
| 364 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-i4e-recovery-lagrange` |
| 8 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-matrix-final-logs` |
| 8 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-matrix-final-logs-2` |
| 2,136 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-native-42` |
| 8 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-negative-run-49823275333.json` |
| 4,108 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-negative-run-49823275333.log` |
| 0 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-npm-check.err` |
| 76 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-npm-check.out` |
| 8 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-npm-config-probe` |
| 12 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-p15-control-jobs.json` |
| 4,892 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-p15-control-live.log` |
| 16 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-p15-control-run.json` |
| 10,312 | active_authorized_worktree | Current candidate or exact P-15 negative-control worktree; active execution state. | `/tmp/s154-p15-invocation-removed` |
| 11,184 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-pack-03ed` |
| 76 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-pack-check.out` |
| 97,552 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-pagination` |
| 4 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-pnpm-config-probe` |
| 12 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-qa-addendum.md` |
| 4 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-qa-last.md` |
| 12,252 | retained_historical_evidence_or_scratch | Focused local R9 run, manual-pack comparison and negative lock-digest controls; qualification scratch, not a Git worktree. | `/tmp/s154-r9-successor` |
| 900 | retained_historical_evidence_or_scratch | Contains WP #154 task 1.4 operational rehearsal report, receipts and fixture repository; retained until closeout evidence consolidation. | `/tmp/s154-rehearsal` |
| 16 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-review2.md` |
| 1,368 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-rollback` |
| 56 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/s154-trace.Y1Ba7sba` |
| 4 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/s154-verify2.log` |
| 4 | retained_unclassified_related_scratch | Related #154 scratch/log/review artifact; no independent proof that it is disposable before #154 closeout. | `/tmp/suntory-154-browser-summary.md` |
| 57,700 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/suntory-154-r8-stage` |
| 179,240 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/suntory-ci154-Q5zqLJ` |
| 331,488 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/suntory-maint.9MDGmSio` |
| 175,260 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/suntory-runtime.ZIdbx2` |
| 444 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/suntory154-browser-controls` |
| 4 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/suntory154-browser-controls.md` |
| 32,084 | retained_historical_evidence_or_scratch | Contains raw #154 qualification, review, CI, recovery, or scratch evidence; retained until final #154 closeout and evidence consolidation. | `/tmp/suntory154-check3` |
| 0 | retained_historical_evidence_or_scratch | Verified #154 CI script, patch or mktemp fixture artifact; retained until closeout evidence consolidation. | `/tmp/tmp.1vin0qSA4l` |
| 4 | retained_historical_evidence_or_scratch | Verified #154 CI script, patch or mktemp fixture artifact; retained until closeout evidence consolidation. | `/tmp/tmp.3bUDKD4VsN` |
| 4 | retained_historical_evidence_or_scratch | Verified #154 CI script, patch or mktemp fixture artifact; retained until closeout evidence consolidation. | `/tmp/tmp.Ik1AXL4szR` |
| 4 | retained_historical_evidence_or_scratch | Verified #154 CI script, patch or mktemp fixture artifact; retained until closeout evidence consolidation. | `/tmp/tmp.OeoBZS3A3a` |
| 0 | retained_historical_evidence_or_scratch | Verified #154 CI script, patch or mktemp fixture artifact; retained until closeout evidence consolidation. | `/tmp/tmp.YSAhta2dMy` |
| 4 | retained_historical_evidence_or_scratch | Verified #154 CI script, patch or mktemp fixture artifact; retained until closeout evidence consolidation. | `/tmp/tmp.cja4zjXupy` |
| 48 | retained_historical_evidence_or_scratch | Contains working copies of #154 simplify-decouple-ci design.md and tasks.md; retained until closeout evidence consolidation. | `/tmp/tmp.q9QCXRIDmD` |
| 4 | retained_historical_evidence_or_scratch | Verified #154 CI script, patch or mktemp fixture artifact; retained until closeout evidence consolidation. | `/tmp/tmp.uPRguq8NFS` |
| 4 | retained_historical_evidence_or_scratch | Verified #154 CI script, patch or mktemp fixture artifact; retained until closeout evidence consolidation. | `/tmp/tmp.vYa16NtDcZ` |
| 4 | retained_historical_evidence_or_scratch | Verified #154 CI script, patch or mktemp fixture artifact; retained until closeout evidence consolidation. | `/tmp/tmp.yLtTekxcwW` |
| 4 | retained_historical_evidence_or_scratch | Verified #154 CI script, patch or mktemp fixture artifact; retained until closeout evidence consolidation. | `/tmp/tmp.zWkec0TKuD` |

Shared resources and active worktrees retained:

- `/home/ian/workspace/suntory-worktrees/simplify-decouple-ci` — 1,483,736 KiB; protected_original_dirty_worktree; Protected dirty experimental worktree; exact recorded contents must be preserved.
- `/home/ian/workspace/suntory-worktrees/simplify-decouple-ci-r9` — 11,648 KiB; successor_candidate_worktree; Authorized successor candidate 03ed25f0; draft PR #166 unmerged.
- `/tmp/suntory-audit-154.am6yLw0n` — 40,520 KiB; evidence_worktree; Active audit-and-analysis worktree used to preserve and publish evidence.
- `/tmp/.pnpm-store` — 1,199,144 KiB; shared_dependency_cache; Shared dependency cache; not owned exclusively by one run and required for safe reuse.
- `/home/ian/workspace/tmp/npm-cache` — 1,075,332 KiB; shared_dependency_cache; Shared disk-backed npm cache; not a temporary qualification root.

## Independent verification

The machine-readable `independent-verification.json` records the final independent verifier verdict and SHA-256 of this report. Earlier verifier rounds are preserved alongside it.

