# Suntory Master Index (audit-and-analysis)

> **Archive branch**: `audit-and-analysis`  
> **Baseline tag**: `archive/audit-and-analysis/baseline-2026-12-08` → `393c750da609847d5c7702b9426d40ce5e923615`  
> **Machine index**: [`docs/_meta/manifest.json`](_meta/manifest.json)  
> **Policy**: [`docs/_meta/ARCHIVE-POLICY.md`](_meta/ARCHIVE-POLICY.md)

Pinned cross-branch commits (immutable citations):

| Label | SHA | Role |
| --- | --- | --- |
| Archive baseline | `393c750da609847d5c7702b9426d40ce5e923615` | Pre-index research snapshot |
| REA audit tip (final) | `94cd3b0ceb59607e4787eecb5d749e527c482999` | `audit/rea-2026-12` frozen branch tip; archive pointer tag `archive/rea-2026-12-final` |
| REA audit tip (historical) | `1fd95159a843aecc544b3715a3eebe79f57b01ca` | Pre-closeout tip; tag `archive/rea-2026-12/tip-2026-12-10` (retained, not current evidence) |
| REA reviewed candidate Z | `30f459d9c1901fc34997c60dffa1bdcc34489acd` | Parent of final tip (`94cd3b0ce^`); G10 handoff digest anchor |
| Product `dev` tip (historical) | `c8b3c13495d969da621df49d4135c0ec080cb7b3` | Implementation / docs on product branch |
| WP-L5-PKG integration merge | `3d915d8e4fe65afa9c8385c7d0608a2a83dc1c1d` | PR #127 integrated on `dev`, tree `dcafe7012773a75e8fff4bc9e3ce3b88b58080ae` |
| WP-L5-PKG r6 candidate | `6d307fa042d2698ec6de7f6473c08cc12aff9a37` | Tree `dcafe7012773a75e8fff4bc9e3ce3b88b58080ae` on `l5-pkg`, PASS, accepted as the second parent of the PR #127 merge |
| WP-L5-PKG r5 candidate | `f7517d19c601a7c9df1d746c0dcac6816b631f95` | Tree `efd9836b451efd2b824acb5ce31c8bd8065da393` on `l5-pkg`, FAIL, superseded and preserved |
| WP-L5-PKG r4 candidate | `7b216e8a431c7d76054b84134e8e5c3474acc5ff` | Tree `6d1c8ecfcc19b1afa012ce2547964feed3d7faa5` on `l5-pkg`, PR #127 on HOLD |
| WP-L5-PKG r3 candidate (historical) | `05396d44385501714beb5bfa99c4a67bb0a6e6a6` | Tree `6e4b2d32eba89433e0127ed5e5bb0ea739f0d07f`; independent r3 PASS not inherited after scope amendment |
| WP-L5-PKG superseded candidate | `19793cd0ada19a8b1e9d1aae8ef9b3fe8f618b91` | Packaging candidate on `l5-pkg` (tree `8f2cd208fe7dc60654cc6ee61c403b023862a6de`); PR #127; tag `archive/wp-l5-pkg/tip-2026-12-12` |
| WP-L5-PKG contract | sha256 `9cdb3fae69c770c370eace6927fa23b7dfe381975ad3659c47b526ffae33d418` | Frozen contract archived under `docs/audit/wp-l5-pkg-2026-12/contract/` |

Round-2 WP inventory (36 rows), external gate inventory (9), and gate-edge inventory (106 edges) are **not re-derived here**; they are cited from:

`1fd95159a843aecc544b3715a3eebe79f57b01ca:docs/audit/retrospective-2026-12/wp-01/attempt-02/inventories/wp-inventory.tsv`  
`1fd95159a843aecc544b3715a3eebe79f57b01ca:docs/audit/retrospective-2026-12/wp-01/attempt-02/inventories/gate-inventory.tsv`  
`1fd95159a843aecc544b3715a3eebe79f57b01ca:docs/audit/retrospective-2026-12/wp-01/attempt-02/inventories/gate-edge-inventory.tsv`

## Field legend (per WP row)

Each manifest entry `refs` block provides eight pointers:

| Field | Meaning |
| --- | --- |
| `requirements_design` | Requirements / research / design source |
| `spec_plan` | SPEC + PLAN |
| `implementation` | Product or PoC commit (+ path) or explicit `disposition` (`REAL` / `NOT_APPLICABLE` / `EVIDENCE_MISSING`) — never placeholder docs |
| `acceptance_contract` | Acceptance contract / quality gate definition |
| `execution_evidence` | Execution / test / PoC evidence |
| `independent_qa` | Independent QA ruling |
| `defects_remediation` | Defects and remediation |
| `owner_decision` | Owner decision / authorization |

Status vocabulary: `ACCEPTED` | `IN_PROGRESS` | `NOT_STARTED` | `EVIDENCE_MISSING` | `NOT_APPLICABLE` | `INTEGRATED_ON_DEV` (implemented and merged to `dev` via a recorded merge SHA — **not** independently accepted; source [`docs/_meta/l5-delivery-reconciliation-2026-12-11.json`](_meta/l5-delivery-reconciliation-2026-12-11.json)).

## Phase overview

