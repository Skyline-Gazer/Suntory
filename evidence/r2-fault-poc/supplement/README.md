# B2-W0-FAULT-POC supplement — live cross-runtime takeover, N5 usage, BLK-06, Path A repair

Authority: GH #15 comments `7367330448` and `7367463777`; Owner closeout instruction #6;
THEB-31 comment `01a23a47-37e5-7812-9f72-2d094a6ba8a2` (Path A bounded F1–F5 repair).

The original seven-scenario PoC (`attempt/b2-w0-fault-poc/e1-1f27bd93` @ `d6e06019`) and its
Tier-2 PASS are **not re-run or re-evaluated** here. This supplement adds the live cross-runtime
takeover, the N5 usage readback, the BLK-06 filing, and the bounded Path A corrections.

## 1. Live DeepSeek → Composer cross-runtime takeover

| Item | Value |
| :--- | :--- |
| Live-handoff epoch-1 owner | Suntory Executor, `group/free-deepseek[1m]`, claude runtime, run `01a23a33-d083-79be-8911-b4bde990baba` |
| Epoch-1 branch / head | `attempt/b2-w0-fault-poc/e1-e990baba` @ `10e62c44f08160bd023084fa8378de894012698d` |
| Replacement executor (epoch 2) | Suntory Composer Executor, `composer-2.5`, Cursor DevBox, run `01a23a36-a786-7c54-a137-6d9692c270bb` |
| Epoch-2 branch / head | `attempt/b2-w0-fault-poc/e2-692c270b` @ `0de483bcc2d527b609e3250f2ab0d03d87594a5e` |
| Epoch-2 lease | `lease-b2-w0-fault-poc-live-e2-692c270b` |
| Resume inputs | checkpoint JSON + pushed git commit only (`transcript_read=false`, `prior_worktree_read=false`) |
| Sandbox issue | THEB-37 (`01a23a36-a74b-7bfb-a5b0-6b28ef0acabf`) |

The original seven-scenario PoC run is `01a2398a-2d77-7d87-9fec-a5491f27bd93` on
`attempt/b2-w0-fault-poc/e1-1f27bd93` @ `d6e06019`; it is **not** the live-handoff epoch-1 run.

Terminal `usage[]` for the takeover run (authoritative model readback):

```json
{"provider":"cursor","model":"composer-2.5","input_tokens":29922,"cache_read_tokens":514880,"cache_write_tokens":0,"output_tokens":8414}
```

## 2. Live stale-writer retest

- Real epoch-1 commit `10e62c44…` evaluated against active epoch 2 / lease `lease-b2-w0-fault-poc-live-e2-692c270b`:
  **`STALE_EPOCH_REJECTED`** (promoter layer).
- A real epoch-1-tagged comment posted after the handoff (`01a23a38-a6ee-7675-823a-20f70762bd3c`):
  **`STALE_COMMENT_FENCED`** (comment layer).
- Re-evaluated against the active epoch 3 (Path A), both the epoch-1 commit `10e62c44…` and the
  epoch-2 commit `0de483bc…` are **`STALE_EPOCH_REJECTED`**.
- Epoch-1 and epoch-2 branches are still present on origin; nothing was reset, cleaned, or
  force-deleted.

## 3. N5 independence readback

| Side | Run | Provider | Model | Family |
| :--- | :--- | :--- | :--- | :--- |
| Original PoC executor | `01a2398a-2d77-7d87-9fec-a5491f27bd93` | `claude` | `group/free-deepseek[1m]` | deepseek |
| Live-handoff epoch-1 owner | `01a23a33-d083-79be-8911-b4bde990baba` | `claude` | `group/free-deepseek[1m]` | deepseek |
| Takeover executor | `01a23a36-a786-7c54-a137-6d9692c270bb` | `cursor` | `composer-2.5` | composer |
| Original Tier-2 reviewer | `01a23996-d4dd-7913-a0fd-9ecf5ec867e4` | `omp` | `group/free-glm` | glm |
| Supplement reviewer | `01a23a3b-ac02-7006-bbe9-7b66e6cf305a` | `antigravity` | `gemini-4-neon-xhigh` | gemini-neon |

Observed routing providers are distinct. The free-route gateway upstream aliases remain
`GATEWAY_ALIAS_UNVERIFIED`; the Cursor and Antigravity subscription routes are directly observed.
The original seven-scenario package retains its own `GATEWAY_ALIAS_UNVERIFIED` N5 caveat; it was not
retroactively cleared.

## 4. BLK-06 / BLK-11 filing (F5 wording)

