# B2-W0-ERRATA — Round 2 Frozen Contract Pack & Authoritative Errata (Epoch 3, final N7 attempt)

- **Work package**: `B2-W0-ERRATA` (Wave W0 / track governance / COORD / TIER_2_CRITICAL)
- **Attempt branch (epoch 3)**: `attempt/b2-w0-errata/e3-0076a2d5` — fence_epoch=3, lease `lease-b2-w0-errata-e3-0076a2d5`, run `01a23a32-83fa-754a-999c-85d0b9a9cf87`; owned paths `dispatch/**` only; base = frozen planning baseline `84e06ad5`
- **Prior attempts preserved read-only**: epoch 1 `attempt/b2-w0-errata/e1764728000-0076a2d5` @ `053d38e6`, epoch 2 `attempt/b2-w0-errata/e2-0076a2d5` @ `4567aafd` — READ_ONLY_FORENSIC_AUDIT; `superseded_epochs: [1, 2]`; this is the final allowed attempt (`recovery_attempt_count = max_recovery_attempts = 2`) before `Recovery State = EXHAUSTED`
- **Planning baseline**: `research/round2-neon-planning-closeout@84e06ad5cce7da3546ef87e1f64fccbf1e654ebe` (DAG `suntory.b2-p1a.execution-dag/v2`)
- **Authorization**: Owner L1 W0 bootstrap — GH #15 comment 7350373665 (`L1_W0_BOOTSTRAP_AUTHORIZED`; L2 LOCKED) + Owner supplemental decision GH #15 comment 7367463777 (BLK-08 Gate Verdict domain)
- **Executor**: Suntory Integrator (magpie/group/free-glm). Tier 2 review handoff: Independent Planner (distinct model family) required before acceptance — see §6.

## 1. What this pack contains

| Artifact | Purpose |
|---|---|
| `contract-manifest.json` | machine-readable manifest: authority refs (expected author + marker, incl. Owner supplemental decision 7367463777), pinned commits, 24 frozen refs each with pinned expected SHA, 22 pinned blob digests, 2 pinned computed digests, `gate_verdict_domain` (E-R2-007), negative-test commands |
| `errata/ERRATA-INDEX.tsv` | versioned errata registry E-R2-001..E-R2-007 |
| `errata/blk-01-auth08-applicability-matrix.tsv` | BLK-01=A: 8 per-item AUTH-08 rows (SEC-R11-02/04/12/16, RH-33/G-P11-30, G-P11-40, G-P11-31a/b, Containment) with accurate dev@f3f1c085 PR #27 attribution (dddd2943/aa254f15/24a3dc74/552b4f23) and candidate `921d3ec1` facts |
| `errata/blk-02-feed-urn-erratum.md` | BLK-02=A v1.1: uniform `urn:post:<declaredId>:<locale>` — BCP-47 lowercase normalization, RFC 8141 uppercase pct canonical form, decoded-identity collision semantics, missing-declaredId fail-closed, rename/move/defaultLocale/site-domain invariance |
| `errata/qfixture-migration-mapping.tsv` | non-overwriting Q-FIXTURE migration mapping MIG-001..010 (incl. OUT-0412 FX-FEED-RENAME) with explicit non-overwriting execution rules for the 4 id-less positive sites |
| `errata/qsp-dual-digest-labels.tsv` | Q-SP dual-digest labels: spec_payload_digest=68eee1ec... vs file_sha256=9d8975bf... |
| `errata/blk-08-gate-verdict-erratum.md` | E-R2-007: BLK-08 `Gate Verdict` domain gains `NOT_APPLICABLE` (Owner supplemental decision; non-overwriting reconciliation of DAG state_model + governance §3.1 with §2.2) |
| `errata/icr-od-10-router-binding.tsv` + `router-binding.json` | frozen ICR-OD-10 A/B/C/D → (a)-(d) experimental router binding, machine-readable |
| `scripts/verify-digests.mjs` | fail-closed verifier: single `git ls-remote --heads` call feeding all ref comparisons, pinned-SHA equality for all 24 frozen refs, dev-ancestry AUTH-08 checks, REAL MC-11 authority verification, exact-flag negative modes with real mutations and strict exit semantics (no hardcoded FAIL lines) |
| `scripts/recompute-qsp-payload.mjs`, `scripts/recompute-qfixture-tree.mjs` | independent recompute of the two computed digests (tree recompute cleans its scratch dir in `finally`) |
| `scripts/validate-feed-urn.mjs` | BLK-02 URN validator v1.1: buildUrn/validateUrn split, decoded-key collisions, UNCONDITIONAL NSS-safe check (pct-encoding never bypasses forbidden-char rejection), import-safe, documented exit codes, 33-case selftest |
| `evidence/digest-verification.log` | verifier output: all checks OK, 0 mismatches |
| `evidence/negative-tests.log` | fail-closed negative-test evidence (real mutations, full FAIL + SUMMARY lines, no crash echoes) |
| `SHA256SUMS` | pack checksums |
| `checkpoint/suntory.checkpoint.json` | suntory.checkpoint/v2 recovery checkpoint (secret-redacted), commit_sha pinned to the pack content commit |

