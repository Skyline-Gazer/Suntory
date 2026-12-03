# B2-W0-FAULT-POC — synthetic fault-injection PoC report

- **Work package**: `B2-W0-FAULT-POC` (Wave W0 / `platform-qualification`)
- **Multica issue**: THEB-31 (`01a2398a-2d4f-7254-8ac2-fbeefd0774e4`)
- **Run**: `01a2398a-2d77-7d87-9fec-a5491f27bd93`
- **Input baseline**: `f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2` (product `dev`)
- **Planning baseline**: `84e06ad5cce7da3546ef87e1f64fccbf1e654ebe`
- **L1 authority**: GH #15 comment `7350373665` (`L1_W0_BOOTSTRAP_AUTHORIZED`)
- **Controlling contract**: `docs/analysis/2026-12-02-round2-neon-planning-closeout/05-governance-and-recovery-contracts.md` §6 and `05-checkpoint-contract-v2.example.json`
- **Evidence acceptance**: `NOT_SUBMITTED` — this report is the Executor's delivery, not an acceptance.

## Verdict

**All 7 synthetic scenarios PASS**, including all required negative controls.
**Real paid quota spend: 0. Paid escalation events: 0. Protected refs modified: 0.**
Non-baseline Cursor/Codex lanes were **not dispatched** and remain `LOCKED_UNVERIFIED` under BLK-11.

This PoC does **not** accept itself. Tier-2 independent review (`N5`, fail-closed) is required
before these results may support any `PASS` gate verdict.

## Method and isolation

- All scenario work is synthetic. No real quota was exhausted, no paid API route was activated,
  and no production repository ref was touched.
- Scenarios 1, 2, 5, 6, 7 run against a disposable local bare repository in an external scratch
  directory. `origin` in those scenarios is that bare repo, **not** the GitHub repository.
- Scenario 3 uses the live Multica CLI read-only, plus one `in_progress` transition on this
  issue and one short-lived recovery-lane wakeup probe that was deleted immediately.
- Scenario 4 uses the live `multica repo checkout` (`checkout-keeps-work-v1`) in a disposable
  scratch checkout.
- The server-side fence in the PoC is a local `pre-receive` hook that mirrors the intended
  production gate. It is **not** a deployed GitHub ruleset; `BLK-07` remains a separate W0 item.

Observed platform version: `multica 0.14.0 (commit 3d2dbf62a)`. The frozen planning pack
references `0.13.0`; the CLI behavior exercised here is 0.14.0 and is recorded as such rather
than assumed identical.

## Scenario results

| # | Scenario | Result | Key evidence |
| :-: | :--- | :---: | :--- |
| 1 | Mid-task interrupt + cross-process `suntory.checkpoint/v2` resume onto a new `attempt/*/e2-*` branch, zero transcript dependency | **PASS** | `results/scenario-1.json`; `checkpoints/e2-resumed.example.json` |
| 2 | Deterministic product test `FAIL` is not misclassified as quota failover | **PASS** | `results/scenario-2.json` |
| 3 | Fixed `in_progress` handler conflict avoidance (`BLK-08` / `BLK-12`) | **PASS** | `results/scenario-3.json`; `raw/` |
| 4 | Same-host dirty worktree preservation without forced cleanup | **PASS** | `results/scenario-4.json`; `raw/dirty-worktree-*` |
| 5 | All-approved-routes-exhausted bounded stop | **PASS** | `results/scenario-5.json`; `checkpoints/exhausted.example.json` |
| 6 | Partitioned stale-writer / returning old-host rejection | **PASS** | `results/scenario-6.json` |
| 7 | Secret-leak checkpoint rejection & unrecovered-work preservation | **PASS** | `results/scenario-7.json` |

### Scenario 1 — checkpoint resume without transcript

Epoch 1 was interrupted after pushing commit `530d98ed…` on
`attempt/b2-w0-fault-poc/e1-1f27bd93`, leaving two unpushed local files. A replacement process
was started with `env -i` in a clean directory and given only the origin path, the checkpoint
path, and the new `(epoch=2, lease_id)` pair. It read exactly two sources:

1. `git-object`: `evidence/b2-w0-fault-poc/.checkpoint.json` from the pushed epoch-1 commit;
2. `git-tree`: the file list of that same pushed commit.

It recorded `transcript_read=false` and `prior_worktree_read=false`, wrote only to
`attempt/b2-w0-fault-poc/e2-1f27bd93`, and produced checkpoint commit `4b1c3eca…`. The epoch-1
worktree and its unpushed files were left intact.

### Scenario 2 — product FAIL non-escalation

A deterministic failing test (`AssertionError`, exit 1) classified as `PRODUCT_TEST_FAIL`,
never `QUOTA_EXHAUSTED`. Disposition: `TERMINAL_FAIL` / `NONE`, no route failover, zero paid
escalation. A control input carrying a `429 insufficient_quota` signature still classified as
`QUOTA_EXHAUSTED`, proving the classifier distinguishes the two.

### Scenario 3 — fixed `in_progress` handler avoidance

- The legacy workflow `Suntory Engineering` (`aaeac13b…`) binds `in_progress` to agent
  `36e9ad7e…` (Suntory Executor) — the conflict described by `BLK-12`.
- The active workflow `Suntory Engineering V2` (`e02501e2…`) has **all seven** statuses at
  `handler=none`.
- Live readback after moving THEB-31 to `in_progress`: status `in_progress`, assignee unchanged
  at `36e9ad7e…`, and **exactly one** run exists (the current Executor run). No duplicate
  Executor run and no non-Executor run was created.
- A `task.failed` wakeup targeting the distinct Reviewer agent (`f2729214…`) was registered to
  prove the non-handler recovery dispatch lane is available; it was deleted before it could
  fire, and the wakeup list is empty.

