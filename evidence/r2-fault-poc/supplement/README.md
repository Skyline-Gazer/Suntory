# B2-W0-FAULT-POC supplement — live cross-runtime takeover, N5 usage, BLK-06

Authority: GH #15 comments `7367330448` and `7367463777`; Owner closeout instruction #6.
The original 7-scenario PoC and its Tier-2 PASS are **not re-run or re-evaluated** here.
This supplement adds only the two points the review left unverified, plus the BLK-06 filing.

## 1. Live DeepSeek → Composer cross-runtime takeover

| Item | Value |
| :--- | :--- |
| Primary executor (epoch 1) | Suntory Executor, `group/free-deepseek[1m]`, claude runtime, run `01a2398a-2d77-7d87-9fec-a5491f27bd93` |
| Epoch-1 branch / head | `attempt/b2-w0-fault-poc/e1-e990baba` @ `10e62c44f08160bd023084fa8378de894012698d` |
| Replacement executor (epoch 2) | Suntory Composer Executor, `composer-2.5`, Cursor DevBox, run `01a23a36-a786-7c54-a137-6d9692c270bb` |
| Epoch-2 branch / head | `attempt/b2-w0-fault-poc/e2-692c270b` @ `0de483bcc2d527b609e3250f2ab0d03d87594a5e` |
| Epoch-2 lease | `lease-b2-w0-fault-poc-live-e2-692c270b` |
| Resume inputs | checkpoint JSON + pushed git commit only (`transcript_read=false`, `prior_worktree_read=false`) |
| Sandbox issue | THEB-37 (`01a23a36-a74b-7bfb-a5b0-6b28ef0acabf`) |

Terminal `usage[]` for the takeover run (authoritative model readback):

```json
{"provider":"cursor","model":"composer-2.5","input_tokens":29922,"cache_read_tokens":514880,"cache_write_tokens":0,"output_tokens":8414}
```

## 2. Live stale-writer retest

- Real epoch-1 commit `10e62c44…` evaluated against active epoch 2 / lease `lease-b2-w0-fault-poc-live-e2-692c270b`:
  **`STALE_EPOCH_REJECTED`** (promoter layer).
- A real epoch-1-tagged comment posted after the handoff (`01a23a38-a6ee-7675-823a-20f70762bd3c`):
  **`STALE_COMMENT_FENCED`** (comment layer).
- Epoch-1 branch still present on origin; nothing was reset, cleaned, or force-deleted.

## 3. N5 independence readback

| Side | Run | Provider | Model | Family |
| :--- | :--- | :--- | :--- | :--- |
| Executor primary | `01a2398a-2d77-7d87-9fec-a5491f27bd93` | `claude` | `group/free-deepseek[1m]` | deepseek |
| Executor takeover | `01a23a36-a786-7c54-a137-6d9692c270bb` | `cursor` | `composer-2.5` | composer |
| Reviewer (supplement) | Planner prior `01a23728-8a14-708b-a883-fd82b3531f92` | `antigravity` | `gemini-4-neon-xhigh` | gemini-neon |

Observed routing providers are distinct. The free-route gateway's *upstream* alias remains
`GATEWAY_ALIAS_UNVERIFIED`; the Cursor and Antigravity subscription routes are directly
observed. The reviewer run dispatched by the `in_review` wakeup will add its own terminal
`usage[]`.

## 4. BLK-06 / BLK-11 filing

Owner-supplied Cursor console evidence (GH #15 `7367463777` item 4): Pro $20/mo; Cursor Models
pool 1% used, Other Models 0%; **On-Demand Spending Disabled; Monthly Limit Disabled**.

- Composer 2.5 Standard: `QUALIFIED_CONFIRMED` — effective model `VERIFIED_TERMINAL_USAGE`
  (`cursor` / `composer-2.5`), zero-overage `CONFIRMED_DISABLED_BY_OWNER_CONSOLE`, quota pool
  `CURSOR_MODELS_POOL`.
- Codex GPT-6.2 Sol: still `LOCKED_UNVERIFIED` (no agent bound, no model configured).
- No itemized historical charges, exact Composer-only quota, or per-model cost is inferred.
  `cost_usd_ticks == 0` with uncosted counters remains `COST_UNKNOWN`, never `$0.00`.

## 5. Conformance findings (recorded, not hidden)

1. `CHECKPOINT_V2_NONCONFORMANT`: the epoch-2 checkpoint is missing `exact_next_safe_action`,
   so it does not fully validate against `suntory.checkpoint/v2`. Fencing fields are complete.
2. `CHECKPOINT_COMMIT_NOT_REACHABLE`: the epoch-2 checkpoint's
   `last_verified_checkpoint.commit_sha` (`460e4624…`) is a pre-amend commit that is not
   reachable from the pushed branch; the authoritative pushed HEAD is `0de483bc…`.

These do not invalidate the live takeover, the model readback, or the fence rejection, but the
replacement checkpoint is not fully self-validating. The supplement reviewer should adjudicate
whether a bounded follow-up is required.

## Artifacts

```
live-handoff/e1-checkpoint.json          epoch-1 checkpoint (primary executor)
live-handoff/e1-task.log                 epoch-1 handoff state
supplement/live-handoff-evidence.json    collector result (gate, comment fence, preservation)
supplement/usage-takeover-composer.json  terminal usage[] for the takeover run
supplement/usage-executor-reviewer-planner.json  per-run usage rows
supplement/n5-independence.json          N5 mapping
supplement/blk-06-owner-console-evidence.json    Owner Cursor console evidence
supplement/blk-11-route-qualification-supplement.json  updated route qualification
supplement/SHA256SUMS                    supplement integrity manifest
```
