# B2-W0-ERRATA — Round 2 Frozen Contract Pack & Authoritative Errata

- **Work package**: `B2-W0-ERRATA` (Wave W0 / track governance / COORD / TIER_2_CRITICAL)
- **Attempt branch**: `attempt/b2-w0-errata/e1764728000-0076a2d5` (owned paths: `dispatch/**`)
- **Planning baseline**: `research/round2-neon-planning-closeout@84e06ad5cce7da3546ef87e1f64fccbf1e654ebe` (DAG `suntory.b2-p1a.execution-dag/v2`)
- **Authorization**: Owner L1 W0 bootstrap — GH #15 comment 7350373665 (`L1_W0_BOOTSTRAP_AUTHORIZED`; L2 LOCKED). Zero mutations to main, dev, audit-and-analysis, research/*, frozen tarballs, or Round 1 evidence branches.
- **Executor**: Suntory Integrator (magpie/group/free-glm). Tier 2 review handoff: Independent Planner (distinct model family) required before acceptance — see §6.

## 1. What this pack contains

| Artifact | Purpose |
|---|---|
| `contract-manifest.json` | machine-readable manifest: authority refs, pinned commits, 20 pinned blob digests, 2 pinned computed digests, negative-test commands, frozen-ref inventory |
| `errata/ERRATA-INDEX.tsv` | versioned errata registry E-R2-001..E-R2-006 |
| `errata/blk-01-auth08-applicability-matrix.tsv` | BLK-01=A: per-item AUTH-08 (SEC-R11-02/04/12/16 + RH-33/G-P11-30, G-P11-40, G-P11-31a/b, containment) matrix separating dev monolith fixes from suntory-theme candidate package obligations |
| `errata/blk-02-feed-urn-erratum.md` | BLK-02=A: versioned Feed URN erratum (`urn:post:<declaredId>:<locale>`) — grammar, BCP-47 lowercase normalization, RFC 8141 encoding, missing-declaredId fail-closed, collisions, rename/move invariance |
| `errata/qfixture-migration-mapping.tsv` | non-overwriting Q-FIXTURE migration mapping (MIG-001..006) |
| `errata/qsp-dual-digest-labels.tsv` | Q-SP dual-digest labels: spec_payload_digest=68eee1ec... vs file_sha256=9d8975bf... |
| `errata/icr-od-10-router-binding.tsv` + `router-binding.json` | frozen ICR-OD-10 A/B/C/D → (a)-(d) experimental router binding, machine-readable |
| `scripts/verify-digests.mjs` | fail-closed digest verifier (positive + 3 negative modes) |
| `scripts/recompute-qsp-payload.mjs`, `scripts/recompute-qfixture-tree.mjs` | independent recompute of the two computed digests |
| `scripts/validate-feed-urn.mjs` | BLK-02 URN grammar validator + self-test |
| `evidence/digest-verification.log` | verifier output: N checks, 0 mismatches |
| `evidence/negative-tests.log` | fail-closed negative-test evidence |
| `SHA256SUMS` | pack checksums |
| `checkpoint/suntory.checkpoint.json` | suntory.checkpoint/v2 recovery checkpoint (secret-redacted), written after errata generation, before dispatch push |

## 2. Owner decisions implemented

- **BLK-01=A** (C66): disposable poc.7 lineage strictly from `research/shared-poc-candidates@921d3ec1`, no dev graft; per-item AUTH-08 applicability matrix (E-R2-001).
- **BLK-02=A** (C66): uniform locale-qualified Feed URN for all locales including default; canonical BCP-47 lowercase normalization; unambiguous RFC 8141 encoding; missing declaredId policy without silent fallback redefinition; collision semantics; rename/move invariance; non-overwriting Q-FIXTURE migration mapping (E-R2-002 + E-R2-006).
- **Q-SP dual-digest labels**: both digests explicitly labeled and independently recomputed (E-R2-003).
- **shared-poc-protocol.md §6 resolution** (MC-11 reference integrity): protocol §6 gate definitions (SP-01..SP-12) pinned by blob digest `ccfa5cd6...`; every execution-input-contract citation resolves; a missing referenced authority section fails closed (E-R2-004).
- **ICR-OD-10=B router binding**: A→(a) Swup+guards, B→(b) Astro ClientRouter+adapter, C→(c) Pure MPA, D→(d) MPA+native cross-doc View Transitions; final selection OPEN (GATE-OWNER-ICR-OD-10-RULING, L4) (E-R2-005).

## 3. Digest verification result

Every cited digest was independently recomputed against remote git objects
(`git ls-remote` + `git cat-file blob` from the fetched origin refs), zero
mismatches: all branch-head pins, 20 blob pins, and both computed digests
(Q-SP fixture-spec payload `68eee1ec...` re-run through the pinned scanner
`fixtureSpecDigest()`; Q-FIXTURE fixture tree `3caa8c1e...` reproduced by
regenerating the synthetic fixture tree and re-hashing per the validator
algorithm). Full log: `evidence/digest-verification.log` (57 checks OK, 0 failed).

## 4. Negative tests (all fail-closed, exit ≠ 0)

1. Single-byte mutation of pinned blob `poc.5.tgz` → verifier FAIL (N/A control).
2. Missing referenced authority entry → explicit FAIL, no silent fallback (MC-11 control).
3. Missing declaredId / unescaped `:` in declaredId → URN validation exit 2/3, no fallback identity redefinition.
4. Simulated mutation of frozen `Q-FIXTURE@0e108359` → explicit FAIL.

## 5. Checkpoint

`checkpoint/suntory.checkpoint.json` (suntory.checkpoint/v2) records fence
state for stateless resume from this branch tip. The dispatch branch push is
the single-authorized-promotion step of this attempt.

## 6. Review handoff (TIER_2_CRITICAL / N5 fail-closed)

Executor = Integrator (magpie/group/free-glm). The independent Tier 2
reviewer must be a distinct effective model family + provider with distinct
author identity and an independent clean-scratch evidence path re-running
`scripts/verify-digests.mjs` and `scripts/validate-feed-urn.mjs --selftest`.
The Integrator seat (same free-glm family) is NOT qualified; the review is
handed to Suntory Independent Planner (gemini-4-neon-xhigh). This pack is
NOT accepted until that independent review passes.
