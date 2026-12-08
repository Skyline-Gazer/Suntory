# REA-WP-01 / WP01-ISSUE shard report

Audit WP: `REA-WP-01`; gate `REA-G01`; shard `WP01-ISSUE`.
Baseline: `5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd`; cutoff: `2026-12-08T14:56:40Z`; repository: `Skyline-Gazer/Suntory`.

## 1. Method

Deterministic stdlib-only builder: `python3 shards/ISSUE/build_shard.py`
(from the WP root, or `--wp <WP root>`). The script reads the frozen
snapshots only:

- `dispatch/expected-ids/issues-all.raw.json.gz` — 271120 bytes, sha256 `2dd3fe139b2bf1e9b6103eead3e2f3016c9a4309134df6b771088e8b2bc03129`
- `dispatch/expected-ids/issue-comments.raw.json.gz` — 1208433 bytes, sha256 `2603bda4819bb2b5d2b534462fd9915d48d4a86a5ef85cc7a42a82dd27a5d487`
- `evidence/normalized/issues.tsv` — 5563 bytes, sha256 `1bb3dea15f751f9994b7859de60f4ba2756756e864664056081614ff2cf262f5`
- `evidence/normalized/issue-comments.tsv` — 131935 bytes, sha256 `5ef81014cbeb331c750cf52f88419197184afcfb1f75f7202ff59f5ac32920f0`

Steps:

1. Load `issues-all.raw.json`; select records without `pull_request` (29 non-PR issues).
2. Load `issue-comments.raw.json`; keep comments whose `issue_url` number is one of those 29 (571 of 965).
3. Cross-check every selected record against `issues.tsv` / `issue-comments.tsv`, including body length and sha256 for every comment (0 mismatches).
4. Extract explicit requirement/decision IDs from each issue body plus its full comment thread with the family regexes listed in §5.
5. Rank comments for `key_comment_refs` by: `len(body) + 100*|IDs| + 5000*(decision language) + 500*(PASS/FREEZE/ACCEPT tokens)`; ties break on earlier `created_at`, then smaller `comment_id`; top 5 retained.
6. Assign `theme_class` from the explicit per-issue map in `build_shard.py` (all 29 issues enumerated; no fuzzy inference).
7. Emit `shard-matrix.tsv` sorted by stable ID (family, then numeric), `shard-evidence.jsonl` one item per issue and per comment, `analysis-summary.json`, this report, and `shard-manifest.json`.

No network access, no git mutation, no writes outside `shards/ISSUE/`.

## 2. Coverage

| Set | Assigned | Completed | Missing |
| --- | ---: | ---: | ---: |
| ISS-<number> (non-PR issues) | 29 | 29 | 0 |
| ISC-<comment_id> (issue-thread comments) | 571 | 571 | 0 |
| Evidence items | 600 | 600 | 0 |

PR conversation comments (394) are deliberately excluded: the assigned ISC set is
the 571 comments on the 29 non-PR issues. They belong to the WP01-PR shard.

## 3. Issue #3 — 82 feature IDs and 7 TODOs

Status: **VERIFIED_STATIC**.

Source: issue #3 comment `7273847004` at `2026-11-30T09:10:49Z` ("Product Trim — Owner Decision register (2026-11-30, Parts 1–5)", Full ID register).

| Disposition | Count | IDs |
| --- | ---: | --- |
| KEEP (product) | 58 | F-01, F-02, F-03, F-04, F-07, F-08, F-09, F-10, F-11, F-12, F-13, F-14, F-15, F-16, F-18, F-21, F-22, F-23, F-27, F-28, F-29, F-30, F-31, F-32, F-33, F-35, F-36, F-38, F-39, F-41, F-42, F-43, F-44, F-45, F-46, F-47, F-49, F-51, F-53, F-54, F-56, F-57, F-58, F-64, F-65, F-67, F-68, F-69, F-72, F-74, F-75, F-76, F-77, F-78, F-79, F-80, F-81, F-82 |
| KEEP (DOC_ONLY) | 1 | F-73 |
| OPTIONAL | 15 | F-05, F-06, F-17, F-19, F-20, F-24, F-25, F-26, F-37, F-40, F-52, F-55, F-59, F-66, F-71 |
| REMOVE | 8 | F-34, F-48, F-50, F-60, F-61, F-62, F-63, F-70 |
| **Product total** | **81** | 58 + 15 + 8 |
| **All incl. DOC_ONLY** | **82** | 82 |

Research TODOs (7, all OPEN): TRIM-TODO-01, TRIM-TODO-02, TRIM-TODO-03, TRIM-TODO-04, TRIM-TODO-05, TRIM-TODO-06, TRIM-TODO-07.

Counts match the assignment exactly: 58 KEEP / 15 OPTIONAL / 8 REMOVE /
1 DOC_ONLY = 82 feature IDs, plus 7 TODOs. The earlier 2026-11-30
proposal (comment `7273199242`) used a different 46/24/10 split; the
Owner decision register `7273847004` supersedes it and is the source used here.

## 4. Issue #15 — decision and errata timeline

Issue #15 has 208 comments. 78 carry
decision/authorization language in their heading; 22 mention errata. Full data (IDs,
headings, first-seen map) is in `analysis-summary.json` under `issue15`.

### 4.1 Owner decision batches (comment id + timestamp)

