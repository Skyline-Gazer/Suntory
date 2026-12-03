# B2-W0-GM-POC — Q-GM GitHub×Multica Governance PoC Evidence Report

- WP: `B2-W0-GM-POC` (Wave W0, track platform-qualification, authorization L1)
- Multica issue: THEB-30 (`01a2398a-2704-748c-8499-43eb0c41983c`)
- Executor: Suntory Integrator (`f6f1ad3b-1837-468f-a1b7-a2e7e6a8dd47`, free-glm)
- Input baseline: `f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2`; planning baseline `84e06ad5cce7da3546ef87e1f64fccbf1e654ebe`
- L1 authority: GH #15 comment `7350373665` (`GATE-AUTH-L1-W0-SANDBOX` AUTHORIZED)
- Attempt branch: `attempt/b2-w0-gm-poc/e1796263426-6a979c22`; canonical target: `evidence/r2-q-gm-poc` (promotion via PR by Single Authorized Promoter)

## 1. Sandbox designation (Integrator decision, recorded per WP boundary)

Owner did not pre-designate sandbox issues. Designated by Integrator, in line with the WP issue boundary:

- GitHub sandbox issue: [Suntory#33](https://github.com/Skyline-Gazer/Suntory/issues/33)
- Project #19 item: `PVTI_lADOEwGMMc4BtsUAzhN9f4Y` (new item; no production item mutated)
- Multica BLK-08 property sandbox: THEB-35 `01a239a7-bb63-74fe-a139-132cc6d6649c` (sub-issue of THEB-30)
- Multica recovery sandbox: THEB-36 `01a239a7-f626-7433-af2f-413b05b03de6` (separate, per L1)

## 2. BLK-07=A — layered repository protection (deploy + gh api read-back)

Before state (captured): `rulesets: []`; classic branch protection on `main`/`dev` → HTTP 404; full `git ls-remote` snapshot in `evidence/ref-snapshot-before.txt`.

Deployed 4 rulesets, all `enforcement: active`, **`bypass_actors: []`** (BLK-10 key requirement), read back via `gh api repos/Skyline-Gazer/Suntory/rulesets/{id}` (raw JSON in `evidence/rulesets/readback-*.json`, summary in `readback-summary.json`):

| ID | Name | Refs | Rules |
|---|---|---|---|
| 28622917 | L1 product-protected | `~DEFAULT_BRANCH`, `dev` | deletion, non_fast_forward, pull_request, required_status_checks = exactly `quality`, `Astro Check for Node.js 22`, `Astro Check for Node.js 24`, `Astro Build for Node.js 22`, `Astro Build for Node.js 24` (strict up-to-date policy) |
| 28622822 | L2 frozen-refs | 43 exact frozen refs (`audit-and-analysis`, `c3-router-compare`, `agent/…/ee03c2d3c327`, `research/integrated-cross-review`, `research/product-trim-decision`, `research/r01..r11`, `research/scope-closeout-p1..p4-e`, `research/shared-poc-*`, `research/round2-neon-planning`, `research/round2-neon-planning-closeout`, `review/round2-p1-final`, `sp-01-poc..sp-12-evid`) | update (restriction), non_fast_forward, deletion |
| 28622826 | L3a r2-canonical | `task-dispatch`, `chore/r2-*`, `research/r2-*`, `fix/r2-*`, `poc/r2-*`, `qualification/r2-*`, `r2/*`, `evidence/r2-*`, `sandbox/r2-*` | non_fast_forward, deletion |
| 28622828 | L3b attempt writable | `attempt/**` | deletion only (zero deletion of unrecovered attempt refs; branch otherwise writable) |

CI contexts verified empirically from `.github/workflows/` (`biome.yml` job `quality`; `build.yml` matrix `node: [22, 24]` producing `Astro Check for Node.js 22/24`, `Astro Build for Node.js 22/24`) — matches the contract's 5 required contexts exactly.

Integrator additions beyond the contract's literal Layer-2 list (recorded honestly): `review/round2-p1-final` (L1-frozen review baseline per GH #15 comment 7350373665) and `research/round2-p1-final` (pattern symmetry; branch does not currently exist).

## 3. BLK-10 — bypass / credential separation (empirical)

- DevBox `gh` credential login == the shared DevBox credential identity == the login that authored the L1 authority comment `7350373665` (all resolve to the same GitHub identity; confirmed via `gh api user` and comment author read-back). Owner authority and DevBox agent traffic are **not distinguishable by author login** on this repo.
- Consequence (matches contract §1.2): authority must be **explicit comment-ref validation**, and bypass protection must rely on `bypass_actors: []`, not identity. All 4 rulesets deployed with zero bypass actors; `gh api` read-back confirms `bypass_actors: []`.
- The admin DevBox credential pushed against protected/frozen refs and was rejected (see §5 N4) — admin privilege does not grant bypass; Owner emergency bypass remains GitHub-UI-only.

## 4. BLK-08=A — native governance (partial: one permission gap)

- 5-field governance model implemented and demonstrated natively via `multica issue metadata` on THEB-30/35/36: `wp_id`, `acceptance_type`, `gate_verdict`, `target_candidate`, `recovery_state` (values per contract §2.2; `Gate Verdict=NOT_VERIFIED` and `Recovery State` strictly decoupled).
- **BLOCKED (exact Owner action required)**: creating workspace-level property definitions (`multica property create`) is **workspace owner/admin only**; the Integrator agent received "You do not have permission to access this resource" for all 5 creation attempts. `multica property list` → `[]` (no definitions exist). Required Owner/admin action (then BLK-08=A is fully native):

```
multica property create --name "WP ID" --type text
multica property create --name "Acceptance Type" --type select --option EVIDENCE --option GATE --option COORD
multica property create --name "Gate Verdict" --type select --option PENDING --option PASS --option FAIL --option NOT_VERIFIED
multica property create --name "Target Candidate" --type select --option poc.5 --option poc.6 --option poc.7 --option poc.8 --option poc.9 --option poc.10 --option none
multica property create --name "Recovery State" --type select --option NONE --option CHECKPOINTED --option RECOVERING --option EXHAUSTED
```

  Per L1: "If admin permissions … are unavailable, stop the affected operation and report the exact Owner action required. No broad privileges or bypass grants." — the operation was stopped; no privilege escalation attempted.

## 5. Negative controls (all executed; logs in `evidence/`)

- **N1 non-Owner comment rejected, no transition** (`n1-authority-nonowner.json`, `n1-log.txt`): comment `7365236334` posted on sandbox GH #33 as the shared DevBox credential; governance `authority` validator → `REJECTED authority_ref_not_registered` (exit 2); THEB-35 status verified `todo` after the attempt. Positive control: L1 ref `7350373665` → `ALLOWED` with author identity explicitly NOT used as authority proof.
- **N2 duplicate webhook/sync replay, zero duplicates** (`n2-replay-run1.json`, `n2-replay-run2.json`): GH #33 → THEB-35 upsert keyed on `gh_issue_id=6758899002`; replay 1 `created:1`, replay 2 `created:0`; `duplicates_created:0` in both.
- **N3 simulated gh API failure preserves local queue** (`n3-gh-failure.json`, `n3-reconciliation-queue.json`): forced failure → `REJECTED gh_api_unavailable_simulated`, `state_mutations:0`, local queue retained the pending entry; `multica issue metadata list` diff before/after → unchanged.
- **N4 shared DevBox credential direct push/bypass rejected** (`negcontrols-n4-*`): as admin credential with `bypass_actors:[]`:
  - push to `main` (fast-forward descendant) → `GH013 Repository rule violations` (pull-request required + 5 of 5 checks expected);
  - true fast-forward push to frozen `sp-01-poc` → `Cannot update this protected ref`;
  - deletion of `sp-01-poc` → `Cannot delete this branch`;
  - `main`/`dev`/`sp-01-poc` SHAs verified unchanged before/after (`ref-snapshot-after-n4.txt`, diff = empty). No probe was mistaken for an Owner emergency bypass (no bypass actor exists).
- **N5 Gate Verdict=PASS without evidence rejected** (`n5-pass-noevidence.json`, `n5-pass-positive-control.json`): `verdict-guard PASS` with `TERMINAL_FAIL/NOT_SUBMITTED` → `REJECTED pass_requires_terminal_complete … forced NOT_VERIFIED`; actual sandbox `gate_verdict` set to `NOT_VERIFIED` (read back). Positive control (TERMINAL_COMPLETE + ACCEPTED + digest match) → `ALLOWED` — logic demonstrated, not applied to sandbox state.
- **N2 terminal reconciliation, non-deadlocking** (`n2-reconcile-result.json`, `n2-reconcile-pass-violation.json`): `TERMINAL_FAIL`/`TERMINAL_BLOCKED(RECOVERY=EXHAUSTED)`/`TERMINAL_INCOMPLETE`/`TERMINAL_CANCELLED`/`NOT_RUN_CONDITIONAL(reason=CANDIDATE_DIGEST_UNCHANGED_FROM_POC7)` all detected; `open_non_terminal_count=1` (RUNNING) blocks consolidation without deadlock; PASS violation (`PASS` + `NOT_SUBMITTED`) flagged `pass_without_accepted_evidence → correction NOT_VERIFIED`.
- **N7 fenced checkpoint / stale writers** (`checkpoint-state.json`, `stale-writer-rejection.json`, `checkpoint-e1.suntory.checkpoint.v2.json`): 22 fenced events at epoch 1 / lease `lease-b2-w0-gm-poc-e1-6a979c22`; stale epoch writer (`FENCE_EPOCH=0`) → `REJECTED stale_writer_epoch`; wrong-lease writer → `REJECTED stale_writer_lease`.

## 6. Traceability round-trip (sandbox only)

GH #33 ↔ Project #19 item `PVTI_lADOEwGMMc4BtsUAzhN9f4Y` ↔ Multica THEB-35 (`01a239a7-bb63-74fe-a139-132cc6d6649c`, metadata `gh_issue_id=Skyline-Gazer/Suntory#33`) ↔ PR attempt/b2-w0-gm-poc/e1796263426-6a979c22 → `evidence/r2-q-gm-poc` ↔ evidence commit SHA (see PR head). `allow_auto_merge=false` confirmed on repo (`gh api repos/…`).

## 7. Legacy THEB-3..24 audit (read-only; zero mutations, zero wakeups fired)

`evidence/legacy-audit/audit.tsv`: THEB-4/5/14/16/19/20 done; THEB-7/8/9/10/11/13/18 blocked; THEB-6/15/17 backlog; THEB-12 `todo` assigned to fixed handler `36e9ad7e` (matches contract §2.3); THEB-24 `todo`; THEB-3 backlog with 1 event wakeup; **THEB-21/22/23 carry enabled `mode=once` event wakeups** (audited, NOT disabled — disabling is a bounded-cleanup decision outside this WP's read-only boundary). Duplicate unpinned repo resource confirmed in `.multica/project/resources.json` (`evidence/legacy-audit/project-resources.json`): `6e185975…` unpinned `…Suntory.git` alongside pinned `5d58dd47…` @`f3f1c085…` (audited, not removed).

## 8. Remaining gaps / honest limits

1. BLK-08 native **property definitions** require workspace-admin action (exact commands in §4). Until then the 5 fields live in `multica issue metadata`, not structured select properties.
2. Enforcement point for N1/N5/N2 governance rules is the thin deterministic validator (`governance/gm-governance.mjs`) invoked by the Integrator — Multica has no native property-value guard; consistent with contract §2.1 (thin reconciliation allowed only for natively unsupported capabilities).
3. `multica issue metadata` values are not enum-validated by the platform; the validator enforces the value domains (see `verdict-guard`/`reconcile`).
4. L1/L2/L3 rulesets now govern `main`/`dev`/frozen refs repo-wide: product merges require the 5 CI checks. This is the contract-specified end state; any breakage of concurrent flows should be reported to the Owner for ruleset adjustment.
5. Review independence (N5 4-tuple) is NOT satisfied here: reviewer must be a distinct model family/provider (e.g., Suntory Independent Planner, gemini-4-neon-xhigh) per TIER_2_CRITICAL fail-closed rule.

Sanitization: all committed logs are secret-redacted (shared credential identity replaced with `<redacted-shared-identity>`; no tokens in logs).