## 2. Owner decisions implemented

- **BLK-01=A** (C66): disposable poc.7 lineage strictly from `research/shared-poc-candidates@921d3ec1`, no dev graft; per-item AUTH-08 applicability matrix (E-R2-001).
- **BLK-02=A** (C66): uniform locale-qualified Feed URN for all locales including default; canonical BCP-47 lowercase normalization; unambiguous RFC 8141 encoding (uppercase pct canonical form); missing declaredId policy without silent fallback redefinition; decoded-identity collision rules; rename/move/defaultLocale/site-domain invariance; non-overwriting Q-FIXTURE migration mapping (E-R2-002 + E-R2-006).
- **Q-SP dual-digest labels**: both digests explicitly labeled and independently recomputed (E-R2-003).
- **shared-poc-protocol.md §6 resolution** (MC-11): protocol §6 pinned by blob digest `ccfa5cd6...`; 25-row `execution-input-contract.tsv` (pinned `3a7c3401...`) resolved per-row with real verification; missing referenced authority fails closed (E-R2-004).
- **ICR-OD-10=B router binding**: A→(a) Swup+guards, B→(b) Astro ClientRouter+adapter, C→(c) Pure MPA, D→(d) MPA+native cross-doc View Transitions; final selection OPEN (E-R2-005).
- **BLK-08 Gate Verdict domain** (Owner supplemental decision 7367463777): `NOT_APPLICABLE` added via versioned non-overwriting erratum, reconciling DAG `state_model` and governance §3.1 with §2.2; usage strictly fail-closed (E-R2-007).

## 3. Digest verification result

Every cited digest was independently recomputed against remote git objects
(single `git ls-remote --heads origin` call + `git cat-file blob`), zero
mismatches: all 12 branch-head pins, all 24 frozen refs compared to pinned
expected SHAs, 22 blob pins, 4 dev-ancestry AUTH-08 commits, and both
computed digests (Q-SP fixture-spec payload `68eee1ec...`; Q-FIXTURE fixture
tree `3caa8c1e...`). Full log: `evidence/digest-verification.log`.

## 4. Negative tests (real mutations, all fail-closed via real detection)

1. `--negative-mutation`: genuine single-byte mutation of fetched `poc.5.tgz`
   bytes; the ordinary pin comparator fails (exit 1).
2. `--negative-frozen-ref`: expected SHA of `Q-FIXTURE@0e108359` mutated in a
   manifest copy; real ls-remote comparison detects the drift (exit 1).
3. `--negative-missing-authority`: pinned protocol §6 source blob removed from
   a manifest copy; MC-11 verification fails explicitly (exit 1).
4. `--negative-strip-section6`: `## 6. Gate definitions` stripped from the
   pinned protocol content; the §6 parse fails explicitly (exit 1).
5. Feed URN: missing declaredId (exit 2), unescaped `:` (exit 3), emitted
   non-canonical locale (exit 4), decoded pct-encoding collisions (exit 5),
   pct-encoding never bypasses forbidden-char rejection (`a/b%3Ac`, spaces,
   `?+r=1`, `#bar` all rejected exit 3).
   Exit semantics: strictly `failures > 0 → 1` from real detection; a negative
   mode that detects nothing exits 2; unknown flags exit 2 with usage.

## 5. Checkpoint

`checkpoint/suntory.checkpoint.json` (suntory.checkpoint/v2) records fence
state (epoch 3, superseded_epochs [1, 2], both prior attempts preserved
read-only) and pins `last_verified_checkpoint.commit_sha` to the pack content
commit on this branch. The dispatch branch push is the single-authorized-
promotion step of this attempt.

## 6. Review handoff (TIER_2_CRITICAL / N5 fail-closed)

Executor = Suntory Integrator (magpie/group/free-glm). The independent Tier 2
reviewer must be a distinct effective model family + provider with distinct
author identity and an independent clean-scratch evidence path re-running
`scripts/verify-digests.mjs` and `scripts/validate-feed-urn.mjs --selftest`.
The Suntory Reviewer seat (same magpie/group/free-glm family as the executor
Suntory Integrator) is NOT qualified; the review is handed to Suntory
Independent Planner (gemini-4-neon-xhigh), which per Owner instruction holds
explicit status-transition authority on this issue for this package
(PASS→done, FAIL→blocked). This pack is NOT accepted until that independent
review passes. If it fails, Recovery State = EXHAUSTED per N7 budget.