| Comment | Timestamp | Heading |
| --- | --- | --- |
| 7267236690 | 2026-11-30T02:42:02Z | ## Gate A 解除 — Matrix v2 已获 Owner 验收（2026-11-30） |
| 7269104811 | 2026-11-30T04:48:52Z | ## P0–P11 Double-check & Research Freeze — ledger v2 (2026-11-30) |
| 7269240885 | 2026-11-30T04:58:14Z | ## P7 / R7 — PASS / FREEZE (2026-11-30) |
| 7269275416 | 2026-11-30T05:00:40Z | ## P3 / R3 — Owner-directed research freeze (2026-11-30) |
| 7269427020 | 2026-11-30T05:10:57Z | ## P9 / R9 — PASS / FREEZE (2026-11-30) |
| 7269547698 | 2026-11-30T05:18:42Z | ## R9 residual handoff — direct issue readback / Owner freeze confirmation (2026-11-30) |
| 7269584258 | 2026-11-30T05:21:01Z | ## P3 / R3 — PASS / FREEZE; RH-33 research closeout accepted (2026-11-30) |
| 7269675970 | 2026-11-30T05:26:48Z | ## P10 / R10 — PASS / FREEZE (2026-11-30) |
| 7269751811 | 2026-11-30T05:31:38Z | ## P1 / R1 — PASS / FREEZE; P11 final review READY (2026-11-30) |
| 7271282569 | 2026-11-30T07:02:26Z | ## P11 / R11 — PASS / FREEZE (research delivery only; 2026-11-30) |
| 7272847730 | 2026-11-30T08:23:22Z | ## Integrated Cross-Review — PASS / FREEZE (research delivery only) |
| 7273858313 | 2026-11-30T09:11:18Z | ## Owner Product Scope decision delta — downstream research reconciliation (2026-11-30) |
| 7279776008 | 2026-11-30T13:23:27Z | ## Scope Closeout P2 — PASS / FREEZE (research delivery only; 2026-11-30) |
| 7281840741 | 2026-11-30T14:43:54Z | ## P4-B — PASS / FREEZE (research reconciliation only) |
| 7282945414 | 2026-11-30T15:24:30Z | ## P4-D — FREEZE WITH INTEGRATION ERRATA (research handoff only) |
| 7283476925 | 2026-11-30T15:43:38Z | ## P4-E — architecture/decision handoff |
| 7297069608 | 2026-12-01T01:05:11Z | ## P4-E — PASS / FREEZE (Scope Closeout research accepted; archive merge pending Owner) |
| 7297642050 | 2026-12-01T01:33:37Z | ## OD-A — Owner Accepted (2026-12-01) |
| 7297679354 | 2026-12-01T01:35:43Z | ## OD-A supplementary constraints — Owner Accepted (2026-12-01) |
| 7297747807 | 2026-12-01T01:39:31Z | ## OD-B — Owner Accepted (2026-12-01) |
| 7298057393 | 2026-12-01T01:56:13Z | ## OD-C — Owner Accepted (2026-12-01) |
| 7298373514 | 2026-12-01T02:13:15Z | ## OD-D — Owner Accepted (2026-12-01) |
| 7298788701 | 2026-12-01T02:35:54Z | ## OD-E — Owner Accepted (2026-12-01) |
| 7300429958 | 2026-12-01T04:09:01Z | ## Q-FIXTURE micro-correction review — fixture dataset FREEZE / qualification CONDITIONAL (2026-12-01) |
| 7302412337 | 2026-12-01T06:02:33Z | ## Q-PKG final review — artifact FREEZE accepted; D6 harness-only correction (2026-12-01) |
| 7302956846 | 2026-12-01T06:30:40Z | ## Shared PoC — PREFLIGHT CLOSED / DEV INTEGRATED (Owner approved 2026-12-01) |
| 7309543261 | 2026-12-01T11:22:08Z | **[ICR-OD-10-BRIEF] Owner Decision Brief ready — Integrator checkpoint** |
| 7310258563 | 2026-12-01T11:51:45Z | **[ICR-OD-05-BRIEF] Owner Decision Brief ready — Integrator checkpoint** |
| 7331400326 | 2026-12-02T01:10:35Z | ## 2026-12-02 — Round 1 Owner Decision Consolidation / Conditional Round 2 Authorization |
| 7332868258 | 2026-12-02T02:28:27Z | ## 2026-12-02 — B2-P1 Owner Decision Consolidation & Independent Review Corrections (N1–N7) |
| 7350373665 | 2026-12-02T15:28:03Z | ## 2026-12-02 — Owner Acceptance: P1 FINAL PASS / Planning Freeze / L1 W0 Bootstrap Authorization |
| 7367330448 | 2026-12-03T04:09:39Z | ## 2026-12-03 — W0 GM-POC post-exhaustion disposition: Option A (Owner decision relayed) |
| 7367463777 | 2026-12-03T04:16:52Z | ## 2026-12-03 — W0 Owner supplemental decisions and admin readback |
| 7370783688 | 2026-12-03T07:15:41Z | ## 2026-12-03 — Owner Decision: W0 Acceptance + Conditional L2 (W1–W3) Engineering Authorization |
| 7382574835 | 2026-12-03T15:06:30Z | ## 2026-12-03 — Owner Decision: THEB-38 N5 Tier-2 substitute reviewer authorization (R3) |
| 7397381738 | 2026-12-04T01:00:26Z | ## 2026-12-04 — Owner Decision: R5 / N7 / N5 LOCKFIX closeout |
| 7403354825 | 2026-12-04T06:21:21Z | ## 2026-12-04 — Owner Decision OD-06: bounded successor authorization / HOLD |
| 7408663827 | 2026-12-04T10:24:21Z | ## 2026-12-04 — Owner 阶段 0 准备授权记录（非开工令） |
| 7410347319 | 2026-12-04T11:37:47Z | ## Owner-approved Stage 1 simplification / E-R2-N7-MIN-v1 activation amendment |
| 7410554001 | 2026-12-04T11:47:06Z | Mainline continuation: MCP targeted-readback capability gap and verification policy recorded as deferred https://github.com/Skyline-Gazer/Multica-MCP/issues/5,  |
| 7410572530 | 2026-12-04T11:47:56Z | ## Owner authorization — Stage 2 and conditional first-batch W1 release |
| 7435194786 | 2026-12-05T08:51:01Z | ## Stage 2 gate-closure evidence — combined receipts (A/B/C) + coordinator decision (2026-12-05) |
| 7435245975 | 2026-12-05T08:54:23Z | ## Owner decision — OD-B APPROVED only (2026-12-05) |
| 7436290335 | 2026-12-05T10:13:33Z | ## OWNER APPROVED — W1-REPAIR-R1 / EXECUTION DISPATCH (2026-12-05) |
| 7437314987 | 2026-12-05T11:37:06Z | ## Owner partial decision — W1 R1 terminal continuation, THEB-42 ONLY (2026-12-05) |
| 7438199805 | 2026-12-05T12:45:58Z | ## OWNER APPROVED — THEB-42 R2 targeted correction + one independent review (2026-12-05) |
| 7439621989 | 2026-12-05T14:30:10Z | ## OWNER APPROVED — THEB-42 R3 atomic manifest publication and review closure (2026-12-05) |
| 7440286504 | 2026-12-05T15:17:26Z | ## OWNER APPROVED — PR #56 exact-head merge and post-merge governance convergence |
| 7441119362 | 2026-12-05T16:13:06Z | ## OWNER APPROVED — bounded W1 continuation (2026-12-06 SGT) |
| 7441138835 | 2026-12-05T16:14:26Z | ## OWNER APPROVED — concurrent branch convergence + W1 coding (2026-12-06 SGT) |
| 7441464902 | 2026-12-05T16:37:51Z | ## OWNER APPROVED — OD-01..05 consolidated W1 admission, archive retirement and reconciliation (2026-12-06 SGT) |
| 7449493779 | 2026-12-06T01:51:06Z | ## OWNER APPROVED — CI_ADMISSION_REPAIR_REQUIRED; accelerate critical path (2026-12-06 SGT) |
| 7450908611 | 2026-12-06T03:42:02Z | ## Owner Decision — Standalone AGY consolidated repair / W1 closure (2026-12-06) |
| 7451117960 | 2026-12-06T03:57:29Z | ## OD-01..OD-07 Execution Delivery — `SCOPE_AMENDMENT_READY_FOR_OWNER_MERGE` / `REVIEW_CLOSURE_READY_FOR_OWNER_DECISION` (`2026-12-06T03:57:26Z`) |
| 7451707179 | 2026-12-06T04:42:14Z | ## Owner Decision — OD-08 through OD-14 (2026-12-06) |
| 7452503948 | 2026-12-06T05:45:07Z | ## Owner Decision OD-15..OD-22 — conditional batch release |
| 7452810245 | 2026-12-06T06:11:52Z | ## Owner-approved governance simplification — personal-project QA model (2026-12-06) |
| 7454786293 | 2026-12-06T09:00:03Z | ## Owner Decision OD-23..OD-29 — W1 delivery conditional batch authorization |
| 7455452521 | 2026-12-06T09:53:59Z | ## Owner Decision OD-30..34 — authorized parallel delivery and repository consolidation |
| 7455606046 | 2026-12-06T10:06:17Z | ## Owner Decisions OD-35..40 APPROVED — accelerated TDD delivery through W3 |
| 7456489450 | 2026-12-06T11:17:38Z | ## Owner Decisions OD-41..47 APPROVED — continuous delivery through Shared PoC closure and L5 implementation readiness |
| 7458891698 | 2026-12-06T14:19:17Z | ## Coordinator-Delegated L3 Candidate Exact-Digest Freeze (`GATE-AUTH-L3-POC7-DIGEST-FREEZE`, Authority: OD-41) |
| 7459586225 | 2026-12-06T15:07:57Z | ## Unified L4 Owner Decision Request & Shared PoC Consolidation Dossier (`OD-41..OD-47`) |
| 7468573713 | 2026-12-07T01:07:37Z | ## Owner L4 ruling — D / B / C approved; conditional W6B–W7 execution release |
| 7468943277 | 2026-12-07T01:31:04Z | ## Coordinator-Delegated W6B Exact-Digest Freeze (`poc.9` & `poc.10`, Authority: OD-44 / `#7468573713`) |
| 7469491946 | 2026-12-07T02:06:00Z | ## Owner acceptance and L5 forward dispatch — 2026-12-07 |
| 7469840188 | 2026-12-07T02:27:27Z | # L5 Finalization Complete — Consolidated Owner Decision & Coding Release Packet |
| 7474209721 | 2026-12-07T06:46:36Z | # L5 Freeze & Wave 1A Coding Release — Execution Record |
| 7478006953 | 2026-12-07T09:42:46Z | # Owner-approved Supplement — L5 Continuous Delivery (2026-12-07 SGT) |
| 7479703697 | 2026-12-07T10:52:15Z | ## Scope decisions surfaced during local remediation |
| 7486189449 | 2026-12-07T15:04:14Z | ## Owner authorization — OD-R07, R08, R10, R12, R13 and R14 |
| 7501479908 | 2026-12-08T01:07:14Z | ## Owner-approved consolidated independent QA route |
| 7501815503 | 2026-12-08T01:22:56Z | ## Owner Decision — OD-ALPHA-01..07 APPROVED / Pre-Alpha delivery policy |
| 7502809979 | 2026-12-08T02:04:25Z | ## Owner Decision — Wave 1A conditional execution authorization (2026-12-08) |
| 7502883000 | 2026-12-08T02:07:17Z | Owner decision 7502809979 execution: #105's body now identifies actual dev `3fdbd34550ce35e64e556d80853fe2bd0a6d9113`. The draft head is `bed0a1b80fa4b8753de319 |
| 7503045849 | 2026-12-08T02:13:06Z | Wave 1A admission started under the Owner decision. Independent exact-head acceptance is in https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-7503 |
| 7507202524 | 2026-12-08T05:35:53Z | ## Owner Decision — Wave 1A overall acceptance and product-first continuation (2026-12-08) |
| 7515439289 | 2026-12-08T11:27:16Z | ## Vercel build remediation (Owner Decision §4C) |

