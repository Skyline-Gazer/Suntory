# B2-W0-ERRATA — Round 2 Frozen Contract Pack & Authoritative Errata (Epoch 2)

- **Work package**: `B2-W0-ERRATA` (Wave W0 / track governance / COORD / TIER_2_CRITICAL)
- **Attempt branch (epoch 2)**: `attempt/b2-w0-errata/e2-0076a2d5` — fence_epoch=2, lease `lease-b2-w0-errata-e2-0076a2d5`, run `01a239c7-afd6-76f1-9d67-03c5e4cc7a92`; owned paths `dispatch/**` only; base = frozen planning baseline `84e06ad5`
- **Epoch 1 branch preserved**: `attempt/b2-w0-errata/e1764728000-0076a2d5` @ `053d38e6` — READ_ONLY_FORENSIC_AUDIT, untouched; superseded by this epoch per N7 §6.2
- **Planning baseline**: `research/round2-neon-planning-closeout@84e06ad5cce7da3546ef87e1f64fccbf1e654ebe` (DAG `suntory.b2-p1a.execution-dag/v2`)
- **Authorization**: Owner L1 W0 bootstrap — GH #15 comment 7350373665 (`L1_W0_BOOTSTRAP_AUTHORIZED`; L2 LOCKED)
- **Executor**: Suntory Integrator (magpie/group/free-glm). Tier 2 review handoff: Independent Planner (distinct model family) required before acceptance — see §6.

## 1. What this pack contains

| Artifact | Purpose |
|---|---|
| `contract-manifest.json` | machine-readable manifest: authority refs (with expected author + marker), pinned commits (incl. epoch-1 omitted refs: `research/round2-neon-planning`, round-1 closeout, `review/round2-p1-final`, `c3-router-compare`), 24 frozen refs each with pinned expected SHA, 21 pinned blob digests (adds `execution-input-contract.tsv`, candidate `identity.js`), 2 pinned computed digests, negative-test commands |
| `errata/ERRATA-INDEX.tsv` | versioned errata registry E-R2-001..E-R2-006 (v1.1) |
| `errata/blk-01-auth08-applicability-matrix.tsv` | BLK-01=A: per-item AUTH-08 matrix with accurate dev@f3f1c085 PR #27 attribution (dddd2943/aa254f15/24a3dc74/552b4f23) and candidate `921d3ec1` facts (private:true + files present; publishConfig.access=public still present; RH-33/G-P11-30 modules absent) |
| `errata/blk-02-feed-urn-erratum.md` | BLK-02=A v1.1: uniform `urn:post:<declaredId>:<locale>` — BCP-47 lowercase normalization, RFC 8141 uppercase pct canonical form, decoded-identity collision semantics, missing-declaredId fail-closed, rename/move/defaultLocale/site-domain invariance |
| `errata/qfixture-migration-mapping.tsv` | non-overwriting Q-FIXTURE migration mapping MIG-001..009 with the actual outcome IDs (OUT-0339/0341/0389/0390/0408..0414/0421), fixtures (FX-FEED-*, SITE-FEED-MIGRATION), poc.5 `urn:suntory:post` form, and explicit fail-closed adjudication for the 4 id-less positive sites |
| `errata/qsp-dual-digest-labels.tsv` | Q-SP dual-digest labels: spec_payload_digest=68eee1ec... vs file_sha256=9d8975bf... |
| `errata/icr-od-10-router-binding.tsv` + `router-binding.json` | frozen ICR-OD-10 A/B/C/D → (a)-(d) experimental router binding, machine-readable |
| `scripts/verify-digests.mjs` | fail-closed verifier: real ls-remote frozen-ref comparison against pinned SHAs, dev-ancestry check of the AUTH-08 commits, REAL MC-11 authority verification (GitHub comment author+marker, protocol §6 SP-01..SP-12 parse, 25-row execution-input-contract citation resolution); negative modes perform real mutations and are dispatched only on exact flags |
| `scripts/recompute-qsp-payload.mjs`, `scripts/recompute-qfixture-tree.mjs` | independent recompute of the two computed digests (tree recompute cleans its scratch dir in `finally`) |
| `scripts/validate-feed-urn.mjs` | BLK-02 URN validator v1.1: buildUrn (raw-input normalization) vs validateUrn (strict emitted-URN), decoded-key collisions, import-safe (ESM main-module guard), documented exit codes |
| `evidence/digest-verification.log` | verifier output: all checks OK, 0 mismatches |
| `evidence/negative-tests.log` | fail-closed negative-test evidence (real mutations) |
| `SHA256SUMS` | pack checksums |
| `checkpoint/suntory.checkpoint.json` | suntory.checkpoint/v2 recovery checkpoint (secret-redacted), commit_sha pinned to the pack content commit |

