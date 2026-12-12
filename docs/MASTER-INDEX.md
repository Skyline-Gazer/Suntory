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
| Product `dev` tip | `c8b3c13495d969da621df49d4135c0ec080cb7b3` | Implementation / docs on product branch |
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
| L5 packaging | 1 + 1 | `WP-L5-PKG` + `GATE-L5-PKG` — **IN_PROGRESS** (gate `PASS` recorded; PR #127 on HOLD) |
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
| `WP-L5-PKG` | `GATE-L5-PKG` | `IN_PROGRESS` | Candidate `7b216e8a431c7d76054b84134e8e5c3474acc5ff` (tree `6d1c8ecfcc19b1afa012ce2547964feed3d7faa5`). Remediation receipt `46ef6da8403382dfcbf6a96e548b43c69a93b2cb:docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-remediation-2026-12-12-r4.json` (SHA-256 `a3a28f8e536276f1f413426485c06c8f253062e9258bf4e9a6669349b3ab25db`). Contract delta r2 `46ef6da84:docs/audit/wp-l5-pkg-2026-12/contract/wp-l5-pkg-contract-delta-r2-2026-12-12.md` (SHA-256 `883ba11c691a29670e9f7b57e8622695645a12ad96f2b99000fbe5060f0099c3`). Owner decision `46ef6da84:docs/audit/wp-l5-pkg-2026-12/dispatch/wp-l5-pkg-owner-decision-r4-2026-12-12.md`. |
| `GATE-L5-PKG` | — | `IN_PROGRESS` | Independent r4 **PASS** (14/14 amended predicates) at `7b216e8a431c7d76054b84134e8e5c3474acc5ff`. Receipt `46ef6da8403382dfcbf6a96e548b43c69a93b2cb:docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-gate-receipt-2026-12-12-r4.json` (SHA-256 `a477dd6965cb7c09df904113a39960e7c5d73f327157f7b82a1d9d8d351f566e`). Summary `46ef6da84:docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-gate-summary-2026-12-12-r4.md`. |

R3 PASSed at `05396d4` (historical; not inherited). The Owner then amended scope to remove the article `private` status and `devPrivatePreview` and to correct three attachment defects, expressed as contract delta r2 and committed in the candidate tree. R4 delivered `7b216e8a4`; the independent gate PASSed 14/14 amended predicates with required CI green at that commit. Remediation and gate execution runtime switched to Cursor + composer-2.5 by Owner instruction. PR #127 remains open and on HOLD. PASS does not confer merge authority; integration, publication, deployment and Stage-2 admission remain Owner-reserved.

Earlier history: independent review found two blocking E5 containment defects at 19793cd0a; r2 gate FAIL on P-04, P-12 and P-13 at `d50d7d1`; r3 fixed those defects and PASSed at `05396d4` before the scope amendment.

- The frozen contract at `1441b5bd49c39d43945fd05ecfd75326422d7fb3:docs/audit/wp-l5-pkg-2026-12/contract/wp-l5-pkg-cbe-contract.md` retains SHA-256 `9cdb3fae69c770c370eace6927fa23b7dfe381975ad3659c47b526ffae33d418`. The baseline is `9c37b6258ca350638e06474e722e28f36b4157af`.
- The historical PASS receipt at `1441b5bd49c39d43945fd05ecfd75326422d7fb3:docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-gate-receipt-2026-12-12.json` retains SHA-256 `807f1c51501f14646cce39c9339dd2e2304312947b454be0497fa867a0ffa2b5`. The original attempt tag still pins the superseded candidate.
- The review at `fbe5a23f93b888e88cfff78b554ac57855116c45:docs/audit/wp-l5-pkg-2026-12/verification/wp-l5-pkg-independent-review-verification-2026-12-12.json` documented a public-bundle symlink leak and recursion into protected nested bundles. The r2 candidate was `d50d7d117134b009dbb7ffde95f8ee243f136fa6`.
- The r3 summary at `ecbb1a95f17817b3c74798339528d63a692c2efa:docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-gate-summary-2026-12-12-r3.md` records predicate results and limitations. The gate verified 301 members of `suntory-theme-6.17.0.tgz` (SHA-256 `ec5be19c5aeee2a406ec0d699bc3a67b30209884727035c0fc0884370802b4da`). The manifest records the digests of the candidate and synthetic predecessor tarballs. Both binaries are excluded.
- The r4 summary at `46ef6da8403382dfcbf6a96e548b43c69a93b2cb:docs/audit/wp-l5-pkg-2026-12/receipts/wp-l5-pkg-gate-summary-2026-12-12-r4.md` records amended-scope predicate results. Independent gate tarball SHA-256 `854ce211f199dc3f0fc4ba4ae49c36dd58c49c68211d4f86aefaf8e161d84860` (302 members); contractor tarball SHA-256 `015fa37e85246ffc0bd3833141202d2d9c60805e2a2cfbd7d8c481f47afd7a45`. Binaries excluded; digests in `docs/_meta/manifest.json` → `pinned_commits`.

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