### 4.2 Errata comments

| Comment | Timestamp | Errata IDs | Heading |
| --- | --- | --- | --- |
| 7266437731 | 2026-11-30T01:47:07Z | E1, E6 | ## Canonical repo migration & P0 alignment (2026-11-30) |
| 7267236690 | 2026-11-30T02:42:02Z | - | ## Gate A 解除 — Matrix v2 已获 Owner 验收（2026-11-30） |
| 7268941759 | 2026-11-30T04:37:41Z | - | ## R1–R11 研究复审状态与残余问题移交登记 v1 — 2026-11-30 |
| 7269104811 | 2026-11-30T04:48:52Z | E1, E9 | ## P0–P11 Double-check & Research Freeze — ledger v2 (2026-11-30) |
| 7269427020 | 2026-11-30T05:10:57Z | E1, E9 | ## P9 / R9 — PASS / FREEZE (2026-11-30) |
| 7271852754 | 2026-11-30T07:32:44Z | E1, E8, E9 | ## Integrated Cross-Review — 交付（2026-11-30） |
| 7279588657 | 2026-11-30T13:15:44Z | E1, E2 | ## Scope Closeout P2 — D1–D7 re-review / 5 of 7 accepted (2026-11-30) |
| 7279776008 | 2026-11-30T13:23:27Z | E1, E2 | ## Scope Closeout P2 — PASS / FREEZE (research delivery only; 2026-11-30) |
| 7281840741 | 2026-11-30T14:43:54Z | - | ## P4-B — PASS / FREEZE (research reconciliation only) |
| 7282945414 | 2026-11-30T15:24:30Z | E1, E2, E6 | ## P4-D — FREEZE WITH INTEGRATION ERRATA (research handoff only) |
| 7296878557 | 2026-12-01T00:54:40Z | E1, E6 | ## P4-E independent final review — CONDITIONAL_PASS |
| 7297069608 | 2026-12-01T01:05:11Z | E1, E2 | ## P4-E — PASS / FREEZE (Scope Closeout research accepted; archive merge pending Owner) |
| 7297554573 | 2026-12-01T01:29:11Z | E1, E2 | ## Research Archive Integration — COMPLETE |
| 7300195737 | 2026-12-01T03:55:12Z | - | ## Q-FIXTURE closeout re-review — CONDITIONAL PASS / narrow correction (2026-12-01) |
| 7331400326 | 2026-12-02T01:10:35Z | - | ## 2026-12-02 — Round 1 Owner Decision Consolidation / Conditional Round 2 Authorization |
| 7332625189 | 2026-12-02T02:14:34Z | - | ## [THEB-26] B2-P1 Neon Independent Planning Review — Durable Evidence Delivery (`P1_EVIDENCE_DELIVERY_READY`) |
| 7332868258 | 2026-12-02T02:28:27Z | - | ## 2026-12-02 — B2-P1 Owner Decision Consolidation & Independent Review Corrections (N1–N7) |
| 7349260366 | 2026-12-02T14:51:37Z | - | ## [THEB-26] B2-P1-A — N1–N7 Planning Correction & Closeout (`P1_CORRECTION_REVIEW_READY`) |
| 7350373665 | 2026-12-02T15:28:03Z | - | ## 2026-12-02 — Owner Acceptance: P1 FINAL PASS / Planning Freeze / L1 W0 Bootstrap Authorization |
| 7370783688 | 2026-12-03T07:15:41Z | - | ## 2026-12-03 — Owner Decision: W0 Acceptance + Conditional L2 (W1–W3) Engineering Authorization |
| 7436290335 | 2026-12-05T10:13:33Z | - | ## OWNER APPROVED — W1-REPAIR-R1 / EXECUTION DISPATCH (2026-12-05) |
| 7455606046 | 2026-12-06T10:06:17Z | - | ## Owner Decisions OD-35..40 APPROVED — accelerated TDD delivery through W3 |

