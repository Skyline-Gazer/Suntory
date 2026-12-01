# Shared PoC Q-FIXTURE — Final Qualification Patch (2026-12-01)

- **Status: Q_FIXTURE_FINAL_QUALIFICATION_READY**
- Branch: `research/shared-poc-q-fixture`
- Reviewed HEAD / freeze target: `59b2b3a4f21391c9b34e72a5930f7995d5ade12f`
- Base: `2d3be761df75c10dbc72c2dbb0c8573941d47c70`
- Product baseline: `9df2a1a2ebe895c277ea267434476acff7758fd6`
- Binding review: Issue #15 comment `7300429958`

The fixture dataset is frozen. This patch adds only execution-input metadata,
validator controls and evidence; it does not modify `fixtures/`,
`fixture-manifest.tsv`, `expected-outcomes.tsv`, `surface-contract.tsv` or the
existing 1012 gate-outcome mappings. No candidate, SP gate, product, SPEC, Gate B
or release execution occurred.

---

## 1. Fix A — execution input contract

`execution-input-contract.tsv` records **25** rows, separately from binding
outcomes:

| Class | Rows | Meaning |
|---|---:|---|
| `MANDATORY_EXECUTION_INPUT` | 18 | required evidence-collection input |
| `RETAINED_NAVIGATION_ACCEPTANCE` | 2 | nonvacuous SP-09 retained-navigation plan on C1 |
| `CANDIDATE_PROBE_HANDOFF` | 5 | candidate probe handoff; never mandatory acceptance |

### Restored 19 previously required fixture/gate pairs

| Gate | Restored pairs |
|---|---|
| SP-02 | `FX-CFG-UNKNOWN-KEY`, `FX-CFG-BAD-YAML`, `FX-CFG-MISSING-ROOT`, `FX-CFG-EMPTY-ROOT` |
| SP-04 | `FX-TRANS-V1`, `FX-TRANS-V2`, `FX-TRANS-V3` |
| SP-06 | `FX-LANG-MULTI-PREFIX`, `FX-BASE-URLS`, `FX-TRANS-V1`, `FX-TRANS-V2`, `FX-TRANS-V3` |
| SP-07-INCR | `FX-SCALE-300`, `FX-TRANS-V1`, `FX-TRANS-V2`, `FX-TRANS-V3`, `FX-DETERMINISM` |
| SP-09 | `FX-STATE-PUBLIC`, `FX-LANG-MULTI-PREFIX` |

All 19 are absent from the 1012 derived gate-outcome map for those gates, so the
contract is not derived solely from outcomes. The validator checks this
independence and also reads the previous `gate-coverage.tsv` at
`6a946077` to ensure no prior input obligation is silently dropped.

### SP-07-INCR execution contract

- Required inputs: scale-300, trans-v1/v2/v3, determinism.
- Candidate handoff: `FX-INCREMENTAL-DEFAULT` (nine-class invalidation probe).
- Start still requires AUTH-05, SP-07-BASE acceptance, Q-FIXTURE and C1.
- ICR-OD-08 remains open; the candidate handoff is not approval.

### SP-09 execution contract

- Retained-navigation acceptance on C1:
  - `FX-STATE-PUBLIC`: 8-cycle navigation, back/forward, scroll restore,
    theme persist, focus, reduced motion, no-JS.
  - `FX-LANG-MULTI-PREFIX`: language switch, html lang/dir, cross-locale
    isolation.
- Shared consumer scaffold: `SITE-MULTI-EN-JA`.
- Candidate handoff: `FX-ROUTER-A/B/C/D`; never a minimum-PoC prerequisite.
- ICR-OD-10 remains open; C3 is not required for retained-navigation
  acceptance.

Required evidence collection does not imply approval of candidate decisions.

### Frozen dataset check

| Frozen item | SHA-256 |
|---|---|
| `fixture-manifest.tsv` | `a7ef3abc03dd17d174c23f3de8e6fe55e1ba11f3352cd20afeff1c38d22df892` |
| `expected-outcomes.tsv` | `cd90c7c06eb0450a080b2afb01af197209c25af15e3fa7d4a042c10d6665d5e9` |
| `surface-contract.tsv` | `393fab3717a0b13b0190a2c2cf3e1c26a2268c32f65baf04ef90599d53f2d235` |
| `gate-outcome-coverage.tsv` | `76f0dc4671aacc1a6c04a9c8d78a6fe410c04ca620fdac520eb0016f6897662c` |
| Gate-outcome rows | 1012 |

The validator compares current files and the freeze target in git; all match.

---

## 2. Fix B — structured checksum failure

