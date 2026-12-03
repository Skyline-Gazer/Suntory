# PR #34 Review-Bot Findings Triage (Devin ×3, Sourcery ×24) — B2-W0-GM-POC Epoch 2

Triage date: 2026-12-03. Sources: `devin-ai-integration[bot]` review + 3 inline comments, `sourcery-ai[bot]` review (24 comments). Dispositions apply to the Epoch 2 rework under `evidence/r2-q-gm-poc/**`.

## Devin (3 findings) — all VALID, all fixed

| # | Finding | Disposition |
|---|---|---|
| D1 | Gate passes without accepted evidence (denylist fail-open) | **FIXED** — `cmdVerdictGuard` allowlists `evidence === 'ACCEPTED'`; verified by negative controls v1–v4 (exit 2) |
| D2 | Checkpoint writes under the wrong lease; init without lease | **FIXED** — exact `(epoch, lease)` match; init without `LEASE_ID` rejected `missing_lease_id` |
| D3 | Nested attempt branches lack deletion protection (`attempt/**` glob) | **FIXED** — L3b patterns now `refs/heads/attempt/*` + `refs/heads/attempt/*/*`; live effective-rules readback shows `deletion` (ruleset 28622828) on the real nested branch; probe-ref delete test rejected `true_exit=1` |

## Sourcery (24 findings)

| # | Title | Disposition |
|---|---|---|
| S1 | Shell input executes commands (`bash -c` injection) | **FIXED** — `execFileSync` arg arrays + input validation (`^\d+$`, `^[\w-]+$`) |
| S2 | Unaccepted evidence passes | **FIXED** — allowlist (see D1) |
| S3 | Higher epochs bypass fencing | **FIXED** — `future_epoch_not_minted` rejection; epoch bumps only via coordinator `mint` |
| S4 | Sandbox authority escapes scope (`--issue` unused) | **FIXED** — comment `issue_url` must end `/issues/<declared issue>`; negative control `authority_ref_wrong_issue` |
| S5 | Concurrent events disappear (checkpoint RMW race) | **FIXED** — exclusive `mkdir` lock + atomic `rename` write |
| S6 | Blocked reconciliation exits successfully | **FIXED** — `reconcile` exits 2 on any violation |
| S7 | Canonical refs bypass promotion (fast-forward push to `evidence/r2-*` possible) | **ACCEPTED RESIDUAL (contract-intentional)** — contract §6 explicitly permits Single Authorized Promoter CAS push to canonical refs; L3a blocks deletion + non-FF; product refs fully protected by L1; promotion discipline is process-enforced (PR + independent review; Epoch 2 PR is NOT self-merged) |
| S8 | Interrupted writes corrupt state | **FIXED** — temp-file + atomic rename |
| S9 | Issue links match prefixes (`#33` vs `#330`) | **FIXED** — idempotency key is numeric `gh_issue_id=<id>` exact match |
| S10 | Default state file varies with cwd | **FIXED** — default path is script-relative (`import.meta.url`) |
| S11 | Unknown verdicts allowed | **FIXED** — Gate Verdict domain {PENDING,PASS,FAIL,NOT_VERIFIED}; `BLOCKED_QUOTA` rejected |
| S12 | Reconciliation skips PASS checks (digest) | **FIXED** — `pass_missing_or_invalid_tarball_sha256` + `candidate_digest_mismatch` validations |
| S13 | Metadata read errors look empty | **FIXED** — absent-key vs real failure distinguished; real failures enqueue + exit 2 |
| S14 | Issue links not globally unique | **ACCEPTED RESIDUAL (platform limit)** — Multica has no cross-issue metadata uniqueness; dedup verified live on the target issue (key occurrences == 1, exit 2 otherwise); documented |
| S15 | Sync claims creation without creating | **FIXED/CLARIFIED** — op renamed `link upsert`; report states it upserts the LINK, never creates issues; creation counter refers to link creation |
| S16 | Real API failures lose queued work | **FIXED** — `ghWithQueue`/`mcWithQueue` on every call site; real 404 → queue entry + exit 2 (N3 evidence) |
| S17 | Legacy audit omits THEB-20 | **FIXED** — audit.tsv regenerated from live readback with identifier/title/status/wakeup detail |
| S18 | GitHub issue ID stores a different value | **FIXED** — value now `Skyline-Gazer/Suntory#33 (gh_issue_id=6758899002)` |
| S19 | Stale worktrees accept old leases | **ACCEPTED RESIDUAL** — file-based fencing cannot detect a duplicated same-`(epoch,lease)` writer; N7 Layer-1 git-ref isolation covers cross-epoch; documented as known limit |
| S20 | Missing work packages look complete | **FIXED** — `--expected-wps` check adds `expected_wp_missing_from_state` violations |
| S21 | Product PRs need no approval (0 required approvals on L1) | **FLAGGED FOR OWNER** — contract §1.2 Layer 1 does not specify a review count; Owner review happens at authority-comment gates. Raising to ≥1 approval would block agent-opened product PRs (no human co-approver workflow exists yet). No change made without Owner decision |
| S22 | New scripts fail Biome checks | **FIXED** — `biome check` clean on both scripts (tab indent, double quotes, no unused vars) |
| S23 | Governance evidence misstates enforcement | **FIXED** — evidence regenerated from the v2 implementation (all logs in this PR are v2 outputs) |
| S24 | Edited authority comment remains valid | **MITIGATED** — `--expected-digest` pins the current body digest (`l1_authority_comment_sha256` recorded; edited/retracted comment → `authority_comment_modified` rejection). Residual: digest pinning must be refreshed if the Owner legitimately edits the L1 comment |

Net: 20 fixed, 3 accepted residuals (S7, S14, S19 — each with documented rationale), 1 flagged for Owner (S21).