Note: E5, E7 are not referenced in the issue #15 thread;
E7 is defined in issue #3 (comment `7266874225`), not here.

### 4.3 OD / ICR-OD first-seen anchors

First occurrence of each decision ID in the #15 thread (comment id, timestamp):

| ID | First comment | Timestamp |
| --- | --- | --- |
| ICR-OD-01 | 7271852754 | 2026-11-30T07:32:44Z |
| ICR-OD-02 | 7297747807 | 2026-12-01T01:39:31Z |
| ICR-OD-03 | 7278942685 | 2026-11-30T12:48:08Z |
| ICR-OD-04 | 7271852754 | 2026-11-30T07:32:44Z |
| ICR-OD-05 | 7271852754 | 2026-11-30T07:32:44Z |
| ICR-OD-06 | 7297747807 | 2026-12-01T01:39:31Z |
| ICR-OD-07 | 7278942685 | 2026-11-30T12:48:08Z |
| ICR-OD-08 | 7271852754 | 2026-11-30T07:32:44Z |
| ICR-OD-09 | 7272395243 | 2026-11-30T08:01:33Z |
| ICR-OD-10 | 7271852754 | 2026-11-30T07:32:44Z |
| ICR-OD-11 | 7278942685 | 2026-11-30T12:48:08Z |
| ICR-OD-12 | 7297642050 | 2026-12-01T01:33:37Z |
| ICR-OD-13 | 7297642050 | 2026-12-01T01:33:37Z |
| ICR-OD-14 | 7298373514 | 2026-12-01T02:13:15Z |
| ICR-OD-15 | 7272847730 | 2026-11-30T08:23:22Z |
| ICR-OD-16 | 7272395243 | 2026-11-30T08:01:33Z |
| ICR-OD-17 | 7297642050 | 2026-12-01T01:33:37Z |
| OD-01 | 7270151430 | 2026-11-30T05:56:34Z |
| OD-02 | 7270151430 | 2026-11-30T05:56:34Z |
| OD-03 | 7270151430 | 2026-11-30T05:56:34Z |
| OD-04 | 7270151430 | 2026-11-30T05:56:34Z |
| OD-05 | 7270151430 | 2026-11-30T05:56:34Z |
| OD-06 | 7270151430 | 2026-11-30T05:56:34Z |
| OD-07 | 7270151430 | 2026-11-30T05:56:34Z |
| OD-08 | 7270151430 | 2026-11-30T05:56:34Z |
| OD-09 | 7272395243 | 2026-11-30T08:01:33Z |
| OD-10 | 7271852754 | 2026-11-30T07:32:44Z |
| OD-11 | 7278942685 | 2026-11-30T12:48:08Z |
| OD-12 | 7297642050 | 2026-12-01T01:33:37Z |
| OD-13 | 7297642050 | 2026-12-01T01:33:37Z |
| OD-14 | 7298373514 | 2026-12-01T02:13:15Z |
| OD-15 | 7272847730 | 2026-11-30T08:23:22Z |
| OD-16 | 7272395243 | 2026-11-30T08:01:33Z |
| OD-17 | 7297642050 | 2026-12-01T01:33:37Z |
| OD-18 | 7452503948 | 2026-12-06T05:45:07Z |
| OD-19 | 7452503948 | 2026-12-06T05:45:07Z |
| OD-20 | 7452503948 | 2026-12-06T05:45:07Z |
| OD-21 | 7452503948 | 2026-12-06T05:45:07Z |
| OD-22 | 7452503948 | 2026-12-06T05:45:07Z |
| OD-23 | 7454786293 | 2026-12-06T09:00:03Z |
| OD-24 | 7454786293 | 2026-12-06T09:00:03Z |
| OD-25 | 7454786293 | 2026-12-06T09:00:03Z |
| OD-26 | 7454786293 | 2026-12-06T09:00:03Z |
| OD-27 | 7454786293 | 2026-12-06T09:00:03Z |
| OD-28 | 7454786293 | 2026-12-06T09:00:03Z |
| OD-29 | 7454786293 | 2026-12-06T09:00:03Z |
| OD-30 | 7455452521 | 2026-12-06T09:53:59Z |
| OD-31 | 7455452521 | 2026-12-06T09:53:59Z |
| OD-33 | 7455452521 | 2026-12-06T09:53:59Z |
| OD-34 | 7455452521 | 2026-12-06T09:53:59Z |
| OD-35 | 7455558259 | 2026-12-06T10:02:34Z |
| OD-36 | 7455558259 | 2026-12-06T10:02:34Z |
| OD-37 | 7455606046 | 2026-12-06T10:06:17Z |
| OD-38 | 7455606046 | 2026-12-06T10:06:17Z |
| OD-39 | 7455606046 | 2026-12-06T10:06:17Z |
| OD-40 | 7455606046 | 2026-12-06T10:06:17Z |
| OD-41 | 7456443577 | 2026-12-06T11:13:56Z |
| OD-42 | 7456443577 | 2026-12-06T11:13:56Z |
| OD-43 | 7456443577 | 2026-12-06T11:13:56Z |
| OD-44 | 7456443577 | 2026-12-06T11:13:56Z |
| OD-45 | 7456443577 | 2026-12-06T11:13:56Z |
| OD-46 | 7456443577 | 2026-12-06T11:13:56Z |
| OD-47 | 7456489450 | 2026-12-06T11:17:38Z |
| OD-A | 7297642050 | 2026-12-01T01:33:37Z |
| OD-ALPHA | 7501938968 | 2026-12-08T01:27:53Z |
| OD-B | 7297747807 | 2026-12-01T01:39:31Z |
| OD-C | 7298057393 | 2026-12-01T01:56:13Z |
| OD-D | 7298373514 | 2026-12-01T02:13:15Z |
| OD-E | 7298788701 | 2026-12-01T02:35:54Z |
| OD-ALPHA-01 | 7501815503 | 2026-12-08T01:22:56Z |
| OD-CLOSEOUT-1 | 7514999735 | 2026-12-08T11:09:11Z |
| OD-R01 | 7479018060 | 2026-12-07T10:24:00Z |
| OD-REM-01 | 7469840188 | 2026-12-07T02:27:27Z |
| OD-ALPHA-02 | 7501815503 | 2026-12-08T01:22:56Z |
| OD-R02 | 7479018060 | 2026-12-07T10:24:00Z |
| OD-REM-02 | 7469840188 | 2026-12-07T02:27:27Z |
| OD-ALPHA-03 | 7501815503 | 2026-12-08T01:22:56Z |
| OD-R03 | 7479018060 | 2026-12-07T10:24:00Z |
| OD-REM-03 | 7469840188 | 2026-12-07T02:27:27Z |
| OD-R04 | 7479018060 | 2026-12-07T10:24:00Z |
| OD-REM-04 | 7469840188 | 2026-12-07T02:27:27Z |
| OD-ALPHA-05 | 7501815503 | 2026-12-08T01:22:56Z |
| OD-R05 | 7479018060 | 2026-12-07T10:24:00Z |
| OD-ALPHA-06 | 7501815503 | 2026-12-08T01:22:56Z |
| OD-R06 | 7479018060 | 2026-12-07T10:24:00Z |
| OD-ALPHA-07 | 7501815503 | 2026-12-08T01:22:56Z |
| OD-R07 | 7486189449 | 2026-12-07T15:04:14Z |
| OD-F08 | 7501815503 | 2026-12-08T01:22:56Z |
| OD-R08 | 7486189449 | 2026-12-07T15:04:14Z |
| OD-R10 | 7486189449 | 2026-12-07T15:04:14Z |
| OD-R12 | 7486189449 | 2026-12-07T15:04:14Z |
| OD-R13 | 7486189449 | 2026-12-07T15:04:14Z |
| OD-R14 | 7486189449 | 2026-12-07T15:04:14Z |

