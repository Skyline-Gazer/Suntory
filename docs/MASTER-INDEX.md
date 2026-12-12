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
| WP-L5-PKG candidate | `19793cd0ada19a8b1e9d1aae8ef9b3fe8f618b91` | Packaging candidate on `l5-pkg` (tree `8f2cd208fe7dc60654cc6ee61c403b023862a6de`); PR #127; tag `archive/wp-l5-pkg/tip-2026-12-12` |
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
| `WP-L5-PKG` | `GATE-L5-PKG` | `IN_PROGRESS` | Candidate `19793cd0ada19a8b1e9d1aae8ef9b3fe8f618b91` (tree `8f2cd208fe7dc60654cc6ee61c403b023862a6de`), PR #127; tarball `suntory-theme-6.17.0.tgz` sha256 `5f6eb8b7171addf63bca02d9f39ea02db0b15f316eb156146793fbc7a1881528` (301 members); Contractor receipt sha256 `92069741df0b2cda2ef297ded2a0583ebee24b34a899148db3bbc2b61096cdc1` |
| `GATE-L5-PKG` | — | `IN_PROGRESS` | Independent Gate Owner verdict **PASS** (P-01…P-14) at the candidate; receipt sha256 `807f1c51501f14646cce39c9339dd2e2304312947b454be0497fa867a0ffa2b5` |

- Frozen contract sha256 `9cdb3fae69c770c370eace6927fa23b7dfe381975ad3659c47b526ffae33d418`; archived byte-identical under `docs/audit/wp-l5-pkg-2026-12/contract/`.
- Evidence archive: `docs/audit/wp-l5-pkg-2026-12/` — contract, approval record, dispatch record, receipts, and gate/contractor predicate logs. Tarballs, fixtures and `node_modules` are not archived; they are reproducible from the candidate commit.
- Status `IN_PROGRESS` is deliberate: PR #127 is on HOLD pending independent disposition of review findings and the Owner's integration decision. The recorded gate verdict is `PASS`; a gate PASS does not confer merge authority.
- Limitations recorded in the gate receipt: P-09 used a synthetic predecessor tarball; the P-14 repack reused worktree `node_modules` after `devbox-install` refused at 96% disk (digest still matched); local verification ran on Node v24.22.3 only, with PR CI green on Node 22 and 24.
- Independent review verification (2026-12-12): `verification/wp-l5-pkg-independent-review-verification-2026-12-12.json` (sha256 `7c1f9874cdac94a460bae0d09b9be7105508b3c8428a56e0b18078e5ed0a9e45` at commit `fbe5a23f93b888e88cfff78b554ac57855116c45`); 42 inline bot findings collapsed to 35; **two confirmed blocking** E5/E3–E4 containment defects at this candidate (public-bundle symlink realpath leak; nested-bundle recursion planning protected files under a public parent).
- **Blocking status:** remediation plus independent revalidation of P-12 at a **new candidate** under the same `GATE-L5-PKG` is required; the P-12 fixture set did not cover these in-content-root cases. The original gate **PASS** receipt remains preserved as historical evidence and does not establish E5 compliance or confer merge authority. Both rows remain `IN_PROGRESS`.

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