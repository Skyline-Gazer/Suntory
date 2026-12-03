# B2-W0-GM-POC — Epoch 4 Evidence Report (Owner-authorized post-exhaustion directed repair: R1–R3 + BLK-08 qualification)

- Run `01a23a33-2512-78c5-bd66-45ab1e71d710`; branch `attempt/b2-w0-gm-poc/e4-251278c5`, fence_epoch=4, lease `lease-b2-w0-gm-poc-e4-251278c5`
- Authority: GH #15 `7367330448` (Option A — exactly ONE post-exhaustion Epoch 4) + `7367463777` (NOT_APPLICABLE into Gate Verdict; 5 properties created by Owner — not recreated)
- Epochs 1–3 and PR #37 preserved read-only; **EXHAUSTED history not reset or hidden** — Epoch 4 is recorded as an Owner-authorized directed repair (out-of-budget), not an in-budget recovery
- All files under owned paths `evidence/r2-q-gm-poc/**`; PR #37 remains open/unmerged; **new PR opened from this branch, NOT self-merged**

## R1 (F3) — LIVE_TERMINAL + fixture consistency

- `LIVE_TERMINAL = {done, cancelled, blocked}` per §3.2 anti-deadlock. Live demo against real `blocked` issue THEB-18: `terminal:true`, `open_non_terminal_count_total:0`, `ready_for_consolidation:true` (`n2-live-folding-blocked.json`).
- `n2-violation-result.json` regenerated from its actual input fixture `n2-violation-state.json`: single violation `B2-W4-SP04 candidate_digest_mismatch`, exit 2 — no phantom `B2-W4-SP06/SP07` entries.

## R2 (F5) — hygiene & fencing

- Committed `governance/reconciliation-queue.json` (host-local absolute path in `op`/`error`) **deleted from the tree**.
- Probe suite regenerated: **11 probes, zero ACCEPTED, every failure REJECTED with true `exit=2`** (`checkpoint-failclosed-probes-e4.txt`): stale lease / stale epoch / future epoch / NaN epoch / secret value / secret key / abs-path value / **abs-path key** / missing lease / missing `CKPT_STATE` / missing `FENCE_EPOCH`.
- `scan()` now checks `ABS_PATH` on object keys; `FENCE_EPOCH` is required explicitly on every write (`missing_fence_epoch_env` — no silent default to the active epoch); `gho_` token pattern added (Sourcery S3).

## R3 (F7) — PR #37 triage & runbook

- `BOT-FINDINGS-TRIAGE-PR37.md`: Devin **5/5 resolved**; Sourcery 19 → **13 fixed** (S1–S9, S12, S14, S15, S17 with code changes re-verified), **4 accepted residuals with rationale** (S10 queue RMW, S11-Windows paths, S13 cross-process sync serialization, S16 event idempotency keys), 1 informational.
- Code fixes applied and demonstrated in `n2-e4-validations.json` (exit 2 each): `terminal_blocked_requires_exhausted_recovery`, `expected_wp_list_required`, `duplicate_wp_id`; and in sync: exact numeric stored-id comparison (S9), accurate `state_mutations` on post-set failure (S15), accurate `updated` flag (S17 — run 2 logs `updated:0`).
- Runbook R7 paths corrected to the real files under `evidence/r2-q-gm-poc/evidence/rulesets/` (4/4).

## BLK-08 sandbox qualification (F6/R4 — Owner-created properties, verified natively)

- Definitions verified live: `WP ID` (text); `Acceptance Type` {EVIDENCE, GATE, COORD}; `Gate Verdict` {PENDING, PASS, FAIL, NOT_VERIFIED, **NOT_APPLICABLE**}; `Target Candidate` {poc.5–poc.10, none}; `Recovery State` {NONE, CHECKPOINTED, RECOVERING, EXHAUSTED} (`blk08-property-definitions-e4.json`).
- THEB-35: all 5 set via `multica issue property set` and read back (`WP ID=B2-W0-GM-POC, Acceptance Type=EVIDENCE, Gate Verdict=NOT_VERIFIED, Target Candidate=none, Recovery State=NONE`).
- Invalid values rejected natively: `Gate Verdict=BLOCKED_QUOTA` → exit 1 with valid-option list; `Recovery State=RUNNING` → exit 1.
- Governance gate: `verdict-guard PASS` without ACCEPTED evidence → **exit 2** (`pass_requires_accepted_evidence`); THEB-35 remains NOT_VERIFIED. Honest limit recorded: the native select has no PASS guard — the thin validator is the enforcement point (contract §2.1).
- NOT_APPLICABLE semantics: THEB-36 (recovery sandbox, closed done, genuinely no product gate) set to `NOT_APPLICABLE` and read back — demonstrates the Owner-ruled value in its only legitimate use; never used as a substitute for FAIL/NOT_VERIFIED.
- Verdict-guard `Gate Verdict` domain updated to include NOT_APPLICABLE everywhere (guard + reconcile) per `7367463777`.

## Verification summary

- `biome check` governance/ → exit 0 (`biome-check-e4.txt`); `node --check` both scripts OK.
- Reconcile suite: converged exit 0 / violation fixture exit 2 / blocked-folding ready / no-expected-wps exit 2 / blocked-not-exhausted exit 2 / duplicate wp_id exit 2.
- Sync replay: run 1 `created:1, updated:1`, run 2 `created:0, updated:0`, `child_count:0, children_shape:"object"`, `issue list 36→36`, `comment roots 0→0`, dup-free true.
- Probe suite: 11/11 REJECTED, exit=2, zero ACCEPTED.
- `SHA256SUMS` regenerated over the full tree after the last edit.

## Honest limits

1. Accepted residuals S10/S11-Windows/S13/S16 (see triage doc) — each documented with rationale; none affects the PoC's control objectives in its single-executor, on-demand operating mode.
2. THEB-36 was closed `done` during Epoch 3 testing (left as-is; it is a disposable recovery sandbox) — its `Gate Verdict=NOT_APPLICABLE` is the semantic demonstration, not a product gate outcome.
3. Awaiting Tier 2 clean-scratch review of this PR. No L2 action; `GATE-AUTH-L2-W1-ENGINEERING-RELEASE` remains LOCKED pending this PASS + Owner's BLK-08 acceptance.