## 5. Requirement/decision ID extraction

Families extracted (regex + inclusive range):

| Family | Range |
| --- | --- |
| R | 1–11 |
| P | 0–11 |
| RH | 1–33 |
| SEC | 1–16 |
| SEC-R11 | 1–16 |
| ICR-OD | 1–17 |
| OD | 1–47 |
| F | 1–82 |
| G | 0–5 |
| N | 1–7 |
| WP | 1–11 |
| TRIM-TODO | 1–7 |
| REA-OD | 1–10 |
| REA-G | 1–10 |
| V3-OD | 1–6 |
| MC | 1–27 |
| THEB | 1–99 |
| WT | 1–99 |

Plus irregular OD policy-delta identifiers (`OD-A`..`OD-E`, `OD-ALPHA-*`,
`OD-CLOSEOUT-*`, `OD-F0*`, `OD-R*`, `OD-REM-*`) captured whole.

Bare R12/R13/R14 in issue #15 are shorthand continuations of the OD-R07..R14 owner-authorization batch and are normalised to OD-R12..OD-R14; no out-of-range or undefined IDs remain.

Out-of-range references: none. Undefined requirement IDs: none.

Canonical family members not referenced by any of the 29 issue threads
(coverage note, not a failure):

- SEC-R11: 5, 9, 10, 14
- F: 12, 14, 16, 18, 27, 42, 43, 45, 77, 79
- REA-OD: 6