## 2. Owner decisions implemented

- **BLK-01=A** (C66): disposable poc.7 lineage strictly from `research/shared-poc-candidates@921d3ec1`, no dev graft; per-item AUTH-08 applicability matrix (E-R2-001).
- **BLK-02=A** (C66): uniform locale-qualified Feed URN for all locales including default; canonical BCP-47 lowercase normalization; unambiguous RFC 8141 encoding (uppercase pct canonical form); missing declaredId policy without silent fallback redefinition; decoded-identity collision rules; rename/move/defaultLocale/site-domain invariance; non-overwriting Q-FIXTURE migration mapping (E-R2-002 + E-R2-006).
- **Q-SP dual-digest labels**: both digests explicitly labeled and independently recomputed (E-R2-003).
- **shared-poc-protocol.md §6 resolution** (MC-11 reference integrity): protocol §6 pinned by blob digest `ccfa5cd6...`; the 25-row `execution-input-contract.tsv` (pinned `3a7c3401...`) resolves per-row against §6 gate sections, verified by the verifier — no mocks; a missing referenced authority section fails closed (E-R2-004).
- **ICR-OD-10=B router binding**: A→(a) Swup+guards, B→(b) Astro ClientRouter+adapter, C→(c) Pure MPA, D→(d) MPA+native cross-doc View Transitions; final selection OPEN (GATE-OWNER-ICR-OD-10-RULING, L4) (E-R2-005).

## 3. Digest verification result

Every cited digest was independently recomputed against remote git objects
(`git ls-remote` + `git cat-file blob` from the fetched origin refs), zero
mismatches: all branch-head pins, 21 blob pins, and both computed digests
(Q-SP fixture-spec payload `68eee1ec...` re-run through the pinned scanner
`fixtureSpecDigest()`; Q-FIXTURE fixture tree `3caa8c1e...` reproduced by
regenerating the synthetic fixture tree and re-hashing per the validator
algorithm). All 24 frozen refs are compared against pinned expected SHAs —
mutation of any of them fails closed. Full log:
`evidence/digest-verification.log`.

## 4. Negative tests (real mutations, all fail-closed, exit ≠ 0)

1. `--negative-mutation`: genuine single-byte mutation of fetched `poc.5.tgz`
   bytes; the comparator detects the mismatch (exit 1).
2. `--negative-frozen-ref`: expected SHA of `Q-FIXTURE@0e108359` mutated in a
   manifest copy; the real ls-remote comparison detects the drift (exit 1).
3. `--negative-missing-authority`: pinned protocol §6 source blob removed
   from a manifest copy; MC-11 verification fails explicitly — no silent
   fallback (exit 1).
4. Feed URN: missing declaredId (exit 2), unescaped `:` (exit 3), emitted
   non-canonical locale (exit 4), decoded pct-encoding collisions (exit 5).

## 5. Checkpoint

`checkpoint/suntory.checkpoint.json` (suntory.checkpoint/v2) records fence
state (epoch 2, superseded_epochs [1], prior attempt preserved read-only)
and pins `last_verified_checkpoint.commit_sha` to the pack content commit on
this branch. The dispatch branch push is the single-authorized-promotion
step of this attempt.

## 6. Review handoff (TIER_2_CRITICAL / N5 fail-closed)

Executor = Suntory Integrator (magpie/group/free-glm). The independent Tier 2
reviewer must be a distinct effective model family + provider with distinct
author identity and an independent clean-scratch evidence path re-running
`scripts/verify-digests.mjs` and `scripts/validate-feed-urn.mjs --selftest`.
The Suntory Reviewer seat (same magpie/group/free-glm family as the executor
Suntory Integrator) is NOT qualified; the review is handed to Suntory
Independent Planner (gemini-4-neon-xhigh). This pack is NOT accepted until
that independent review passes.