| Phase | Index IDs (count) | Notes |
| --- | ---: | --- |
| Firefly baseline | 1 | `FIREFLY-BASELINE` |
| Phase-1 closeout | 4 | `PHASE1-WP-01` … `PHASE1-WP-04` — **ACCEPTED** |
| Round-2 | 36 | `WP-R2-*` from REA `wp-inventory.tsv` — historical **ACCEPTED** |
| L5 specification | 1 + 13 | `SPEC-L5-2026-12-06` + `WP-L5-L5-WP-*` package matrix |
| L5 packaging | 1 + 1 | `WP-L5-PKG` + `GATE-L5-PKG` — **ACCEPTED** (round-6 `PASS`, PR #127 integrated on `dev`) |
| Round-2 / L5 gates | 12 | `GATE-R2-*`, `GATE-L5-*` from `gate-inventory.tsv` |
| REA retrospective | 10 | `REA-WP-01` … `REA-WP-10` |

## REA work packages (authoritative status)

| ID | GATE | Status | Independent QA (pinned) |
| --- | --- | --- | --- |
| `REA-WP-01` | G01 | `ACCEPTED` | `1fd95159a843aecc544b3715a3eebe79f57b01ca:docs/audit/retrospective-2026-12/wp-01/attempt-02/qa-receipt-v2.json` |
| `REA-WP-02` | G02 | `ACCEPTED` | `1fd95159a843aecc544b3715a3eebe79f57b01ca:docs/audit/retrospective-2026-12/wp-02/attempt-04/qa-receipt.json` |
| `REA-WP-03` | G03 | `ACCEPTED` | `1fd95159a843aecc544b3715a3eebe79f57b01ca:docs/audit/retrospective-2026-12/wp-03/attempt-02/qa-receipt.json` (210 `UNVERIFIED` rows **unchanged** in G03 matrices) |
| `REA-WP-04` | G04 | `ACCEPTED` | `94cd3b0ceb59607e4787eecb5d749e527c482999:docs/audit/retrospective-2026-12/wp-04/qa-receipt-v6.json` (`PASS_WITH_LIMITATIONS`; historical FAIL `…/qa-receipt-v4.json` @ `1fd95159a` superseded) |
| `REA-WP-05` | G05 | `ACCEPTED` | `94cd3b0ce:docs/audit/retrospective-2026-12/wp-05/qa-receipt-v2.json` (`PASS_WITH_LIMITATIONS`) |
| `REA-WP-06` | G06 | `ACCEPTED` | `94cd3b0ce:docs/audit/retrospective-2026-12/wp-06/qa-receipt.json` (`PASS_WITH_LIMITATIONS`) |
| `REA-WP-07` | G07 | `ACCEPTED` | `94cd3b0ce:docs/audit/retrospective-2026-12/wp-07/qa-receipt.json` (`PASS_WITH_LIMITATIONS`) |
| `REA-WP-08` | G08 | `ACCEPTED` | `94cd3b0ce:docs/audit/retrospective-2026-12/wp-08/qa-receipt-r2.json` (`PASS_WITH_LIMITATIONS`; round-1 FAIL receipt retained) |
| `REA-WP-09` | G09 | `ACCEPTED` | `94cd3b0ce:docs/audit/retrospective-2026-12/wp-09/qa-receipt.json` (`PASS_WITH_LIMITATIONS`; superseded validation under `validation/superseded/`) |
| `REA-WP-10` | G10 | `ACCEPTED` | `94cd3b0ce:docs/audit/retrospective-2026-12/wp-10/qa-receipt-r2.json` (`PASS_WITH_LIMITATIONS` at final tip; round-1 FAIL @ `a3a930d326ca56b3624d8c0e0bf6271e88fe2ee9`) |

## L5 specification revision

| Revision | Status | Primary SPEC |
| --- | --- | --- |
| `2026-12-06-l5-implementation-readiness` | `ACCEPTED` (SPEC_FREEZE / PLAN_FREEZE) | `393c750da609847d5c7702b9426d40ce5e923615:docs/specs/2026-12-06-l5-implementation-readiness/01-draft-product-spec.md` |

L5 coding packages (`WP-L5-L5-WP-01` … `WP-L5-L5-WP-11C`): see manifest rows; Wave 1A packages on `dev` are **IN_PROGRESS** as of archive time; `L5-WP-05` and Wave 1B/2 packages **NOT_STARTED** / gated per `04-wave1a-dispatch-payloads.md`.

## L5 packaging work package (WP-L5-PKG)

| ID | Gate | Status | Evidence |
| --- | --- | --- | --- |
| `WP-L5-PKG` | `GATE-L5-PKG` | `ACCEPTED` | Closed on `dev` at `3d915d8e4fe65afa9c8385c7d0608a2a83dc1c1d` (PR #127). Historical r4 candidate `7b216e8a431c7d76054b84134e8e5c3474acc5ff` (tree `6d1c8ecfcc19b1afa012ce2547964feed3d7faa5`). Remediation receipt `46ef6da8403382dfcbf6a96e548b43c69a93b2cb:docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-remediation-2026-12-12-r4.json` (SHA-256 `a3a28f8e536276f1f413426485c06c8f253062e9258bf4e9a6669349b3ab25db`). Contract delta r2 `46ef6da84:docs/audit/wp-l5-pkg-2026-12/contract/wp-l5-pkg-contract-delta-r2-2026-12-12.md` (SHA-256 `883ba11c691a29670e9f7b57e8622695645a12ad96f2b99000fbe5060f0099c3`). Owner decision `46ef6da84:docs/audit/wp-l5-pkg-2026-12/dispatch/wp-l5-pkg-owner-decision-r4-2026-12-12.md`. |
| `GATE-L5-PKG` | — | `ACCEPTED` | Round-6 **PASS** at `6d307fa042d2698ec6de7f6473c08cc12aff9a37`. Receipt `86437d190ec143f1c7a2a3a6cdd341c05a6ffe77:docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-gate-receipt-2026-12-12-r6.json` (SHA-256 `1f698bb55e9ab577672edc723e313c5c17e024a5f4bb6e7217e5477efaa4c03b`). Historical independent r4 **PASS** (14/14 amended predicates) at `7b216e8a431c7d76054b84134e8e5c3474acc5ff`. Receipt `46ef6da8403382dfcbf6a96e548b43c69a93b2cb:docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-gate-receipt-2026-12-12-r4.json` (SHA-256 `a477dd6965cb7c09df904113a39960e7c5d73f327157f7b82a1d9d8d351f566e`). Summary `46ef6da84:docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-gate-summary-2026-12-12-r4.md`. |

### Historical decisions through round 4

R3 PASSed at `05396d4` (historical; not inherited). The Owner then amended scope to remove the article `private` status and `devPrivatePreview` and to correct three attachment defects, expressed as contract delta r2 and committed in the candidate tree. R4 delivered `7b216e8a4`; the independent gate PASSed 14/14 amended predicates with required CI green at that commit. Remediation and gate execution runtime switched to Cursor + composer-2.5 by Owner instruction. PR #127 remains open and on HOLD. PASS does not confer merge authority; integration, publication, deployment and Stage-2 admission remain Owner-reserved.

Earlier history: independent review found two blocking E5 containment defects at 19793cd0a; r2 gate FAIL on P-04, P-12 and P-13 at `d50d7d1`; r3 fixed those defects and PASSed at `05396d4` before the scope amendment.

- The frozen contract at `1441b5bd49c39d43945fd05ecfd75326422d7fb3:docs/audit/wp-l5-pkg-2026-12/contract/wp-l5-pkg-cbe-contract.md` retains SHA-256 `9cdb3fae69c770c370eace6927fa23b7dfe381975ad3659c47b526ffae33d418`. The baseline is `9c37b6258ca350638e06474e722e28f36b4157af`.
- The historical PASS receipt at `1441b5bd49c39d43945fd05ecfd75326422d7fb3:docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-gate-receipt-2026-12-12.json` retains SHA-256 `807f1c51501f14646cce39c9339dd2e2304312947b454be0497fa867a0ffa2b5`. The original attempt tag still pins the superseded candidate.
- The review at `fbe5a23f93b888e88cfff78b554ac57855116c45:docs/audit/wp-l5-pkg-2026-12/verification/wp-l5-pkg-independent-review-verification-2026-12-12.json` documented a public-bundle symlink leak and recursion into protected nested bundles. The r2 candidate was `d50d7d117134b009dbb7ffde95f8ee243f136fa6`.
- The r3 summary at `ecbb1a95f17817b3c74798339528d63a692c2efa:docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-gate-summary-2026-12-12-r3.md` records predicate results and limitations. The gate verified 301 members of `suntory-theme-6.17.0.tgz` (SHA-256 `ec5be19c5aeee2a406ec0d699bc3a67b30209884727035c0fc0884370802b4da`). The manifest records the digests of the candidate and synthetic predecessor tarballs. Both binaries are excluded.
- The r4 summary at `46ef6da8403382dfcbf6a96e548b43c69a93b2cb:docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-gate-summary-2026-12-12-r4.md` records amended-scope predicate results. Independent gate tarball SHA-256 `854ce211f199dc3f0fc4ba4ae49c36dd58c49c68211d4f86aefaf8e161d84860` (302 members); contractor tarball SHA-256 `015fa37e85246ffc0bd3833141202d2d9c60805e2a2cfbd7d8c481f47afd7a45`. Binaries excluded; digests in `docs/_meta/manifest.json` → `pinned_commits`.

### Round 5 · FAIL (superseded, evidence preserved)

The independent gate originally recorded PASS_WITH_LIMITATIONS for `f7517d19c601a7c9df1d746c0dcac6816b631f95` (tree `efd9836b451efd2b824acb5ce31c8bd8065da393`, tarball SHA-256 `5facbcaba342a79066be6c97b090eb0d0b3f34a8ea0246d6244488c897cfd7b8`). The accepted errata corrected evidence pointers. P-06 remained mandatory and unamended, so its failure required **FAIL** for the entire round. The re-adjudication controls the verdict. The original records remain unchanged.

- Original receipt `86437d190ec143f1c7a2a3a6cdd341c05a6ffe77:docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-gate-receipt-2026-12-12-r5.json` (SHA-256 `e679939b6052d8e3147b7831f4b44167a8cb5c1952d9ebf5d910ccf0acc156c0`)
- Accepted errata `86437d190ec143f1c7a2a3a6cdd341c05a6ffe77:docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-gate-errata-2026-12-12-r5.json` (SHA-256 `0002a663e59c8e01e3e8e166e06d3cedde08407592355d185c4909224c138e21`)
- Authoritative P-06 re-adjudication `86437d190ec143f1c7a2a3a6cdd341c05a6ffe77:docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-gate-readjudication-p06-2026-12-12-r5.json` (SHA-256 `153849994c9a37bbc96eff109c34af0189366f19b7904b6c88315a8963170aba`)
- Original summary `86437d190ec143f1c7a2a3a6cdd341c05a6ffe77:docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-gate-summary-2026-12-12-r5.md`
- Remediation `86437d190ec143f1c7a2a3a6cdd341c05a6ffe77:docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-remediation-2026-12-12-r5.json`
- Traceability `86437d190ec143f1c7a2a3a6cdd341c05a6ffe77:docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-traceability-r5.json`

GC reproduced a consumer-visible failure in the shipped package. The `takumi-js` range `^2.22.1` let consumers resolve 2.23.2. For `@takumi-rs/core-linux-x64-gnu`, `registry.npmmirror.com` returned HTTP 404 for 2.23.2 and 200 for 2.22.1. pnpm silently dropped the unavailable optional dependency and the build failed while prerendering `/og/hello.png`. Both versions returned 200 on `registry.npmjs.org`, the official registry required by `rules/safety.md` §构建期网络. The r5 tarball built there. See `86437d190ec143f1c7a2a3a6cdd341c05a6ffe77:docs/audit/wp-l5-pkg-2026-12/analysis/wp-l5-pkg-root-cause-r6-2026-12-12.md`.

### Round 6 · PASS (historical HOLD before Owner authorization)

The Independent Gate Owner executed and passed P-01 through P-14 at `6d307fa042d2698ec6de7f6473c08cc12aff9a37` (tree `dcafe7012773a75e8fff4bc9e3ce3b88b58080ae`). No mandatory predicate went unexecuted. The independent tarball contained 303 members with SHA-256 `6a2185fe8fe1396485a34fff65f3cbc8fba65175afb112177fc9e334628d159d`. Bundled integration SHA-256 was `313f790151f28015454275c5adc978a9217ceeac5214a187b32622a42a99c0fd`. Only text evidence is archived.

The exact `takumi-js` pin to `2.22.1` tightened the declaration. Only the importer specifier changed in the lockfile, leaving the resolved graph unchanged. The durable packed-manifest regression passed all 12 tests. Restoring the range and introducing lockfile resolution drift each failed the intended assertion. Clean pnpm consumers built on both registries.

- Owner decision `86437d190ec143f1c7a2a3a6cdd341c05a6ffe77:docs/audit/wp-l5-pkg-2026-12/dispatch/wp-l5-pkg-owner-decision-r6-2026-12-12.md`
- Plan delta `86437d190ec143f1c7a2a3a6cdd341c05a6ffe77:docs/audit/wp-l5-pkg-2026-12/dispatch/wp-l5-pkg-plan-delta-r6-2026-12-12.md`
- Remediation `86437d190ec143f1c7a2a3a6cdd341c05a6ffe77:docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-remediation-2026-12-12-r6.json` (SHA-256 `3303a686713769d7160f0a6d9acfea099e342f0a6d91efa6b85d64058d4a5d8f`)
- Independent gate receipt `86437d190ec143f1c7a2a3a6cdd341c05a6ffe77:docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-gate-receipt-2026-12-12-r6.json` (SHA-256 `1f698bb55e9ab577672edc723e313c5c17e024a5f4bb6e7217e5477efaa4c03b`)
- Gate summary `86437d190ec143f1c7a2a3a6cdd341c05a6ffe77:docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-gate-summary-2026-12-12-r6.md` (SHA-256 `3ef7ad82a91942a82e1bd016b2ada25fe63f89681de4b5442e55bceb6b3ed672`)
- All 32 archived P-05, P-06 and focus logs matched receipt digests. The catalog lists each path and SHA-256 under `86437d190ec143f1c7a2a3a6cdd341c05a6ffe77:docs/audit/wp-l5-pkg-2026-12/evidence/gate-r6/`, including `proof.log` and `final-pr.log`.

Required CI succeeded at the r6 head on all six jobs. Runs were quality 48991261124, audit 48991261084 and Astro Check and Astro Build on Node.js 22 and 24 in 48991261040.

**PR #127 remains open and mergeable on HOLD. Merge authorization is NOT_GRANTED and Stage-2 is LOCKED. Production publication and deployment are untouched. OFF-06 remains separate and unaffected.**

### Final integration and closeout · 2026-12-13

**WP-L5-PKG is ACCEPTED and closed on `dev`.** The Owner Decision — WP-L5-PKG Final Integration accepted the independent `GATE-L5-PKG` round-6 PASS and authorized merging PR #127 into `dev` with fail-closed identity checks and an expected-head guard. This decision supersedes the earlier HOLD. Round 5 remains FAIL and its evidence is preserved.

- Owner authorization `5bfc1adf1d78d32650164f00ab689fcbea96cbd8:docs/audit/wp-l5-pkg-2026-12/dispatch/wp-l5-pkg-owner-decision-integration-2026-12-13.md` (SHA-256 `28f5074e6e4e799e03ea84b45572990cbffb7431693aaa1c7af22ba18f3c4a5c`)
- Integration and closeout `5bfc1adf1d78d32650164f00ab689fcbea96cbd8:docs/audit/wp-l5-pkg-2026-12/integration/wp-l5-pkg-integration-2026-12-13.md` (SHA-256 `098dcc4e21851e8990efb504ee178f60537b39127982b1a84e593b3b02aa1383`)
- Section 6 errata `72f7ea5ec990c971b4a87c9ebccd1c76d6b42429:docs/audit/wp-l5-pkg-2026-12/integration/wp-l5-pkg-errata-integration-2026-12-13.md` (SHA-256 `4e10ebbfd7eca4cd5b31a5b41407d5c3f4493f5fb2351eee99edd4c14b78a3b4`). The roadmap update was still pending when the integration record was archived. PR #129 subsequently updated only `docs/ROADMAP.md` on `dev` at `d90c0e97a4c726f32178412b46ec7a6ca41f4295`. Acceptance and the integration merge remain unchanged.
- Round-6 receipt at `6d307fa042d2698ec6de7f6473c08cc12aff9a37` — `86437d190ec143f1c7a2a3a6cdd341c05a6ffe77:docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-gate-receipt-2026-12-12-r6.json` (SHA-256 `1f698bb55e9ab577672edc723e313c5c17e024a5f4bb6e7217e5477efaa4c03b`). The tarball had 303 members (SHA-256 `6a2185fe8fe1396485a34fff65f3cbc8fba65175afb112177fc9e334628d159d`). Bundled integration SHA-256 was `313f790151f28015454275c5adc978a9217ceeac5214a187b32622a42a99c0fd`.

GC verified the following directly against GitHub.

- Before the merge, PR #127 was MERGEABLE and CLEAN. Head `6d307fa042d2698ec6de7f6473c08cc12aff9a37`, tree `dcafe7012773a75e8fff4bc9e3ce3b88b58080ae` and base `dev` at `9c37b6258ca350638e06474e722e28f36b4157af` matched the authorized identities. All six required checks succeeded.
- At 2026-12-12T16:17:46Z, `dev` advanced to merge `3d915d8e4fe65afa9c8385c7d0608a2a83dc1c1d`. Its parents were `9c37b6258ca350638e06474e722e28f36b4157af` and `6d307fa042d2698ec6de7f6473c08cc12aff9a37`, in that order. Its tree `dcafe7012773a75e8fff4bc9e3ce3b88b58080ae` matched the accepted candidate exactly. The candidate-to-merge diff was empty. `main` remained at `9df2a1a2ebe895c277ea267434476acff7758fd6`.
- All three workflows succeeded on the merge revision. Build and Check `48996634953` passed Astro Build and Astro Check on Node.js 22 and 24. Code quality `48996634995` and Asset provenance `48996634904` also passed.

Both integrated deltas remained byte-identical to their archived copies. Contract delta r2 at `3d915d8e4fe65afa9c8385c7d0608a2a83dc1c1d:docs/wp-l5-pkg-contract-delta-r2.md` retained SHA-256 `883ba11c691a29670e9f7b57e8622695645a12ad96f2b99000fbe5060f0099c3`. Plan delta r6 at `3d915d8e4fe65afa9c8385c7d0608a2a83dc1c1d:docs/wp-l5-pkg-plan-delta-r6.md` matched `86437d190ec143f1c7a2a3a6cdd341c05a6ffe77:docs/audit/wp-l5-pkg-2026-12/dispatch/wp-l5-pkg-plan-delta-r6-2026-12-12.md` (SHA-256 `04221694b12b206bc2bde5a9c95ed0adcc6a21ed574a559fae3da1a39ae3ef8d`). The frozen contract remained untouched (SHA-256 `9cdb3fae69c770c370eace6927fa23b7dfe381975ad3659c47b526ffae33d418`).

There was no merge to `main`, npm publication, version bump, deployment or change to another repository. Stage-2 remains **LOCKED**. Firefly-Docs remains a separate outstanding follow-up. OFF-06 remains separate and unaffected.

## Pre-Alpha integration round (2026-12-14)

The Owner-authorized round integrated R7, R8, R12, R9, ML1 and the four Issue #4 work packages on `dev`. PR #131's post-merge Node.js 22 build failure was remediated by PR #133. The checks on the final merge (#140) completed successfully. Stage-2 remains **LOCKED**.

- `6d7aa7189c825b3c02e96b2af95d6822a5a7f3f4:docs/audit/wp-l5-pre-alpha-2026-12/contracts/wp-l5-i4a-contract-delta-v1.1.md` (SHA-256 `b6d209658aeb8ccdd891f50df5eb8b32f049c748713dea86d67304b265ec7e57`)
- `6d7aa7189c825b3c02e96b2af95d6822a5a7f3f4:docs/audit/wp-l5-pre-alpha-2026-12/contracts/wp-l5-i4a-contract.md` (SHA-256 `66105a5a69afe88fbea9189b9dcb5cd4b939c929dc5363893893f335ba450694`)
- `6d7aa7189c825b3c02e96b2af95d6822a5a7f3f4:docs/audit/wp-l5-pre-alpha-2026-12/contracts/wp-l5-i4b-contract-delta-v1.1.md` (SHA-256 `366797a437a592141376e25e444d30e23e58e0f620026a1eed3b7371ee6f73ac`)
- `6d7aa7189c825b3c02e96b2af95d6822a5a7f3f4:docs/audit/wp-l5-pre-alpha-2026-12/contracts/wp-l5-i4b-contract-delta-v1.2.md` (SHA-256 `01614dcbf554b9495cedf6a3e643109ed73b666a16f5777042f3a7165e4d05e8`)
- `6d7aa7189c825b3c02e96b2af95d6822a5a7f3f4:docs/audit/wp-l5-pre-alpha-2026-12/contracts/wp-l5-i4b-contract-delta-v1.3.md` (SHA-256 `11d7dcc71daac51b774df0b1a769b7dfc1bb71010934fe56737fbed9faa44f0c`)
- `6d7aa7189c825b3c02e96b2af95d6822a5a7f3f4:docs/audit/wp-l5-pre-alpha-2026-12/contracts/wp-l5-i4b-contract.md` (SHA-256 `9d997bf385ecef6e8e6ffd743247f55c420c8f782f9fb632a7746bfca568fede`)
- `6d7aa7189c825b3c02e96b2af95d6822a5a7f3f4:docs/audit/wp-l5-pre-alpha-2026-12/contracts/wp-l5-i4c-contract-delta-v1.1.md` (SHA-256 `598a7e7febbfc0fd7ec0759d14500ce5d4451468fe71de3b5b5a5fca1e8a2a5c`)
- `6d7aa7189c825b3c02e96b2af95d6822a5a7f3f4:docs/audit/wp-l5-pre-alpha-2026-12/contracts/wp-l5-i4c-contract-delta-v1.2.md` (SHA-256 `24871576af0fec62601acb4e40f1a8aaf7ee87c90f30e9ad2063a7fa21ffa8e3`)
- `6d7aa7189c825b3c02e96b2af95d6822a5a7f3f4:docs/audit/wp-l5-pre-alpha-2026-12/contracts/wp-l5-i4c-contract-delta-v1.3.md` (SHA-256 `b15889505f17f9d3ca93129ca32e9c9052103106675a59603c04dc086dd8e34e`)
- `6d7aa7189c825b3c02e96b2af95d6822a5a7f3f4:docs/audit/wp-l5-pre-alpha-2026-12/contracts/wp-l5-i4c-contract.md` (SHA-256 `21cd65142f72038d883d50dd0a75c9d87b670f9486e65c993041234fb3e7655c`)
- `6d7aa7189c825b3c02e96b2af95d6822a5a7f3f4:docs/audit/wp-l5-pre-alpha-2026-12/contracts/wp-l5-i4d-contract-delta-v1.1.md` (SHA-256 `e2f008a519ce439cab95f727d3765f5cd01f51873e87b54f26c6fc2944d65864`)
- `6d7aa7189c825b3c02e96b2af95d6822a5a7f3f4:docs/audit/wp-l5-pre-alpha-2026-12/contracts/wp-l5-i4d-contract.md` (SHA-256 `a24325622153c6235fd420f701c6407918273692cb3bdf5c00ab07c7437f6ef7`)
- `6d7aa7189c825b3c02e96b2af95d6822a5a7f3f4:docs/audit/wp-l5-pre-alpha-2026-12/integration/wp-l5-integration-record-2026-12-14.md` (SHA-256 `493b371a48137623da45057e647374e2cb38d28fe911ff6651d0d1f88b0067ac`)
- `6d7aa7189c825b3c02e96b2af95d6822a5a7f3f4:docs/audit/wp-l5-pre-alpha-2026-12/owner/owner-decision-pre-alpha-integration-2026-12-13.md` (SHA-256 `399768354009f5de949dd543a377f40894447034b8fab2cbbb469bfe18524b25`)
- `6d7aa7189c825b3c02e96b2af95d6822a5a7f3f4:docs/audit/wp-l5-pre-alpha-2026-12/reports/consolidated-pre-alpha-2026-12-13.md` (SHA-256 `ba0ae5ec7cbba71756f015e40a10c5400c12e03db6f1c0dba540d4e7faedd3db`)
- `6d7aa7189c825b3c02e96b2af95d6822a5a7f3f4:docs/audit/wp-l5-pre-alpha-2026-12/reports/consolidated-pre-alpha-2026-12-14.md` (SHA-256 `054047ac2a20024b185b326b143d9f1d5f1abbe4d010168258825791c1e27773`)
- `6d7aa7189c825b3c02e96b2af95d6822a5a7f3f4:docs/audit/wp-l5-pre-alpha-2026-12/reports/gate-l5-i4d-2026-12-14.md` (SHA-256 `f1d13455ffd413bf14265fe5dd5afb65a6c5ff2cb7c1685b38c067824d7ee70f`)
- `6d7aa7189c825b3c02e96b2af95d6822a5a7f3f4:docs/audit/wp-l5-pre-alpha-2026-12/reports/issue4-equivalence-2026-12-13.md` (SHA-256 `f95d29cf0a698048e7b2dd290b53c942dea9b9fd8aa0e0ce688a61c030cc329c`)
- `6d7aa7189c825b3c02e96b2af95d6822a5a7f3f4:docs/audit/wp-l5-pre-alpha-2026-12/reports/r9-readjudication-digest-reconciliation-2026-12-13.md` (SHA-256 `10760631da50d9657ce7eb6cc5b87a30e4cc6685842beb99ea4b4efa34f55ae8`)
- `6d7aa7189c825b3c02e96b2af95d6822a5a7f3f4:docs/audit/wp-l5-pre-alpha-2026-12/reports/rev-l5-i4d-2026-12-14.md` (SHA-256 `9eb92e0c6dbdb548f7203a9c849a37583bca6820188149902e703673571bad52`)
- `6d7aa7189c825b3c02e96b2af95d6822a5a7f3f4:docs/audit/wp-l5-pre-alpha-2026-12/reports/shared-node-modules-relink-2026-12-14.txt` (SHA-256 `1a21a1d45f671eee9e2ad0c70e9fc1e37451dde2534f162ab0e92e2a14d46057`)
- `e10048f06b258e330f0d65685a9860fdd46a2dbf:docs/audit/wp-l5-pre-alpha-2026-12/reports/consolidated-pre-alpha-2026-12-14-corrected.md` (SHA-256 `cf98c03d76320ad9911a25b0f750dfbe7e4077b9942abd7d8fa39d7677fb7fe4`)
- `e10048f06b258e330f0d65685a9860fdd46a2dbf:docs/audit/wp-l5-pre-alpha-2026-12/reports/consolidated-pre-alpha-2026-12-14-errata.md` (SHA-256 `ef846e415d70db3d3699ecd5d29ea5ba828598e9a908b865b6c7a4ea3ed9a314`)
- `2a9f120cb217c69eba711ac6aa39e34fb2c40ae6:docs/audit/wp-l5-pre-alpha-2026-12/reports/consolidated-pre-alpha-2026-12-14-errata-2.md` (SHA-256 `06d91e678ad13fd6c3646ece482c93833c149b42f363edca4d799c80b00cc155`)
- `ef19b1a8a8fe4bf4947bde2eb90031c2364050ee:docs/audit/wp-l5-pre-alpha-2026-12/reports/consolidated-pre-alpha-2026-12-14-errata-3.md` (SHA-256 `ccad27ff09d03da7588e86e67cca7174b6304bbf75fa7390ef1ce011afdf8a31`)

## Archived file catalog

`docs/_meta/manifest.json` → `file_catalog` lists all archived `docs/**` paths with introducing commit SHA and `sha256` digest. After `python3 docs/_meta/tools/verify_index.py`, use the printed catalog count (must match `len(manifest["file_catalog"])`). Roadmap: [`docs/ROADMAP.md`](ROADMAP.md).

## Validation

```bash
python3 docs/_meta/tools/verify_index.py
```

Remote auditability spot-check (no local worktree; fetch objects first):

```bash
git fetch https://github.com/Skyline-Gazer/Suntory.git audit-and-analysis rea=refs/heads/audit/rea-2026-12 dev=refs/heads/dev
git cat-file -e 1fd95159a843aecc544b3715a3eebe79f57b01ca:docs/audit/retrospective-2026-12/wp-01/attempt-02/inventories/wp-inventory.tsv
```

## Historical engineering case studies (2026-12-15)

These two historical case studies are archived byte-for-byte from product commit `52d75df72b30ea04a72b200195cbe7845337b0b8`. They are retrospective analysis, not current product requirements, active rules, gate evidence or implementation authorization. No historical verdict is changed.

| Archived document | Source at frozen product commit | Original Git blob |
| --- | --- | --- |
| [multica-host-resource-and-dependency-lifecycle.md](case-studies/multica-host-resource-and-dependency-lifecycle.md) | [52d75df72b30ea04a72b200195cbe7845337b0b8:case-studies/multica-host-resource-and-dependency-lifecycle.md](https://github.com/Skyline-Gazer/Suntory/blob/52d75df72b30ea04a72b200195cbe7845337b0b8/case-studies/multica-host-resource-and-dependency-lifecycle.md) | `40c6f250a8ff6a7b97162f2b9af9ae1c2f403fb8` |
| [n7-requirement-driven-architecture.md](case-studies/n7-requirement-driven-architecture.md) | [52d75df72b30ea04a72b200195cbe7845337b0b8:case-studies/n7-requirement-driven-architecture.md](https://github.com/Skyline-Gazer/Suntory/blob/52d75df72b30ea04a72b200195cbe7845337b0b8/case-studies/n7-requirement-driven-architecture.md) | `a07d06edfd45a18671cfdfed8779df70be19a41d` |

The N7 original retains its historical relative links unchanged for byte identity. Resolve those links in the [frozen source version](https://github.com/Skyline-Gazer/Suntory/blob/52d75df72b30ea04a72b200195cbe7845337b0b8/case-studies/n7-requirement-driven-architecture.md): [AGENTS.md](https://github.com/Skyline-Gazer/Suntory/blob/52d75df72b30ea04a72b200195cbe7845337b0b8/AGENTS.md), [quality rules](https://github.com/Skyline-Gazer/Suntory/blob/52d75df72b30ea04a72b200195cbe7845337b0b8/rules/quality.md), and [safety rules](https://github.com/Skyline-Gazer/Suntory/blob/52d75df72b30ea04a72b200195cbe7845337b0b8/rules/safety.md). The authoritative live rules remain on the product branch, not in these case studies.

## #154 · simplify-decouple-ci-r1 · 2026-12-15

Independent pre-Apply contract review **REVISION_REQUIRED**. The proposed WP-SIMPLIFY-DECOUPLE-CI and GATE-SIMPLIFY-DECOUPLE-CI have no acceptance ruling in this snapshot. The original OpenSpec change is preserved byte for byte.

| Immutable evidence | SHA-256 |
|---|---|
| [c85992d3c5769a13de42dd68e141be72974fad22:docs/audit/wp-simplify-decouple-ci-2026-12/revision-1/independent-contract-review.md](https://github.com/Skyline-Gazer/Suntory/blob/c85992d3c5769a13de42dd68e141be72974fad22/docs/audit/wp-simplify-decouple-ci-2026-12/revision-1/independent-contract-review.md) | `bec31bd8980ea0900616c8006bd684484177fb1605cef6a76786b3872fc516d5` |
| [c85992d3c5769a13de42dd68e141be72974fad22:docs/audit/wp-simplify-decouple-ci-2026-12/revision-1/openspec/changes/simplify-decouple-ci/.openspec.yaml](https://github.com/Skyline-Gazer/Suntory/blob/c85992d3c5769a13de42dd68e141be72974fad22/docs/audit/wp-simplify-decouple-ci-2026-12/revision-1/openspec/changes/simplify-decouple-ci/.openspec.yaml) | `5c00dcd8a89b3f105c0b1c4fc480ea45c421f18c75618b11d1458ea2b5d6a939` |
| [c85992d3c5769a13de42dd68e141be72974fad22:docs/audit/wp-simplify-decouple-ci-2026-12/revision-1/openspec/changes/simplify-decouple-ci/design.md](https://github.com/Skyline-Gazer/Suntory/blob/c85992d3c5769a13de42dd68e141be72974fad22/docs/audit/wp-simplify-decouple-ci-2026-12/revision-1/openspec/changes/simplify-decouple-ci/design.md) | `c77bd9f5405e8ac79933b5722c3b369c57073647766bada7b64f738188bef909` |
| [c85992d3c5769a13de42dd68e141be72974fad22:docs/audit/wp-simplify-decouple-ci-2026-12/revision-1/openspec/changes/simplify-decouple-ci/proposal.md](https://github.com/Skyline-Gazer/Suntory/blob/c85992d3c5769a13de42dd68e141be72974fad22/docs/audit/wp-simplify-decouple-ci-2026-12/revision-1/openspec/changes/simplify-decouple-ci/proposal.md) | `85d495555877e3acaedfd1dff0ee84963e075f26086c3d86dd61067f5a921bfb` |
| [c85992d3c5769a13de42dd68e141be72974fad22:docs/audit/wp-simplify-decouple-ci-2026-12/revision-1/openspec/changes/simplify-decouple-ci/specs/ci-qualification/spec.md](https://github.com/Skyline-Gazer/Suntory/blob/c85992d3c5769a13de42dd68e141be72974fad22/docs/audit/wp-simplify-decouple-ci-2026-12/revision-1/openspec/changes/simplify-decouple-ci/specs/ci-qualification/spec.md) | `4d7335acdfe753de22ac7d100ca1bd5fa86efbd3df7e72f19918c5f1c4fe9744` |
| [c85992d3c5769a13de42dd68e141be72974fad22:docs/audit/wp-simplify-decouple-ci-2026-12/revision-1/openspec/changes/simplify-decouple-ci/specs/node-runtime-compatibility/spec.md](https://github.com/Skyline-Gazer/Suntory/blob/c85992d3c5769a13de42dd68e141be72974fad22/docs/audit/wp-simplify-decouple-ci-2026-12/revision-1/openspec/changes/simplify-decouple-ci/specs/node-runtime-compatibility/spec.md) | `987b95143effa30fd04540e69945ab6ea72493f2f495fb42c2a8c80f4c0c6393` |
| [c85992d3c5769a13de42dd68e141be72974fad22:docs/audit/wp-simplify-decouple-ci-2026-12/revision-1/openspec/changes/simplify-decouple-ci/tasks.md](https://github.com/Skyline-Gazer/Suntory/blob/c85992d3c5769a13de42dd68e141be72974fad22/docs/audit/wp-simplify-decouple-ci-2026-12/revision-1/openspec/changes/simplify-decouple-ci/tasks.md) | `140c76dab7cd95dcfe0a7eeed0c68f35558f6834d3dd9351b41818a729440b93` |

### Node 24 controls for PRs 160 and 161 — 2026-12-15

- [50b7c61ee0955501f31d92c5061a0f2e5665eb34:docs/audit/node24-negative-controls-2026-12-15/receipts.json](https://github.com/Skyline-Gazer/Suntory/blob/50b7c61ee0955501f31d92c5061a0f2e5665eb34/docs/audit/node24-negative-controls-2026-12-15/receipts.json) — SHA-256 `dad88d8ea6118c4f30ad38df00a4a5e9952c9ef80fc453172da45b37ec2ea3a0`

### bounded branch cleanup and PR receipts — 2026-12-15

- [f28eaec3864a3954710cfddc63df87e7a7e37c2f:docs/audit/branch-cleanup-2026-12-15/open.json](https://github.com/Skyline-Gazer/Suntory/blob/f28eaec3864a3954710cfddc63df87e7a7e37c2f/docs/audit/branch-cleanup-2026-12-15/open.json) — SHA-256 `1c89926e949f6a2d78604e596cc4b5c583a28b2efa7f7d9c2d090a762e82180d`
- [f28eaec3864a3954710cfddc63df87e7a7e37c2f:docs/audit/branch-cleanup-2026-12-15/pr163.json](https://github.com/Skyline-Gazer/Suntory/blob/f28eaec3864a3954710cfddc63df87e7a7e37c2f/docs/audit/branch-cleanup-2026-12-15/pr163.json) — SHA-256 `5ea0ccbae6757aa5c850babc7d4a0b06e5b95087523b308a45c04838aa51be5f`
- [f28eaec3864a3954710cfddc63df87e7a7e37c2f:docs/audit/branch-cleanup-2026-12-15/pr164.json](https://github.com/Skyline-Gazer/Suntory/blob/f28eaec3864a3954710cfddc63df87e7a7e37c2f/docs/audit/branch-cleanup-2026-12-15/pr164.json) — SHA-256 `a884f42deea6bacf61a2517dc852b5d9b2364a874ea15027afbf7d8a4e92fb9c`
- [f28eaec3864a3954710cfddc63df87e7a7e37c2f:docs/audit/branch-cleanup-2026-12-15/report.md](https://github.com/Skyline-Gazer/Suntory/blob/f28eaec3864a3954710cfddc63df87e7a7e37c2f/docs/audit/branch-cleanup-2026-12-15/report.md) — SHA-256 `0b7bd4a67f3a6b70ca5ce77022f720996594053a8daa904632a6bbfb7b3d02bb`

### simplify-decouple-ci revision 2 and independent review — 2026-12-15

- [755aaee4067fb273c3acb9a7dea141a7165fa9a3:docs/audit/wp-simplify-decouple-ci-2026-12/revision-2/finding-map.md](https://github.com/Skyline-Gazer/Suntory/blob/755aaee4067fb273c3acb9a7dea141a7165fa9a3/docs/audit/wp-simplify-decouple-ci-2026-12/revision-2/finding-map.md) — SHA-256 `676cad628a83d4edad7bc0e11eb91e3c10150c087faf5875571bee87f0a2e07f`
- [755aaee4067fb273c3acb9a7dea141a7165fa9a3:docs/audit/wp-simplify-decouple-ci-2026-12/revision-2/independent-contract-review.md](https://github.com/Skyline-Gazer/Suntory/blob/755aaee4067fb273c3acb9a7dea141a7165fa9a3/docs/audit/wp-simplify-decouple-ci-2026-12/revision-2/independent-contract-review.md) — SHA-256 `3dbf0e6a845d78c0ace162de912b27f89919b0216c74f18e929e2597fc38d741`
- [755aaee4067fb273c3acb9a7dea141a7165fa9a3:docs/audit/wp-simplify-decouple-ci-2026-12/revision-2/openspec/changes/simplify-decouple-ci/.openspec.yaml](https://github.com/Skyline-Gazer/Suntory/blob/755aaee4067fb273c3acb9a7dea141a7165fa9a3/docs/audit/wp-simplify-decouple-ci-2026-12/revision-2/openspec/changes/simplify-decouple-ci/.openspec.yaml) — SHA-256 `5c00dcd8a89b3f105c0b1c4fc480ea45c421f18c75618b11d1458ea2b5d6a939`
- [755aaee4067fb273c3acb9a7dea141a7165fa9a3:docs/audit/wp-simplify-decouple-ci-2026-12/revision-2/openspec/changes/simplify-decouple-ci/design.md](https://github.com/Skyline-Gazer/Suntory/blob/755aaee4067fb273c3acb9a7dea141a7165fa9a3/docs/audit/wp-simplify-decouple-ci-2026-12/revision-2/openspec/changes/simplify-decouple-ci/design.md) — SHA-256 `1952c6efddd1dbc30d0831d3bff72b49ba32fc90d8585e7a58694676abf4ac2a`
- [755aaee4067fb273c3acb9a7dea141a7165fa9a3:docs/audit/wp-simplify-decouple-ci-2026-12/revision-2/openspec/changes/simplify-decouple-ci/proposal.md](https://github.com/Skyline-Gazer/Suntory/blob/755aaee4067fb273c3acb9a7dea141a7165fa9a3/docs/audit/wp-simplify-decouple-ci-2026-12/revision-2/openspec/changes/simplify-decouple-ci/proposal.md) — SHA-256 `4af4b63b46bf4eeebb6de9aaeb03fb3ab8771ae69eca6a03c471726c3fe4cacf`
- [755aaee4067fb273c3acb9a7dea141a7165fa9a3:docs/audit/wp-simplify-decouple-ci-2026-12/revision-2/openspec/changes/simplify-decouple-ci/specs/ci-qualification/spec.md](https://github.com/Skyline-Gazer/Suntory/blob/755aaee4067fb273c3acb9a7dea141a7165fa9a3/docs/audit/wp-simplify-decouple-ci-2026-12/revision-2/openspec/changes/simplify-decouple-ci/specs/ci-qualification/spec.md) — SHA-256 `e1f7f0c3868bbab8c3bdf98c8968592464111f26ae217cc7042fbf00f71957c3`
- [755aaee4067fb273c3acb9a7dea141a7165fa9a3:docs/audit/wp-simplify-decouple-ci-2026-12/revision-2/openspec/changes/simplify-decouple-ci/specs/node-runtime-compatibility/spec.md](https://github.com/Skyline-Gazer/Suntory/blob/755aaee4067fb273c3acb9a7dea141a7165fa9a3/docs/audit/wp-simplify-decouple-ci-2026-12/revision-2/openspec/changes/simplify-decouple-ci/specs/node-runtime-compatibility/spec.md) — SHA-256 `161d24fa4b1cf05953990df47f7a0c700b56d23ecb42d3ca62ee1982ec6908fc`
- [755aaee4067fb273c3acb9a7dea141a7165fa9a3:docs/audit/wp-simplify-decouple-ci-2026-12/revision-2/openspec/changes/simplify-decouple-ci/tasks.md](https://github.com/Skyline-Gazer/Suntory/blob/755aaee4067fb273c3acb9a7dea141a7165fa9a3/docs/audit/wp-simplify-decouple-ci-2026-12/revision-2/openspec/changes/simplify-decouple-ci/tasks.md) — SHA-256 `29cd1e70a76df2a1710b3766977c7a9fcc394621e540de478f30fff250ce6a43`
- [755aaee4067fb273c3acb9a7dea141a7165fa9a3:docs/audit/wp-simplify-decouple-ci-2026-12/revision-2/review-history/draft-review.md](https://github.com/Skyline-Gazer/Suntory/blob/755aaee4067fb273c3acb9a7dea141a7165fa9a3/docs/audit/wp-simplify-decouple-ci-2026-12/revision-2/review-history/draft-review.md) — SHA-256 `8117c79371a49475b5ab23f3daf9d5b873b1ebbf7bbcafb2c7d73a56dd4f9e2f`
- [755aaee4067fb273c3acb9a7dea141a7165fa9a3:docs/audit/wp-simplify-decouple-ci-2026-12/revision-2/review-history/draft.patch](https://github.com/Skyline-Gazer/Suntory/blob/755aaee4067fb273c3acb9a7dea141a7165fa9a3/docs/audit/wp-simplify-decouple-ci-2026-12/revision-2/review-history/draft.patch) — SHA-256 `05e03ab07109df1f542e257f59f202cf6e8e8515a972ffa70cc0667602fc9a24`

### conditional Apply evidence and prospective amendments for issue 154 — 2026-12-15

- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/actions.json](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/actions.json) — SHA-256 `e8395fe76f91fae7ab38b28d811166a127d99b254d89f15981745e72ef4a0d89`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/actors-28763396.json](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/actors-28763396.json) — SHA-256 `2812b05231adb92ad0d8422c8f36cf14bf970810d31429853545e5e86eaadf8f`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/actors-28984153.json](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/actors-28984153.json) — SHA-256 `6b30f41fac6bdbafb0d2f03e497a147e3928c6f910ef37644bc9447bc0704675`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/amendment-review.md](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/amendment-review.md) — SHA-256 `23bc52bea3a0abeec6729685d44f3fc13c85737c9b1c2ad40fe80522c2ea0089`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/amendments.sha256](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/amendments.sha256) — SHA-256 `967f2291a97b23b47550c54d1ab8a2012f5bb99a9bdb331f088d35536ff5d987`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/appointments.json](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/appointments.json) — SHA-256 `2ceaf69481b2eb6d61138df133e679f7371a8ca2555e88b7c21bab907a765867`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/approved-native.sha256](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/approved-native.sha256) — SHA-256 `639852efc4760c6ac296b1608521caa2e09f1a80b62bc4f9530c1acf56676a79`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/browser-results.json](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/browser-results.json) — SHA-256 `2f2efd3e37e7ae4c2d9d69597abd11f6c1087b8df8c7ca8926e18b07c7e9fdd4`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/cache-warning.txt](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/cache-warning.txt) — SHA-256 `0e45e8981b0873376cf496993a24163d76837d884bd3cb6093395112e6479870`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/cache.json](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/cache.json) — SHA-256 `4a30adcf9982afe8bf537e035f7e52d7174608b78b98b8e220ae1120daff64a4`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/contract-inputs.sha256](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/contract-inputs.sha256) — SHA-256 `fb49d445c9e859ba8405bdb6707b37d16fb0543cfbf039062030cbf48f49dc52`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/contract-map.md](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/contract-map.md) — SHA-256 `c7b234d7f76e04958b3869701671e4c48174c71f843c0a289c8697854ea83ac6`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/decision.md](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/decision.md) — SHA-256 `7be62920cc62539c40f8e70cece1e179ac7476684868469a77e0904179a314db`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/default.list](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/default.list) — SHA-256 `93a5ad825dbe6603c070b64ff41680634593e19be23f07a6bb24786f4f00e365`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/dev-branch.json](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/dev-branch.json) — SHA-256 `b5900600604f84283e9f908be476c8f04c82bff76b0de7ede363f78913e4a774`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/dev-rules.json](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/dev-rules.json) — SHA-256 `3d19a61757a68b4c05a358cc130698c18990546b1d7ba93e93857c91be67fe1d`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/docs/wp-l5-dep-compat-contract-delta-v3.1.md](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/docs/wp-l5-dep-compat-contract-delta-v3.1.md) — SHA-256 `d7a793ed98c8528dcac73e54f3af14cdd5b919fdbf3c47a5d2153e054b17dd80`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/docs/wp-l5-r8-contract-delta-v1.6.md](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/docs/wp-l5-r8-contract-delta-v1.6.md) — SHA-256 `ef1d4772dea71505e6718bed268b390490ace3541fe0cddbc165a5668170da4e`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/docs/wp-l5-r9-contract-delta-v1.3.md](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/docs/wp-l5-r9-contract-delta-v1.3.md) — SHA-256 `8af9b4e6faaf2d77b40ae6ac06c416b333b6ca382584cac5acc43b51a2b1d34c`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/final-focused-review.md](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/final-focused-review.md) — SHA-256 `d4284befef02bf69d5230d48982e09ee4e6d24610c7ecd4d1149b35d32d3b8df`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/font-comparison.json](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/font-comparison.json) — SHA-256 `81cc97eda56aa2723cd89f5c4df902bb57b6a95d8aa0f0294149e15d063ac622`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/font-inventory.json](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/font-inventory.json) — SHA-256 `1915914f4c70954128cf8dfd38398e319e65865dc70bce95c5185d34093907b2`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/font-matched.json](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/font-matched.json) — SHA-256 `9463cf7d016dac70e3731ca21b2f37f342ce5a49f91cd1e49428a7897dce6a49`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/font-output.json](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/font-output.json) — SHA-256 `e53cdc15fee4e5433c5bc57272759b4316beeaccbd86db9267637cb774a5f519`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/font-probes.txt](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/font-probes.txt) — SHA-256 `300812ec429a65426ea9a49cddb18d17675327c1947fe5ffd763b04ce6300c5e`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/font-raw.json](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/font-raw.json) — SHA-256 `617260923a3933d8e12cff69c03c2293fa54caec9a99a40a4a300aac3681a2b8`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/inter.json](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/inter.json) — SHA-256 `91c900ae91d06b6f209193cee2af788a808ff354906f08d5fa6619fd5d4dea2d`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/jetbrains-mono.json](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/jetbrains-mono.json) — SHA-256 `7887ca87975bdf54bd35f6cb96fbe604b59e228452bee8edcb6532a18de997f1`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/local-commits.txt](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/local-commits.txt) — SHA-256 `0c7154c41e95f739de9e8c81b9639d804b8dd4519edbb498756f1825325fe05c`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/local-inputs.sha256](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/local-inputs.sha256) — SHA-256 `3ddb17cb611157905d3f0b5ae220a53269df4a8c40cd7357cfe684044f1dbb81`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/local-review.md](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/local-review.md) — SHA-256 `50ed23fc3fe3465e8abd354515753dd04cc37e3f84da63d90920ed11b2f9bb3f`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/main-branch.json](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/main-branch.json) — SHA-256 `6c2c7b93a32feccffa52d37ee5d8589b745cc63caf647165765cfbf9ab917b80`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/main-rules.json](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/main-rules.json) — SHA-256 `1395407597f320608bf0b937fbff7b096d413baa0c7b67c965333aa7f178e263`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/parity-config.sha256](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/parity-config.sha256) — SHA-256 `39e31fc9648318684f2ab167884dee1bd003d29c98ef2c52ad293aba45cef8aa`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/predecessors.sha256](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/predecessors.sha256) — SHA-256 `46007b495a6a17ba225d872498d37f44b032b3a8b128df8761296d1605cede3f`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/preliminary-gate-assessment.md](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/preliminary-gate-assessment.md) — SHA-256 `9507845ebac3e1c18fbf1b97467f0bd6059ca92c49466f8ae70cfee0ec4b7b81`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/prose-output.json](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/prose-output.json) — SHA-256 `86ed2160a060e7e554abc633fb0b8290a834787542e6d96b3d975fbb8f759e1c`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/provenance-negative.txt](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/provenance-negative.txt) — SHA-256 `86e75e9d2e7842b6ecdb59cc05692becfbccd9117af9ddf6db4373dea6cf0e8e`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/provenance-positive.txt](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/provenance-positive.txt) — SHA-256 `5d30336e752c22456f1735ea517428634d96a2cf4fff110e3a073a88baa4f715`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/r12.list](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/r12.list) — SHA-256 `1e2d4f7bb4e7b315de470e6043e55e3ddab7733f084cc1c49b3c7eae2ddeacdb`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/r8-playwright.config.mjs.list](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/r8-playwright.config.mjs.list) — SHA-256 `f27c6e2f201a5144beea3754a8586f8cab8abd2c0e38e8dd1630dde36eaf8468`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/repository.json](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/repository.json) — SHA-256 `c5a8b3bd65b12f310d3c62d2450cb3d7a7d5110503925a18f9a37c1e63739a81`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/review-history/initial-local-review.md](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/review-history/initial-local-review.md) — SHA-256 `b7a37283dfa56de61dc16eb2e2a431d4bc2fec12d35b5972ba1c40a58ece5489`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/review-history/initial-review.md](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/review-history/initial-review.md) — SHA-256 `22f024d437d802b41174034d37c2e8d1971808573739ee103510219b4f936d01`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/review-history/wp-l5-r8-contract-delta-v1.6.md](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/review-history/wp-l5-r8-contract-delta-v1.6.md) — SHA-256 `586cd61745a45b05fe34c3318861f04469ed1acfb70a590e41940bed0c36cd6c`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/routing-sample.json](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/routing-sample.json) — SHA-256 `c04242acc43413b5842e8f98619abb3a08b96c0092250dd8b993b0de748da2f6`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/rulesets.json](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/rulesets.json) — SHA-256 `aeef2b5caf88004a959ab7a4b90654d67d9b57d3a1a1ba813c9cb7eebc0e2d18`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/screenshots/before1440.png](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/screenshots/before1440.png) — SHA-256 `9dcc06fd2189647524c5e02a3bb80436653b341b2e214ebb8a648719c55fe2a0`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/screenshots/before390.png](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/screenshots/before390.png) — SHA-256 `f7c37f152b4bb7b367ba3ffe221684f1ea02e326027655d88a447c90a3172cd4`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/screenshots/fixture1440.png](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/screenshots/fixture1440.png) — SHA-256 `81edd3f1bd38f5dc389d254f63b4263433ae80bd3eb027c4534e18a30f3093a7`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/screenshots/fixture390.png](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/screenshots/fixture390.png) — SHA-256 `51e0edc3daaac589936306590571e000ef459987a74de37ce17e7acb76bca3ac`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/test-receipts.txt](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/test-receipts.txt) — SHA-256 `e3cfbc800bd3641d7623c592b4dc18ecbf46629fc0da9961b59b989408b5336c`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/union.list](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/union.list) — SHA-256 `561e7a2e846a2b27a09e90c45b6f8bed7d63424c368b229b13f178110ce69000`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/verification.md](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/verification.md) — SHA-256 `e983293d28c94d5f8e7edda460eda0fd7b6d03dd8cbe5a52ddc2a2a3b6759f3f`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/wp-l5-i4c.playwright.config.ts.list](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/wp-l5-i4c.playwright.config.ts.list) — SHA-256 `741329f02deedaba778a009d8702bed3090be9a803b36e0816020e788bc62cb3`
- [95833755181f9b02902592523b7da69cb5254d51:docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/zen-maru-gothic.json](https://github.com/Skyline-Gazer/Suntory/blob/95833755181f9b02902592523b7da69cb5254d51/docs/audit/wp-simplify-decouple-ci-2026-12/apply-1/zen-maru-gothic.json) — SHA-256 `fab6759f683bd64ffc5a93fa61d1f203a5f89d5d23520058588c604ad0d7ac70`
