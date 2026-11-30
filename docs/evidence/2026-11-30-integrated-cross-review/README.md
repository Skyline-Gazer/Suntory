# Integrated Cross-Review — Evidence Bundle (2026-11-30)

Status: **REVIEW_READY**. Definition and synthesis only; no product code, no PoC execution, no deployment, no approval.

- Report: `docs/analysis/2026-11-30-integrated-cross-review.md`
- Branch base: `audit-and-analysis` @ `a1732e98a7297c2903807ccafd874421dc34fd04`
- Product baseline: `9df2a1a2ebe895c277ea267434476acff7758fd6`
- Research inputs: R1–R11 frozen SHAs recorded in `frozen-input-manifest.tsv`

## Contents

| File | Rows | Purpose |
|---|---|---|
| `frozen-input-manifest.tsv` | 22 | Every input, its ref, path, blob/SHA-256, bytes and remote readback |
| `cross-dimension-matrix.tsv` | 55 | All unique R_i × R_j combinations with status, contract, conflict, security, order, disposition |
| `native-capability-matrix.tsv` | 50 | Requirement → baseline → Astro/ecosystem → decision → evidence → gap |
| `architecture-conflict-register.tsv` | 22 | Conflicts, duplicate mechanisms, and dependencies explicitly not treated as conflicts |
| `complexity-reuse-register.tsv` | 25 | Necessity, simplest sufficient alternative, risk, disposition |
| `publication-eligibility-matrix.tsv` | 12 states × 15 surfaces | Field-level eligibility per content state |
| `publication-eligibility-trust-boundaries.tsv` | 5 | Public artifact vs private input vs decrypted DOM vs same-origin vs third-party copy |
| `integrated-decision-register.tsv` | 23 | OD-01–08 + ICR-OD-01–15 with recommendation, evidence grade, blocking and status |
| `residual-traceability.tsv` | 112 | RH-01–33, SEC-R11-01–16 (incl. sub-IDs/T1/T2), C-01–08, OD, E1–E9, B1–B8, G3-U1–U10 |
| `feature-contract-traceability.tsv` | 82 | Matrix v2 F-01–F-82 → contract section, dimension, residual, integration verdict |
| `shared-poc-protocol.md` | — | Environment, isolation, fixtures, 12 gates, prerequisites, verdict rules, no circular gates |
| `shared-poc-acceptance-matrix.tsv` | 14 | Gate summary: controls, verdict, evidence, perf, blocking, SPEC impact |
| `SHA256SUMS` | — | Integrity of every file in this directory |

## Verification

```bash
cd docs/evidence/2026-11-30-integrated-cross-review
sha256sum -c SHA256SUMS
# row counts must match the table above
wc -l *.tsv
```

Frozen input verification performed during the review:

```bash
git ls-remote https://github.com/Skyline-Gazer/Suntory \
  refs/heads/main refs/heads/audit-and-analysis 'refs/heads/research/r*'
git cat-file -t <sha>            # every frozen commit present locally
git rev-parse a1732e98:docs/analysis/2026-11-30-suntory-integrated-architecture-research-brief.md
# -> df9fcbbb7aa8383bf4ada27b5d7d2b8a3e63bcc4
```

## Evidence grades

- `VERIFIED_REMOTE`: SHA read from the remote.
- `VERIFIED_RUNTIME` / `VERIFIED_STATIC`: as reported by the frozen research; **not re-run** this round.
- `NOT_VERIFIED`: preserved as such; never upgraded.
- This round added no new runtime measurements. It verified hashes, refs, document structure and cross-document consistency only.

## What this bundle does not claim

- It does not approve any architecture, Owner Decision, Trim, adoption, packaging, publish or deployment.
- It does not close any RH, SEC, C, OD, E, B or G3-U item.
- It does not convert any NOT_VERIFIED into PASS.
- It does not execute the Shared PoC; the protocol is a definition to be run under later authorization.
- The product defects recorded (for example SEC-R11-01/13/15) remain open.