### Scenario 4 — dirty worktree preservation

A disposable checkout was dirtied (modified `README.md` + untracked
`UNRECOVERED_LOCAL_ARTIFACT.txt`). A second `multica repo checkout` reported
“Kept the existing checkout … nothing was reset, cleaned, or switched; only remote refs were
fetched.” Both files and the exact dirty status survived unchanged.

### Scenario 5 — bounded exhaustion

Two included free routes were synthetically exhausted. After `max_recovery_attempts = 2` the
state machine stopped cleanly at `Recovery State = EXHAUSTED`,
`execution_disposition = TERMINAL_BLOCKED`, `product_gate_verdict = NOT_VERIFIED`, with zero
further wakeups and zero paid-escalation events. Only `INCLUDED_FREE_ROUTE` billing classes
appear in the event log. The exhausted checkpoint validates against the v2 schema, including
the `EXHAUSTED ⇒ TERMINAL_BLOCKED + NOT_VERIFIED` invariant.

### Scenario 6 — stale writer / old host rejection

With active epoch 2:

- promoting the epoch-1 commit returned `STALE_EPOCH_REJECTED`;
- an epoch-1 comment returned `STALE_COMMENT_FENCED`;
- an epoch-2 commit carrying the stale epoch-1 lease returned `LEASE_MISMATCH_REJECTED`;
- a forced zombie push of the epoch-1 commit to the canonical ref was rejected by the
  server-side `pre-receive` fence (`STALE_EPOCH_REJECTED`);
- a forced push carrying the wrong lease was rejected (`LEASE_MISMATCH_REJECTED`);
- the canonical ref stayed at the epoch-2 commit and the epoch-1 attempt ref remained present
  and read-only.

### Scenario 7 — secret/local-path rejection & unrecovered work

A checkpoint containing a synthetic GitHub token, a synthetic OpenAI key, and a synthetic
runtime-local path failed the pre-commit gate closed. **No commit was created**; local `HEAD`
and the remote attempt ref were byte-identical before and after. Missing, corrupted, and
`null` checkpoints also failed closed. The epoch-1 unpushed work remained on disk and is flagged
in the epoch-2 checkpoint as `unrecovered_local_host_work: true` with disposition
`READ_ONLY_FORENSIC_AUDIT`.

## BLK-11 — non-baseline route qualification (BLK-06 = B)

Full record: `results/blk-11-route-qualification.json`.

| Candidate | Observable | Verdict |
| :--- | :--- | :--- |
| Cursor Composer 2.5 **Standard** | Multica agent string is `composer-2.5`; the Cursor CLI's own selection resolves to `default`/`auto` (`displayName: Auto`), `hasChangedDefaultModel=false`; auth present | `LOCKED_UNVERIFIED` |
| Codex **GPT-6.2 Sol** | No Multica agent bound to the Codex runtime; no `model = "gpt-6.2-sol"` configured; `auth_mode=chatgpt`, OAuth present, API-key value empty | `LOCKED_UNVERIFIED` |

Zero-overage enforcement and quota-pool independence are **not observable from the client** and
are recorded as `UNKNOWN`, never inferred. Neither lane was dispatched, so neither consumed
subscription or API quota. Baseline routes (DeepSeek / GLM / Neon) are unaffected.

## Limitations and residual unknowns

1. **No live cross-runtime agent substitution.** The replacement executor was a distinct
   clean-environment OS process, not a second live Multica agent. A true cross-runtime
   executor swap requires a second baseline Executor that does not exist, or a Cursor/Codex
   lane, which BLK-11 leaves locked. The protocol-level claim (resume from checkpoint + pushed
   commit only) is proven; the live agent-substitution claim is not.
2. **PoC fence is a local hook, not a deployed ruleset.** `BLK-07` (GitHub rulesets, shared
   admin-credential bypass) is out of scope for this WP and remains open.
3. **Canonical promotion is not performed here.** This evidence is delivered on the isolated
   attempt branch. Promotion to `evidence/r2-fault-poc` is reserved for the Single Authorized
   Promoter (Suntory Integrator), after independent review.
4. **Platform version drift.** Exercised on Multica `0.14.0`; the frozen pack cites `0.13.0`.

## Reproduction

```sh
node evidence/r2-fault-poc/run-fault-poc.mjs
node evidence/r2-fault-poc/lib/blk11-qualify.mjs
sha256sum -c evidence/r2-fault-poc/SHA256SUMS
```

The harness writes `results/summary.json`, one `results/scenario-<n>.json` per scenario,
`results/timeline.json`, and refreshes `SHA256SUMS`. It requires `git`, Node ≥ 22, and the
Multica CLI; scenarios 3 and 4 require live Multica access.

## Artifact inventory

```
run-fault-poc.mjs                     orchestrator (7 scenarios + negative controls)
lib/checkpoint.mjs                    suntory.checkpoint/v2 validator + cross-field invariants
lib/hygiene.mjs                       secret / runtime-local-path pre-commit gate
lib/promoter.mjs                      6-check Single Authorized Promoter gate + comment fencing
lib/recover-executor.mjs              clean-process checkpoint resume executor
lib/blk11-qualify.mjs                 BLK-11 route qualification (read-only, redacted)
checkpoints/e2-resumed.example.json   valid epoch-2 checkpoint
checkpoints/exhausted.example.json    valid bounded-exhaustion checkpoint
results/                              per-scenario results, summary, timeline, BLK-11
raw/                                  sanitized live CLI readbacks (no runtime-local paths)
runbook.md                            operator recovery runbook
SHA256SUMS                            integrity manifest
```
