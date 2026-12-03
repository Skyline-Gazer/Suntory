# Fenced recovery runbook (B2-W0-FAULT-POC)

Operator procedure for resuming a failed attempt without a shared mutable branch, without
trusting a returning zombie host, and without silently spending paid quota. This runbook
implements the frozen contract in
`docs/analysis/2026-12-02-round2-neon-planning-closeout/05-governance-and-recovery-contracts.md` §6.

## Preconditions

- The WP has a `suntory.checkpoint/v2` checkpoint pushed to its attempt branch.
- The Recovery Coordinator knows `active_fence_epoch`, `active_lease_id`, and
  `superseded_epochs`. If it does not, stop — do not guess.
- `max_recovery_attempts = 2` (at most three total attempts: e1, e2, e3).
- The route set is subscription-first (`BLK-06 = B`). No paid escalation is authorized.

## 1. Mint the next fence

1. `next_epoch = prev_epoch + 1`; `superseded_epochs = [1..prev_epoch]`.
2. Mint a fresh `lease_id` unique to `(wp, next_epoch, run)`.
3. Record `(active_fence_epoch, active_lease_id, active_attempt_branch, active_owner_run_id)`
   in Multica issue metadata **before** dispatching.
4. Best-effort cancel the prior run. Never assume synchronous acknowledgement.

## 2. Dispatch the replacement

- Target branch: `attempt/b2-w0-fault-poc/e<next_epoch>-<run_short>`. Executors never push to
  `evidence/r2-fault-poc`.
- The replacement receives only the checkpoint JSON and the pushed commit. It must not read the
  prior transcript or the prior worktree.
- Every commit carries:
  `Suntory-WP-ID`, `Suntory-Fence-Epoch`, `Suntory-Lease-ID`, `Suntory-Run-ID`.
- Run the pre-commit gate before every commit: schema validation + secret/local-path scan.
  Any finding blocks the commit.

## 3. Preserve unrecovered work

- Never run `git reset --hard`, `git clean -fd`, or delete a prior attempt branch/worktree.
- Mark prior attempts `READ_ONLY_FORENSIC_AUDIT`.
- If the prior host held unpushed edits, set `unrecovered_local_host_work: true`. Do not
  fabricate or discard them.

## 4. Promote (Single Authorized Promoter only)

Only the designated Promoter (Suntory Integrator) may move an attempt commit to the canonical
branch, and only after all six checks pass:

1. commit trailer `Suntory-Fence-Epoch == active_fence_epoch` — else `STALE_EPOCH_REJECTED`;
2. commit trailer `Suntory-Lease-ID == active_lease_id` — else `LEASE_MISMATCH_REJECTED`;
3. `active_fence_epoch ∉ superseded_epochs`;
4. checkpoint fencing matches the active `(epoch, lease)`;
5. canonical branch has no conflicting un-reviewed commits;
6. secret and runtime-local-path scan passes.

Push with compare-and-swap (`--force-with-lease=<ref>:<expected-old-sha>`) or new-ref creation.
Never blind `--force`.

## 5. Fence comments and transitions

Ignore and tag any comment whose epoch is below the active epoch as `STALE_COMMENT_FENCED`.
A zombie comment must not overwrite `Gate Verdict` or trigger a transition.

## 6. Stop when exhausted

When `recovery_attempt_count >= max_recovery_attempts` and every approved route is exhausted:

- `Recovery State = EXHAUSTED`
- `execution_disposition = TERMINAL_BLOCKED`
- `product_gate_verdict = NOT_VERIFIED`
- register no further wakeups
- perform no paid escalation

`EXHAUSTED` never maps to `FAIL`; quota exhaustion is not a product verdict.

## 7. Escalation

If any of the following is true, stop and report to the Owner instead of improvising:

- a route's billing class or zero-overage state is `UNKNOWN`;
- the effective model behind an alias cannot be verified;
- the only way forward would be incremental API/overage spend;
- protected refs or frozen inputs would need to move.