## 6. Issue #28 and #42 — orchestration / governance evidence

### 6.1 Issue #28 (Multica case study)

- Comments: 84.
- Key comment IDs: 7435619020, 7332988422, 7502004648, 7334342024, 7382724740.
- Governance/orchestration headings recorded:
  - `7307434255` 2026-12-01T09:56:34Z — ## 2026-12-01 — MC-17: Quota-aware failover & task recovery (Owner requirement)
  - `7334152896` 2026-12-02T03:42:10Z — ## MC-20 — Role-based Agent Qualification (deferred framework; rolling evidence)
  - `7334309151` 2026-12-02T03:51:30Z — ## MC-21 — External Control Plane Integration
  - `7350731141` 2026-12-02T15:40:37Z — ## 2026-12-02 — Day closeout: read-only control-plane observation and orchestration evidence (MC-21 follow-up / MC-04 / MC-17)
  - `7365843842` 2026-12-03T02:46:23Z — ## 2026-12-03 — W0 interim observation: native coordination recovery, queue contention and governance gaps (MC-04/13/17/18/21)
  - `7370078232` 2026-12-03T06:39:15Z — ## 2026-12-03 — W0 Final Confirm & Combine: all five packages accepted & promoted (MC-20: handoff-stall root cause + fix)
  - `7380647898` 2026-12-03T13:57:04Z — ## 2026-12-03 — THEB-38 remediation-to-review handoff stall (MC-20 follow-up)
  - `7381088781` 2026-12-03T14:13:23Z — ## Owner sequencing decision — 2026-12-03
  - `7381204737` 2026-12-03T14:17:36Z — ## Incremental live workflow improvement — terminal-run handoff (Owner sequencing clarification)
  - `7382405959` 2026-12-03T15:00:34Z — Workflow V3 implementation entry: #42. Owner clarified V2 is insufficient long-term and current Suntory delivery continues only to avoid further stagnation. V3 
  - `7382724740` 2026-12-03T15:11:41Z — ## 2026-12-03 — MC-22: Workflow Step Binding / Handoff Coalescing (upstream #12015)
  - `7435118982` 2026-12-05T08:44:50Z — ## MC-23 — Assignment + comment double-trigger on active Integrator (2026-12-05)
  - `7435288411` 2026-12-05T08:57:57Z — ## Governance lesson — model identity vs delivery quality (2026-12-05)
  - `7436231027` 2026-12-05T10:08:39Z — ## MC-24 — Terminal wakeup registration readback and first real W1 quality-gate pilot (2026-12-05)
  - `7436740363` 2026-12-05T10:50:25Z — ## MC-24 follow-up / MC-23 recurrence — W1-REPAIR-R1 evidence (2026-12-05 10:49 UTC)
  - `7437276597` 2026-12-05T11:34:02Z — ## MC-24 follow-up — bounded repair termination and review-route failure (2026-12-05 11:33 UTC)
  - `7438166522` 2026-12-05T12:43:20Z — ## MC-24 follow-up — independent functional review completed on GLM (2026-12-05 12:43 UTC)
  - `7439591183` 2026-12-05T14:27:57Z — ## MC-24 follow-up — R2 accepted by independent reviewer, actual merge gate still blocked (2026-12-05 14:27 UTC)
  - `7440214201` 2026-12-05T15:12:13Z — ## MC-24 follow-up — R3 independent acceptance and actual merge admission (2026-12-05 15:12 UTC)
  - `7440416316` 2026-12-05T15:25:45Z — ## MC-24 closeout — first W1 candidate actually merged; convergence audit
  - `7441454767` 2026-12-05T16:37:06Z — ## MC-25 — Dependency removal wakeup / terminal-run reconciliation gap (2026-12-06 SGT)
  - `7441754070` 2026-12-05T16:58:49Z — ## MC-25 evidence append — dependency-release suppression gap (coordinator observation, 2026-12-06)
  - `7441860040` 2026-12-05T17:06:20Z — ## MC-25 evidence append — OD-04 admission review terminal; run counts closed (2026-12-06)
  - `7449886347` 2026-12-06T02:22:10Z — ## MC-25 evidence append — Lane A merge + canonical refs + lane releases executed cleanly (2026-12-06)
  - `7449918500` 2026-12-06T02:24:48Z — ## MC-25 evidence append — THEB-41 final review terminal, REVIEW_READY_AWAITING_OWNER_MERGE (2026-12-06)
  - `7450451559` 2026-12-06T03:07:42Z — ## Comparative Case Study — Standalone AGY Direct-Agent Repair Round (2026-12-06, cross-ref MC-25)
  - `7451118577` 2026-12-06T03:57:32Z — ## Case Study Append — OD-01..OD-07 Scope Amendment, Thread Closure & Adversarial Audit (2026-12-06, cross-ref MC-25)
  - `7452944331` 2026-12-06T06:23:24Z — ## Case Study — Over-Engineered Governance Friction in a Single-Owner Personal Repo (2026-12-06)
  - `7455656050` 2026-12-06T10:10:16Z — ## Incident Correction — Multica Administrative Reconciliation Triggered Unintended Agent Runs (OD-30 / OD-33, 2026-12-06)
  - `7478874721` 2026-12-07T10:18:00Z — ## L5 recovery evidence for the case study
  - `7502004648` 2026-12-08T01:30:27Z — ## 2026-12-08 — MC-26: Lifecycle-aware quality governance, deferred findings and the cost of premature stabilization
  - `7505885533` 2026-12-08T04:25:55Z — **Case-study evidence sync — Multica V3 remains independent (2026-12-08).** Product Wave 1A admission completed on the product track (#15 receipt 7505811549). N
  - `7507210320` 2026-12-08T05:36:18Z — ## Case study — durable handoff and quota-interrupted delivery (2026-12-08)
  - `7516048118` 2026-12-08T11:53:29Z — ## 2026-12-08 — MC-27: Native Harness Stage-2 dispatch — parallel background subagents with disjoint write scopes, and per-deliverable lane separation
  - `7516055753` 2026-12-08T11:53:49Z — ## 2026-12-08 — MC-27 (correction append): command-substitution artifacts fixed in text below

### 6.2 Issue #42 (Workflow V3)

- Comments: 60.
- Key comment IDs: 7469577756, 7474503573, 7468638005, 7468475490, 7382942641.
- Governance/orchestration headings recorded:
  - `7382378465` 2026-12-03T14:59:35Z — # Engineering Owner Profile — Project Collaboration Contract v1.0 (2026-12-03)
  - `7382942641` 2026-12-03T15:19:19Z — ## V3-RC-01 — Role Redesign / Owner Decision V3-OD-01
  - `7400714529` 2026-12-04T04:00:18Z — ## 2026-12-04 — V3-OD-01 APPROVED / LOCKFIX MVP release / PyBot quality architecture correction
  - `7400880929` 2026-12-04T04:09:16Z — ## V3-OD-02 discussion — integrated verification and UI/UX specialist activation
  - `7400924524` 2026-12-04T04:11:21Z — ## V3-OD-03 — Lane, dependency and dispatch contract (PROPOSED)
  - `7402784073` 2026-12-04T05:49:52Z — ## V3-OD-04 — Role Skill Engineering / pinned source audit (PROPOSED)
  - `7403187011` 2026-12-04T06:12:21Z — ## 2026-12-04 — Owner decision V3-OD-02 / OD-03 / OD-04
  - `7403225074` 2026-12-04T06:14:27Z — ## 2026-12-04 — V3-OD-05 principle approval and deployment decision proposal
  - `7403319928` 2026-12-04T06:19:27Z — ## V3-OD-06 — MVP cutover & first delivery (decision-ready proposal)
  - `7404445573` 2026-12-04T07:14:52Z — ## 2026-12-04 — Track B (Integrator): V3 native deployment manifest, qualified resources, bindings/rollback, single dispatch path
  - `7435287371` 2026-12-05T08:57:52Z — ## V3 governance amendment input — N5/N6-R1 (2026-12-05)
  - `7459036131` 2026-12-06T14:29:22Z — ## V3 design direction — general contractor / subcontractor / independent QA / Owner (2026-12-06 SGT)
  - `7467757025` 2026-12-07T00:16:07Z — ## V3 discussion draft 01 — SPEC authoring and ATDD ownership (2026-12-07 SGT)
  - `7469577756` 2026-12-07T02:11:22Z — # Owner-authorized Dispatch — V3 Design Revision Round 1 (2026-12-07)
  - `7471674638` 2026-12-07T04:21:47Z — ## Owner design decision — Fitness for Purpose & Proportionality (2026-12-07 SGT)
  - `7471676224` 2026-12-07T04:21:52Z — # Owner Decision — V3 Fitness for Purpose & Proportionality (2026-12-07 SGT)
  - `7473425446` 2026-12-07T06:05:17Z — ## Owner Decision — V3 Design Consolidation Round 1 (2026-12-07 SGT)
  - `7473895897` 2026-12-07T06:30:35Z — ## Owner Decision — V3 Design Consolidation Round 2 (2026-12-07 SGT)
  - `7474503573` 2026-12-07T07:01:19Z — # Owner-authorized Dispatch — V3 Final Design Consolidation & Implementation PLAN (2026-12-07)
  - `7474643061` 2026-12-07T07:08:29Z — ## Final Consolidation Dispatch — pre-execution double-check clarification (2026-12-07)
  - `7478920062` 2026-12-07T10:19:55Z — ## Multica V3 QA #5 recovery — FINAL_CONSOLIDATION_BLOCKED
  - `7484694980` 2026-12-07T14:12:22Z — ## Multica V3 final acceptance · FINAL_CONSOLIDATION_BLOCKED
  - `7485363848` 2026-12-07T14:35:46Z — ## Multica V3 Commit 10 handoff · FINAL_CONSOLIDATION_BLOCKED
  - `7485586207` 2026-12-07T14:43:24Z — ## Owner Decision OD-F02 — Automated review is advisory (APPROVED)
  - `7485691698` 2026-12-07T14:46:46Z — ## Owner final decision & implementation dispatch — OD-F01–07 APPROVED
  - `7486002587` 2026-12-07T14:57:38Z — ## Dispatch readback clarification — OD-F01–07 (no new scope)
  - `7486294253` 2026-12-07T15:07:50Z — ## OD-F01–07 implementation checkpoint — Batch I complete; Batch II remote admission blocked
  - `7501662815` 2026-12-08T01:16:23Z — ## Owner Decision OD-F08 — Immutable Asset Admission (APPROVED)
  - `7501823252` 2026-12-08T01:23:15Z — ## Owner-approved OD-ALPHA-01..07 — V3 proportionality amendment
  - `7501940025` 2026-12-08T01:27:56Z — Owner requested lifecycle synchronization. [Canonical Roadmap #1](https://github.com/Skyline-Gazer/Suntory/issues/1) now records **PRE-ALPHA** as the current pr
  - `7502019003` 2026-12-08T01:31:05Z — ## OD-F08 and OD-ALPHA checkpoint — Batch II PASS; Batch III configuration blocked on isolation
  - `7503721758` 2026-12-08T02:37:32Z — ## Owner Decision — Batch III acceptance / Batch IV conditional execution / Pilot Reservation (2026-12-08)
  - `7507362358` 2026-12-08T05:44:21Z — ## WP07 ownership — exclusive Native Harness claim (2026-12-08)

These issues are observation/governance ledgers, not product requirements;
their MC-xx / V3-OD-xx IDs are carried in the matrix cell for traceability.

## 7. Exceptions and limitations

- **ERRATA_ID_NOT_IN_ISSUE15_THREAD**: ['E5', 'E7']

Limitations:

- `theme_class` is a deterministic editorial classification, not an API field.
- `key_comment_refs` is a deterministic significance ranking, not an exhaustive citation set.
- `requirement_or_decision_ids` records explicit textual references; it does not prove the referenced requirement is implemented.
- Evidence verdicts are `VERIFIED_STATIC` for snapshot presence/digest; they are not runtime product verification.
- Raw snapshots were gzip-compressed in place (`*.json.gz`) after dispatch; `resolve_input()` reads either form and the manifest records the actual file and digest used.

## 8. Outputs

- `shards/ISSUE/shard-matrix.tsv` — one row per ISS/ISC ID
- `shards/ISSUE/shard-evidence.jsonl` — one item per issue and per comment
- `shards/ISSUE/analysis-summary.json` — machine-readable supporting summary
- `shards/ISSUE/build_shard.py` — deterministic generator
- `shards/ISSUE/shard-report.md` — this report
- `shards/ISSUE/shard-manifest.json` — counts, input/output digests, exceptions

Authoritative output digests are recomputed in `shard-manifest.json` after this
report is written.
