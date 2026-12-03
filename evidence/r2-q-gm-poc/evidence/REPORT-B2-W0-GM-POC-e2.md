# B2-W0-GM-POC — Epoch 2 Evidence Report (rework of Tier 2 FAIL findings F1–F5/F7)

- WP: `B2-W0-GM-POC` (Wave W0, platform-qualification, L1) — Multica THEB-30
- Epoch 2 attempt branch: `attempt/b2-w0-gm-poc/e2-6b2c7789`, fence_epoch=2, lease `lease-b2-w0-gm-poc-e2-6b2c7789`, run `01a239d0-6b2c-7789-8011-edad83e0f39a`
- Base: `evidence/r2-q-gm-poc` @ `1fd7b3d688cec936ea6bc131313a715bcdc2415c`; Epoch 1 attempt branch `attempt/b2-w0-gm-poc/e1796263426-6a979c22` @ `2a036bc1` preserved READ_ONLY_FORENSIC_AUDIT
- Layout: **all files under owned paths `evidence/r2-q-gm-poc/**`** (Epoch 1 files relocated out of `poc/**` in this PR; `poc/**` deleted here as it was owned by this WP only)
- Promotion discipline (F2): this PR is opened and **NOT merged by the executor**; promotion waits for Tier 2 clean-scratch re-review PASS + review-bot triage. No direct post-merge pushes to `evidence/r2-q-gm-poc`.

## F1 — Ruleset fixes (live-verified via `gh api .../rules/branches/<ref>`)

- **L3b (28622828)**: patterns now `refs/heads/attempt/*` + `refs/heads/attempt/*/*`. Live readback on the real nested branch `attempt/b2-w0-gm-poc/e1796263426-6a979c22`: `[deletion (ruleset 28622828)]` (was `[]` before fix). Disposable probe `attempt/b2-w0-gm-poc/e2-probe-n4` deletion attempt → remote-rejected, `true_exit=1`.
- **L2 (28622822)**: removed non-existent `refs/heads/research/round2-p1-final`; added 3 un-protected historical branches `fix/shared-poc-security`, `research/p1b-planner-harness-poc`, `review/p1b-planner-harness-preparation` (Round-1 historical/security evidence → frozen per "preserve Round 1 evidence"). 45 refs total, readback verified.
- **N4 redo on disposable protected probe refs only** (`sandbox/r2-probe-n4`, `attempt/b2-w0-gm-poc/e2-probe-n4`): deletion ×2 rejected, force-push (non-FF root commit) rejected — all `true_exit=1` (`negcontrols-e2/`). No real `main`/`dev`/frozen ref touched in Epoch 2; L1/L2 enforcement additionally evidenced by effective-rules readbacks. Epoch 1's direct-push tests on real refs are acknowledged as a procedural L1 deviation; the reviewer independently confirmed zero SHA movement resulted.

## F3/F4 — Governance validator v2 (`evidence/r2-q-gm-poc/governance/gm-governance.mjs`)

- `verdict-guard`: **allowlist** `evidence === 'ACCEPTED'`; Gate Verdict domain {PENDING, PASS, FAIL, NOT_VERIFIED} (`BLOCKED_QUOTA` rejected; `NOT_APPLICABLE` pending Owner ruling); `tarball_sha256` must be 64-hex; all rejections exit 2.
- `reconcile`: violations exit **nonzero**; `candidate_identity.tarball_sha256` validated (PASS requires accepted evidence + valid + matching digest); `--expected-wps` missing-WP detection; `LIVE_ISSUES` mode queries real `multica issue get`.
- **Convergence proven**: all-terminal non-PASS set (TERMINAL_FAIL / TERMINAL_BLOCKED+EXHAUSTED / TERMINAL_INCOMPLETE / TERMINAL_CANCELLED / NOT_RUN_CONDITIONAL with valid reason) → `ready_for_consolidation: true`, exit 0, with live Multica issue states embedded (`n2-converged-result.json`).
- **N1**: ref must be registered AND on the declared issue (negative `authority_ref_wrong_issue` demonstrated); current-body digest pinning (`--expected-digest`), digest recorded in checkpoint; **real gh failure** (unresolvable comment id) → durable queue entry + exit 2 (`n3-queue-e2.json`, `pending_count=1`, `state_mutations=0`).
- **N2 replay**: idempotent LINK upsert keyed on numeric `gh_issue_id=6758899002`; no shell interpolation; dedup verified by re-reading Multica (run 1 `created:1`, run 2 `created:0`, both `metadata_key_unique:true`, exit 0).

