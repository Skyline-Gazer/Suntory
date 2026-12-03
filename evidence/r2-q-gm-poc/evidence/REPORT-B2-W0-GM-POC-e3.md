# B2-W0-GM-POC — Epoch 3 Evidence Report (final bounded recovery attempt: F3/F4/F5/F7 cleared)

- WP: `B2-W0-GM-POC` — Multica THEB-30; run `01a239ed-0132-7d62-bcc4-f385b6450e79`
- Epoch 3 branch: `attempt/b2-w0-gm-poc/e3-0132bcc4`, fence_epoch=3, lease `lease-b2-w0-gm-poc-e3-0132bcc4`, recovery_attempt_count=2 (Epoch 1 initial=0, Epoch 2=1, Epoch 3=2/final per contract §6)
- Base: Epoch 2 branch `attempt/b2-w0-gm-poc/e2-6b2c7789` @ `94c97e20` (preserved read-only; Epoch 1 `2a036bc1` likewise)
- F1/F2: **untouched** (already PASS per Epoch 2 review) — no ruleset or probe-ref changes this epoch; PR #37 remains OPEN and unmerged; **no new PR opened** per dispatch (reviewer verifies this branch directly); no direct pushes to `evidence/r2-q-gm-poc`
- All files strictly under owned paths `evidence/r2-q-gm-poc/**`

## F7 — claimed vs. git content now consistent (root cause: staging copy omitted 4 files from the Epoch 2 commit)

Committed in this epoch (verified present in tree + SHA256SUMS):
`RUNBOOK-rollback-disable.md`, `CLI-TRANSCRIPT-e2.md` + `CLI-TRANSCRIPT-e3.md`, `BOT-FINDINGS-TRIAGE-PR34.md`, `n1-n5-decision-log-e2.txt`, `legacy-audit/project-resources.json`, `ref-snapshot-before.txt`, `n2-violation-state.json` (PASS-violation input fixture), `n2-live-folding-before.json`, `checkpoint-failclosed-probes-e3.txt`, `epoch-rotation-demo.txt`, `biome-check-e3.txt`, `checkpoint-e3.suntory.checkpoint.v2.json`, plus this report.
`legacy-audit/audit.tsv`: 22 rows, THEB-3..THEB-24 in numeric order, THEB-11 real row (garbage `(wakeup_list_retry)` row removed). `SHA256SUMS` regenerated over the full tree after the last edit.

## F3 — reconcile / verdict-guard (v3, all reproduced exit codes in `CLI-TRANSCRIPT-e3.md`)

- `PASS` now **requires** a valid 64-hex `target_frozen_digest` **equal** to `tarball_sha256`: omitted → `pass_missing_or_invalid_target_frozen_digest` exit 2 (was exit 0 in Epoch 2); mismatched → `candidate_digest_mismatch` exit 2.
- `recovery_state` domain {NONE, CHECKPOINTED, RECOVERING, EXHAUSTED} enforced (`recovery_state_out_of_domain` exit 2).
- Empty input rejected: `empty_state_rejected` exit 2.
- `LIVE_ISSUES` now folds live `multica issue get` statuses into readiness **before** it is computed: THEB-36 `todo` → `open_non_terminal_count_total=1, ready=false`; after sandbox-scoped `THEB-36 → done` → `ready=true` (`n2-live-folding-before.json`, `n2-converged-result.json`).
- `verdict-guard` validates disposition/evidence domains for **all** verdicts: `NOT_VERIFIED` + `disposition=BOGUS` → exit 2; `NOT_VERIFIED` + `evidence=BOGUS` → exit 2; valid non-PASS → ALLOWED; PASS positive control → ALLOWED (not applied to any sandbox state).

## F4 — authority & sync (v3)

- `--expected-digest` is **mandatory and unconditional** for registered authority refs: invocation without it → `missing_expected_digest` exit 2 (BLK-10: shared identity makes `digest_verified:false` an unacceptable pass). Pinned L1 body digest: `61b481d9…1efe1` (`l1-authority-digest.txt`).
- Real gh failure still fails closed with durable queue: forced DNS failure on the registered ref → `gh_api_unavailable`, queue `n3-queue-e3.json` `pending_count=1`, `state_mutations=0`, exit 2.
- `cmdSync` `child_count` reads `.total` from the `issue children` JSON object (was `.length` on an object → undefined); observed `child_count:0, children_shape:"object"`.
- Real duplicate check: workspace `issue list` count before/after (35→35) and target-issue comment-root count before/after (0→0) — `no_duplicate_issues_created:true`, `no_duplicate_comments_created:true`, recomputed from live reads (never hardcoded). Replay: run 1 `created:1`, run 2 `created:0`.
- Transient `Could not reach the Multica server` CLI failures are retried once before fail-closed enqueue (observed intermittent in this environment).

## F5 — checkpoint writer (v3) + honest metadata

- 9 fail-closed probes, **all REJECTED with true `exit=2`** (`checkpoint-failclosed-probes-e3.txt`): stale lease, stale epoch, future epoch, NaN epoch, secret VALUE, secret **KEY** (new — hygiene gate scans object keys), absolute path, missing lease, missing `CKPT_STATE`.
- Coordinator `mint` now rotates epochs on an existing state (`mint_rotation`, `superseded_epochs:[1,2]` demonstrated on a scratch state; the committed e3 state itself was rotated 2→3 by the run) — was `future_epoch_not_minted` in Epoch 2.
- `CKPT_STATE` is now **required** — the writer has no default path and cannot overwrite a committed state file during replay (Devin PR #37 BUG #4).
- Lock released on SIGTERM/SIGINT; stale lock with a dead owner pid is stolen (BUG #3).
- `checkpoint-e3.suntory.checkpoint.v2.json`: `recovery_attempt_count: 2` with explicit semantics note; no nonexistent file references; `biome_clean: true` backed by `biome-check-e3.txt` (npx `@biomejs/biome@2.6.3 check` → `biome_exit=0`); event payloads carry sandbox-issue IDs before/after each control.

## F6 — UNVERIFIED (unchanged, Owner/admin blocker)

`multica property list` still `[]`; the 5 `multica property create` commands remain workspace owner/admin-only. Owner rulings also pending: `Gate Verdict` `NOT_APPLICABLE` option (DAG vs contract §2.2) and L1 `required_approving_review_count` (Sourcery S21). L2 gate not weakened.

## Verification summary (Epoch 3)

- `sha256sum -c SHA256SUMS` — regenerate-then-verify against the final tree (all files).
- `biome check` on `governance/` → exit 0.
- `node --check` on both scripts → OK.
- All negative-control exit codes captured via direct `echo exit=$?` (no piped masking); every probe REJECTED.

## Honest limits

1. This environment exhibited intermittent file-view staleness (a freshly written file read back differently through different access paths); all committed evidence was re-verified with Python JSON parsing on the final on-disk content (`child_count:0, children_shape:"object"` present in both replay logs).
2. N5 independence: awaiting the Tier 2 clean-scratch reviewer (distinct model family/provider). If this attempt FAILs, per N7 the WP records `Recovery State=EXHAUSTED`, `execution_disposition=TERMINAL_BLOCKED`, `Gate Verdict=NOT_VERIFIED` and stops — Owner adjudication.
3. F6 remains an external blocker; sandbox property set/readback deferred until the Owner creates the definitions.