Owner-supplied Cursor console evidence (GH #15 `7367463777` item 4): Pro $20/mo; Cursor Models
pool 1% used, Other Models 0%; **On-Demand Spending Disabled; Monthly Limit Disabled**.

- Zero incremental overage spend is configured; no paid escalation occurred.
- The Pro $20/mo subscription allowance was consumed from the **combined Composer / Cursor Grok
  `Cursor Models` pool**; it was not itemized per model.
- Composer 2.5 Standard (not Fast) rests on the accepted THEB-34 readback
  (`model: "composer-2.5"`, `service_tier: ""`).
- Historical charges are not separately itemized; economic cost remains `COST_UNKNOWN`.
  `cost_usd_ticks == 0` with uncosted counters is never reported as `$0.00`.
- Codex GPT-6.2 Sol remains `LOCKED_UNVERIFIED`.

## 5. Option 1 narrow repair (F1–F5 closure)

F1–F3 were independently verified PASS by the Planner (run `01a23a50-adf4-7495-ae30-85fcdf7ca8c3`).
The prior commit `3927fd04` left F4/F5 unapplied because four file writes landed outside the
repository; Option 1 re-applies them on the active epoch-4 branch.

Active epoch-4 branch: `attempt/b2-w0-fault-poc/e4-f48a4c50`, lease
`lease-b2-w0-fault-poc-live-e4-f48a4c50`, owner run
`01a23a60-820d-745a-8d4b-d4d9f48a4c50`. It is a non-amending child of the pushed epoch-3 head
`3927fd04…`; the epoch-4 checkpoint names that reachable parent.

| Finding | Repair |
| :--- | :--- |
| **F1** `CHECKPOINT_V2_NONCONFORMANT` | Conformant `live-handoff/e4-checkpoint.json` (`validateCheckpoint().ok === true`, `exact_next_safe_action` present, real UTC timestamp). `lib/checkpoint-select.mjs` rejects any non-conformant checkpoint; the collector no longer accepts on fencing identity alone. |
| **F2** `CHECKPOINT_COMMIT_NOT_REACHABLE` / false `pushed_to_origin` | `last_verified_checkpoint.commit_sha` names the pushed epoch-3 head `3927fd04…`, a reachable ancestor of the epoch-4 branch. No `--amend`, no orphan SHA. Active fence is recorded in issue metadata. |
| **F3** sealed branch mutation | No Option 1 commit is pushed to `attempt/b2-w0-fault-poc/e1-e990baba`, `attempt/b2-w0-fault-poc/e2-692c270b`, or `attempt/b2-w0-fault-poc/e3-7f6c06c5`; all remain read-only forensic audit refs. The repair commit carries epoch-4 trailers and passes `promoterGate()` with `PROMOTED`. The supplement manifest is scoped to `evidence/r2-fault-poc/supplement/**` and does not collide with the accepted top-level manifest. |
| **F4** run ID misattribution | Committed the actual updates to `n5-independence.json` (live-handoff run `01a23a33-d083…`, review run `01a23a3b-ac02…`), `README.md`, the usage bundle, and `lib/live-handoff-collect.mjs`. `git diff 3927fd04…HEAD` shows all four changed. |
| **F5** BLK-11 wording | Committed the actual updates to `blk-11-route-qualification-supplement.json` (no `real_paid_spend`, `COST_UNKNOWN`, combined pool) and `blk-06-owner-console-evidence.json` (combined Composer / Cursor Grok pool, THEB-34 Standard readback). |

Validators: `lib/build-path-a-evidence.mjs` now derives every F1–F5 status from file content and
real refs (no hardcoded `FIXED`); `lib/validate-path-a.mjs` asserts the changed files, the F4/F5
content, the absence of `real_paid_spend`, and the spend-accounting wording.

The sealed `e2-checkpoint.json` is retained byte-identical as historical evidence; the epoch-3 and
epoch-4 checkpoints supersede it as resume sources.

## Artifacts

```
live-handoff/e1-checkpoint.json          epoch-1 checkpoint (sealed, read-only)
live-handoff/e1-task.log                 epoch-1 handoff state
live-handoff/e2-checkpoint.json          epoch-2 checkpoint (sealed; superseded by epoch 3)
live-handoff/e2-takeover.log             epoch-2 takeover log
live-handoff/e3-checkpoint.json          conformant epoch-3 checkpoint (sealed; superseded by epoch 4)
live-handoff/e4-checkpoint.json          conformant epoch-4 Option 1 checkpoint
live-handoff/SHA256SUMS                  live-handoff integrity manifest
supplement/live-handoff-evidence.json    live takeover, fencing retest, preservation, supersession
supplement/path-a-repair.json            F1-F5 repair record and pre-commit gate simulation
supplement/usage-executor-reviewer-planner.json  per-run usage + THEB-31/THEB-37 aggregates
supplement/usage-takeover-composer.json  terminal usage[] for the takeover run
supplement/n5-independence.json          N5 mapping (corrected run attribution)
supplement/blk-06-owner-console-evidence.json    Owner Cursor console evidence
supplement/blk-11-route-qualification-supplement.json  updated route qualification
supplement/SHA256SUMS                    supplement-scoped integrity manifest
```