## F5 — Checkpoint v2 (`evidence/r2-q-gm-poc/governance/checkpoint.mjs`, `checkpoint-e2.suntory.checkpoint.v2.json`)

- Strict exact `(epoch, lease)` match; `future_epoch_not_minted` / `stale_writer_epoch` / `stale_writer_lease` / `invalid_fence_epoch` / `missing_lease_id` all rejected exit 2; epoch bumps only via coordinator `mint`.
- Payload hygiene gate rejects secret patterns and absolute local paths **before any write** (both probes demonstrated).
- Exclusive `mkdir` lock + atomic temp-rename write (concurrency + interrupted-write safety).
- Compliant `suntory.checkpoint/v2`: 5-field `disposition` object, `acceptance_checks`, `runtime_hygiene`, `last_verified_checkpoint`, `fencing` with `superseded_epochs:[1]`, `prior_attempt_refs_preserved`, `recovery_attempt_count: 2`, `max_recovery_attempts: 2`; 12 fenced events each carrying sandbox-issue-ID payloads before/after each negative test.

## F6 — BLK-08 native structured properties: **UNVERIFIED (Owner/admin blocker, unchanged)**

`multica property list` still `[]`; `multica property create` remains workspace owner/admin-only. 5-field model continues via `issue metadata` on THEB-30/35/36. Also flagged for Owner (from bot triage S21): whether `Gate Verdict` gains `NOT_APPLICABLE` (DAG `state_model` includes it; contract §2.2 lists 4 values) and whether L1 product PRs should require ≥1 independent approval (currently 0 as contract §1.2 specifies no approval count).

## F7 — Deliverables completed

- `RUNBOOK-rollback-disable.md` (rulesets, probes, sandbox artifacts, promotion rollback, re-enable)
- `CLI-TRANSCRIPT-e2.md` (sanitized, true exit codes)
- `SHA256SUMS` (all evidence artifacts)
- `legacy-audit/audit.tsv` regenerated from live readback: THEB-20 `done` (fixed), THEB-3 wakeup `01a230aa-050d…` **disabled** (`enabled:false`), THEB-21/22/23 each one **enabled** `mode:once` `comment.created` wakeup (`01a230aa-09a9…`, `01a230aa-0dba…`, `01a230aa-11e7…`) — audited, not disabled (outside read-only boundary)
- `BOT-FINDINGS-TRIAGE-PR34.md`: Devin 3/3 VALID→fixed; Sourcery 24 → 20 fixed, 3 accepted residuals (S7 canonical fast-forward push [contract §6 promoter CAS path], S14 cross-issue link uniqueness [platform limit], S19 duplicated-lease dual-writer [file-fencing limit]), 1 Owner flag (S21 approval count)
- `n1-n5-decision-log-e2.txt` (verbatim decisions incl. the incidental fail-closed digest-mismatch rejection)

## Unchanged verified facts (Epoch 2 spot-checks)

- All 4 rulesets `enforcement: active`, `bypass_actors: []` (fresh `gh api` readback `rulesets/readback-summary.json`); `allow_auto_merge: false` unchanged; `main`/`dev`/frozen refs untouched this epoch.
- BLK-10 shared-identity finding stands: Owner authority comments and DevBox agent credentials resolve to the same GitHub login; `bypass_actors: []` + authority-ref/digest validation is the enforced separation.
- Sandbox chain: GH #33 ↔ Project #19 item `PVTI_lADOEwGMMc4BtsUAzhN9f4Y` ↔ THEB-35 ↔ THEB-36 ↔ this PR ↔ commit SHA (see PR head).

## Honest limits

1. BLK-08 native properties remain UNVERIFIED until the Owner/admin runs the 5 `multica property create` commands (F6).
2. Residuals S7/S14/S19 accepted with rationale in the triage doc; S21 flagged for Owner.
3. N5 review independence cannot be self-satisfied: this PR awaits a Tier 2 clean-scratch re-review by a distinct model family/provider (fail-closed).
