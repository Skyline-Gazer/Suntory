# PR #37 Review-Bot Findings Triage (Devin ×5, Sourcery ×19) — B2-W0-GM-POC Epoch 4

Triage date: 2026-12-03. Sources: PR #37 inline comments (`devin-ai-integration[bot]` ×5, `sourcery-ai[bot]` ×19). All "FIXED (e4)" items are resolved in branch `attempt/b2-w0-gm-poc/e4-251278c5` and re-verified with logged exit codes; "RESIDUAL" items are accepted with rationale per contract §2.1 (thin on-demand tooling, no persistent middleware).

## Devin (5)

| # | Finding | Disposition |
|---|---|---|
| D1 | 🔴 PASS without a frozen digest (`validateRecord` skips comparison when `target_frozen_digest` omitted) | **FIXED (e4)** — omission is now `pass_missing_or_invalid_target_frozen_digest` exit 2; equality with `tarball_sha256` enforced; reproduced `n2-violation-result.json` |
| D2 | 🔴 Live reconciliation ignores active work (Multica status fetched after readiness) | **FIXED (e3/e4)** — `LIVE_ISSUES` fetched before readiness and folded into `open_non_terminal_count_total`; `blocked` included as terminal per §3.2 (THEB-18 live demo `n2-live-folding-blocked.json`) |
| D3 | 🔴 Checkpoint lock survives writer termination (SIGTERM) | **FIXED (e3)** — SIGTERM/SIGINT handlers release the lock; stale lock with dead owner pid is stolen |
| D4 | 🟡 Checkpoint replay invalidates evidence checksums (default state path) | **FIXED (e4)** — `CKPT_STATE` env is required; writer has no default path (`missing_ckpt_state_env` probe exit 2) |
| D5 | 🟨 Optional digest weakens authority checks | **FIXED (e4)** — `--expected-digest` mandatory for registered refs (`missing_expected_digest` exit 2); L1 body sha256 pinned in checkpoint + evidence |

## Sourcery (19)

| # | Severity | Title | Disposition |
|---|---|---|---|
| S1 | High | Unverified candidate passes reconciliation (caller-supplied `--digest-match`, omitted frozen digest) | **FIXED (e4)** — reconcile enforces `target_frozen_digest` presence + equality with `tarball_sha256`. Residual noted: `verdict-guard --digest-match` remains caller-supplied by design (verdict-guard is the interactive gate; reconcile is the audited path that verifies digests itself) |
| S2 | High | Edited authority comment still allowed | **FIXED (e4)** — digest mandatory; mismatch → `authority_comment_modified` exit 2 |
| S3 | Medium | Secrets pass hygiene (object keys, `gho_` tokens) | **FIXED (e4)** — keys scanned for secrets AND absolute paths (`payload_key_contains_secret_pattern`, `payload_key_contains_absolute_path` probes exit 2); `gho_` pattern added to `SECRET_PATTERNS` |
| S4 | High | Blocked work looks recovered (TERMINAL_BLOCKED without EXHAUSTED) | **FIXED (e4)** — `terminal_blocked_requires_exhausted_recovery` violation (exit 2 demo in `n2-e4-validations.json`) |
| S5 | High | Missing work packages look complete (expected-wps optional) | **FIXED (e4)** — non-empty `--expected-wps` now mandatory (`expected_wp_list_required` exit 2) |
| S6 | High | Checkpoint recovery cannot advance (mint on existing state) | **FIXED (e3)** — coordinator `mint_rotation` (`superseded_epochs:[1,2]`; live 3→4 rotation this epoch) |
| S7 | High | Writers omit the fenced epoch (default to active) | **FIXED (e4)** — `missing_fence_epoch_env` rejection; explicit `FENCE_EPOCH` required on every write |
| S8 | Medium | Stale locks block checkpoint writes | **FIXED (e3)** — dead-pid lock steal + SIGTERM/SIGINT release |
| S9 | Medium | Wrong issue link treated as exact match (substring `gh_issue_id`) | **FIXED (e4)** — stored `gh_issue_id=(\d+)` parsed and compared numerically to the requested id |
| S10 | Medium | Concurrent failures lose queue entries (unlocked RMW) | **ACCEPTED RESIDUAL** — reconciliation queue is a single-executor on-demand file (contract §2.1 forbids persistent middleware); a cross-process lock would add a second lock domain to the PoC. Documented here for the Owner |
| S11 | Medium | Local paths bypass hygiene (incomplete roots / Windows) | **PARTIALLY FIXED (e4)** — ABS_PATH regex hardened to any `/home|root|Users|tmp|var|etc|opt|proc/` occurrence; Windows drive paths out of scope for this Linux-only runtime — accepted residual |
| S12 | Medium | Duplicate work packages pass reconciliation | **FIXED (e4)** — `duplicate_wp_id` / `record_missing_wp_id` violations (exit 2 demo in `n2-e4-validations.json`) |
| S13 | High | Concurrent syncs overwrite issue links | **ACCEPTED RESIDUAL (verification half fixed)** — exact stored-id comparison (S9) makes a wrong overwrite detectable (`duplicates_created:-1` + exit 2); full cross-process serialization of Multica metadata writes is platform scope, documented |
| S14 | Medium | Missing promised evidence files | **FIXED (e3/e4)** — all claimed artifacts committed and checksummed (`SHA256SUMS` 47→verified full tree) |
| S15 | Medium | Rejected sync already mutated state (`state_mutations:0` lie) | **FIXED (e4)** — post-set verification failure reports `state_mutations:1` with recovery note when the metadata write already applied |
| S16 | Medium | Checkpoint retries duplicate events (no idempotency key) | **ACCEPTED RESIDUAL** — single-writer-per-`(epoch,lease)` fencing is the PoC control; stable event idempotency keys deferred to production hardening (documented) |
| S17 | Low | Sync reports a write that did not happen (`updated:1` always) | **FIXED (e4)** — `updated` reflects whether the metadata write actually ran (run 2 logs `updated:0`) |
| S18 | — | (Sourcery reviewer-guide / meta comments, vercel[bot], coderabbitai summary) | **NOT FINDINGS** — informational |

## PR #34 legacy triage cross-reference

Epoch 2's `BOT-FINDINGS-TRIAGE-PR34.md` (Devin ×3, Sourcery ×24) remains valid: all items marked FIXED there were re-verified in the Epoch 3 clean-scratch review; the three accepted residuals (S7/S14/S19 in that doc) carry forward unchanged and are superseded by the more granular dispositions above where they overlap.

Net Epoch 4: Devin 5/5 resolved; Sourcery 19 → 13 fixed, 3 accepted residuals (S10, S11-Windows, S13, S16 — each with rationale), 1 informational. No new PR merged; promotion still gated on Tier 2 PASS + this triage.