The final `SHA256SUMS` read is guarded. Missing or unreadable checksums produce
`FAIL checksum.final` with structured `validation.json`/`validation.log` and exit
1, never an uncaught exception. A `missing_checksum` negative test is added.

---

## 3. Negative self-tests — 21/21 PASS

Original 16 controls are preserved. Added:

| Mutation | Expected |
|---|---|
| missing checksum | FAIL `checksum.final` / `exception.check_sums_and_symlinks` |
| missing execution input | FAIL `execution_input.rows` / restored |
| empty SP-07-INCR contract | FAIL `execution_input.incr` |
| vacuous SP-09 retained navigation | FAIL `execution_input.sp09` |
| candidate as execution acceptance | FAIL `execution_input.sp09` / handoff binding |

Result: **21/21 PASS**.

---

## 4. Qualification

Authoring validation: **PASS**, **1281/1281 checks**, exit 0.

Full clean detached-worktree verification under euid 1000 at patch commit
`68170da6eb92ecd9cc248e7d35585c4774db5583`:

- **PASS**, **1283/1283 checks**, 0 failed, 0 incomplete
- exit code **0**
- negative self-tests **21/21 PASS**
- `sha256sum -c SHA256SUMS`: all OK
- execution identity: euid 1000 / egid 1000 (`ian`)

Partial modes (`--skip-regen`, `--skip-authority`) return INCOMPLETE exit 2 and
never qualify Q-FIXTURE.

---

## 5. Counts and digests

| Metric | Value |
|---|---:|
| Fixture rows | 161 |
| Expected outcomes | 502 |
| Outcome status | 487 APPROVED / 14 CANDIDATE / 1 CONFLICT |
| NOT_VERIFIED outcomes | 3 (separate expectation dimension) |
| Authority refs | 111 |
| Sites | 53 |
| Files / symlinks | 642 / 5 |
| Execution-contract rows | 25 |
| Gate-outcome rows | 1012 |

| Item | Value |
|---|---|
| Fixture tree SHA-256 | `3caa8c1ea7cd2733b6b6f803d7659ffc4b1170bba1edb1123432c7bd6db26af5` |
| `SHA256SUMS` SHA-256 | `cc7b6dcfcbe2acc1c94c82343fa9960b375dd74dbcddf3377a772e0a321761b2` |

Fixture content and the tree digest are unchanged from the freeze target.

---

## 6. Remaining

| Item | Status |
|---|---|
| C0/C1/C2/C3 | MISSING |
| Q-SP dirty-dist fixtures/qualification | MISSING |
| Actual build/browser/CWV/npm outputs | NOT_VERIFIED |
| OG text proof | NOT_VERIFIED |
| Legacy URL-GUID migration behavior | NOT_VERIFIED |
| ICR-OD-05/08/10 | CANDIDATE |
| Private preview runtime | NOT_VERIFIED |
| F-25 / F-66 shared-animation regression | PARTIAL |
| Guestbook dedicated route | PARTIAL |
| External integrations/UI features | OUT_OF_Q_FIXTURE_SCOPE |
| Full migration tooling | DEFERRED (AUTH-07) |
| Scanner/product security acceptance | NOT_CLAIMED |

---

## 7. Changed paths

`git diff --name-only 59b2b3a4..<patch-tip>` is limited to Q-FIXTURE-owned
metadata, validator, evidence and report:

- `docs/analysis/2026-12-01-shared-poc-q-fixture.md`
- new: `docs/evidence/2026-12-01-shared-poc-q-fixture/execution-input-contract.tsv`
- updated: `FROZEN-BASELINE.json`, `README.md`, `fixture-spec.md`,
  `generate_fixtures.py`, `validate_fixtures.py`, `self_test_negative.py`,
  `negative-self-tests.tsv`, `SHA256SUMS`, `validation.json`, `validation.log`,
  `reproducibility.log`

No fixture, manifest, outcome, surface-contract or gate-outcome content changed.

---

## 8. Commit, remote and protected branches

- Patch implementation commit: `68170da6eb92ecd9cc248e7d35585c4774db5583`
- Freeze parent: `59b2b3a4f21391c9b34e72a5930f7995d5ade12f`
- Remote: `origin/research/shared-poc-q-fixture`; final tip readback reported in
  the delivery reply.
- Remote `main` and `dev`: `9df2a1a2ebe895c277ea267434476acff7758fd6`;
  `audit-and-analysis`: `2d3be761df75c10dbc72c2dbb0c8573941d47c70`.
- No protected branch, Issue, Project, candidate, SPEC, Gate B or release state
  changed.

**STOP at Q_FIXTURE_FINAL_QUALIFICATION_READY.**