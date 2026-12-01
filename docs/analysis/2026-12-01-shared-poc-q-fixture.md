# Shared PoC Q-FIXTURE — Final Micro-Correction (2026-12-01)

- **Status: Q_FIXTURE_CLOSEOUT_REVIEW_READY**
- Branch: `research/shared-poc-q-fixture`
- Reviewed HEAD: `6a9460770edebc18cc64014d43c1eb887e0096de`
- Base: `2d3be761df75c10dbc72c2dbb0c8573941d47c70`
- Product baseline: `9df2a1a2ebe895c277ea267434476acff7758fd6`
- Owner authorization: Issue #15 comment `7298974845`
- Review ledger: `7300024763`; binding closeout re-review: `7300195737`

This micro-correction closes D3 and D5 only. D1, D2 and D4 remain accepted and
are not reopened. It does not construct candidates, execute SP gates, approve
open ODs, freeze a SPEC or modify frozen research authority.

---

## 1. D3/D5 resolution

| Item | Resolution |
|---|---|
| **D3** bidirectional coverage | `gate-outcome-coverage.tsv` now maps every `(gate, fixture, outcome)` pair with a classification. `gate-coverage.tsv` derives required/optional fixtures from that map, and `site-expansion.tsv` expands a SITE container only to the FX fixtures the specific gate consumes. The independent 84 fixture/gate gaps are reduced to **0**. Q-FIXTURE is a global prerequisite and is excluded from individual SP coverage. |
| **D5** fail-closed qualification | Missing or malformed mandatory control files produce a structured FAIL (`control.load`) with `validation.json`/`validation.log`. Flattened symlink checkout is INCOMPLETE, while a changed symlink target in a symlink-capable checkout is FAIL. INCOMPLETE checks are logged as `INCOMPLETE`, never `PASS`. The nine original negative self-tests are preserved and seven direct control tests are added (16 total). |

### D3 classification

`gate-outcome-coverage.tsv`: **1012** Gate → Fixture → Outcome rows.

| Classification | Rows | Meaning |
|---|---:|---|
| `BINDING_ACCEPTANCE` | 982 | approved, non-NOT_VERIFIED assertion |
| `CANDIDATE_PROBE` | 22 | ICR-OD-05/08/10 or agent-task probe |
| `CONFLICT_HISTORY` | 3 | retained frozen-matrix conflict record |
| `NOT_VERIFIED` | 5 | approved limitation; not binding |

`FX-ATTACH-OK` remains an approved input for containment; its three mutually
exclusive ICR-OD-05 attachment-publication candidates are `CANDIDATE_PROBE` and
are not required acceptance assertions. `site-expansion.tsv` has four
gate-specific SITE → FX rows (SP-01, SP-08, SP-09, SP-11).

Before: 84 direct fixture/gate pairs missing (SP-01 2, SP-02 14, SP-03 3,
SP-04 8, SP-05 9, SP-06 2, SP-07-BASE 2, SP-10 24, SP-11 2, SP-12 18).
After: **0**.

---

## 2. Counts and digests

| Metric | Reviewed HEAD `6a946077` | This correction |
|---|---:|---:|
| Fixture rows | 161 | **161** |
| Expected outcomes | 502 | **502** |
| Outcome status | 487 APPROVED / 14 CANDIDATE / 1 CONFLICT | **unchanged** |
| NOT_VERIFIED outcomes | 3 | **3** (separate expectation dimension) |
| Authority refs | 111 | **111** |
| Site trees | 53 | **53** |
| Files | 642 | **642** |
| Symlinks | 5 | **5** |
| Gate-outcome rows | — | **1012** |
| Site-expansion rows | — | **4** |
| Scope-audit rows | 28 | **29** |

`NOT_VERIFIED` is a separate expectation dimension, not an outcome status; the
three NOT_VERIFIED outcomes remain inside the 487 APPROVED count. There are no
silently removed or downgraded approved outcomes.

| Item | Value |
|---|---|
| Fixture tree SHA-256 | `3caa8c1ea7cd2733b6b6f803d7659ffc4b1170bba1edb1123432c7bd6db26af5` |
| Tree entries | 647 (642 files + 5 symlinks) |
| `SHA256SUMS` SHA-256 | `12f4d90012bd4fbda75f8e33ff42e0508a1f246d7e508877e9d84f2273366249` |

---

## 3. Negative self-tests — 16/16 PASS

Original nine controls are preserved:

| Mutation | Expected |
|---|---|
| modified fixture | FAIL `baseline.tree` |
| missing fixture | FAIL `baseline.tree` |
| unexpected fixture | FAIL `baseline.tree` |
| changed symlink target | FAIL `baseline.tree` |
| modified expected outcomes | FAIL `outcomes.rows` |
| modified manifest | FAIL `manifest.rows` |
| checksum drift | FAIL `baseline.sums` |
| silent repair (fixture + rewritten sums) | FAIL `baseline.tree` |
| baseline tamper | FAIL `baseline.tree` |

Added controls:

| Mutation | Expected |
|---|---|
| flattened symlink checkout | INCOMPLETE `symlink.environment`; log label `INCOMPLETE` |
| symlink target changed | FAIL `baseline.tree` / `symlink.target` |
| missing mandatory control file | structured FAIL `control.load` |
| malformed mandatory control file | structured FAIL `control.load` |
| missing gate assignment | FAIL `gate_outcome.exact` |
| candidate as mandatory | FAIL `gates.required_exact` / `gates.required_not_candidate` |
| duplicate contract key | FAIL `surface_contract.unique_fixtures` |

Result: **16/16 PASS**.

---

## 4. Qualification

Authoring validation (dirty worktree allowed): **PASS**, **1253/1253 checks**,
exit **0**.

Full clean detached-worktree verification under euid 1000 at closeout commit
`1371cf4cbaf14808d2b4914d1a811564b669f275`:

- **PASS**, **1255/1255 checks**, 0 failed, 0 incomplete
- exit code **0**
- negative self-tests **16/16 PASS**
- `sha256sum -c SHA256SUMS`: all OK
- execution identity: euid 1000 / egid 1000 (`ian`)

Partial modes (`--skip-regen`, `--skip-authority`) return INCOMPLETE (exit 2)
and never qualify Q-FIXTURE.

---

## 5. Gate dependency / Q-FIXTURE-local readiness

Readiness is fixture-input-local. It is not execution authorization or global
project status.

| Gate | Readiness | Dependency |
|---|---|---|
| Q-FIXTURE | READY | global prerequisite; no candidate/Q-PKG/Q-SP dependency; never substitutes SP coverage |
| Q-PKG | MISSING | C1 general; C2 only SP-08; C3 independent AUTH-06 |
| Q-SP | MISSING | scanner qualification not executed |
| SP-01–SP-06 | INPUTS_READY | C1 |
| SP-07-BASE | INPUTS_READY | C1; L2 byte determinism |
| SP-07-INCR | INPUTS_READY | AUTH-05 + SP-07-BASE accepted + Q-FIXTURE + C1; ICR-OD-08 final acceptance |
| SP-08 | INPUTS_READY | C1 + C2 only |
| SP-09 | INPUTS_READY | C1 retained navigation; C3 optional AUTH-06 comparison, never minimum-PoC |
| SP-10 | INPUTS_READY | C1 + Q-SP; OD-01 security acceptance |
| SP-11 | INPUTS_READY | C1 |
| SP-12 | INPUTS_READY | C1; Q-SP only for scanner assertions |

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
| F-25 shared waves/gradient/homeText regression | PARTIAL — frozen decision is OPTIONAL; no dedicated visual regression fixture |
| F-66 shared transition/onload animation regression | PARTIAL — frozen decision is OPTIONAL; no dedicated visual regression fixture |
| Guestbook dedicated route | PARTIAL |
| External integrations/UI features | OUT_OF_Q_FIXTURE_SCOPE |
| Full migration tooling | DEFERRED (AUTH-07) |
| Scanner/product security acceptance | NOT_CLAIMED |

Unmapped mandatory assertions: **0** after the gate/outcome/site reconciliation.

---

## 7. Changed paths

- `docs/analysis/2026-12-01-shared-poc-q-fixture.md`
- `docs/evidence/2026-12-01-shared-poc-q-fixture/`:
  - new: `gate-outcome-coverage.tsv`, `site-expansion.tsv`
  - updated: `generate_fixtures.py`, `validate_fixtures.py`,
    `self_test_negative.py`, `author_fixtures.sh`, `reproduce.sh`,
    `README.md`, `fixture-spec.md`, `fixture-manifest.tsv`,
    `expected-outcomes.tsv`, `gate-coverage.tsv`, `scope-coverage.tsv`,
    `surface-contract.tsv`, `TREE-SHA256`, `SHA256SUMS`,
    `FROZEN-BASELINE.json`, `negative-self-tests.tsv`, `validation.json`,
    `validation.log`, `reproducibility.log`

No fixture content changed; the tree digest remains `3caa8c1e…`.

Full list: `git diff --name-only 6a946077..<correction-tip>`.

---

## 8. Commit, remote and protected branches

- Closeout implementation commit: `1371cf4cbaf14808d2b4914d1a811564b669f275`
- Parent reviewed HEAD: `6a9460770edebc18cc64014d43c1eb887e0096de`
- Remote: `origin/research/shared-poc-q-fixture`; final tip readback reported in
  the delivery reply.
- `main` and `dev` are both `9df2a1a2ebe895c277ea267434476acff7758fd6` (not
  `923da07e`); `audit-and-analysis` remains `2d3be761`.
- No product branch, Issue, Project, candidate, SPEC, Gate B or release state
  changed.

### Report errata corrected

- main/dev baseline is `9df2a1a2…`, not `923da07e`.
- Reviewed-baseline outcome status is 487 APPROVED / 14 CANDIDATE / 1 CONFLICT;
  NOT_VERIFIED is a separate expectation dimension.
- Candidate availability statements describe Q-FIXTURE-local readiness, not
  global project status.
- Read-only verification applies to immutable inputs; volatile execution logs
  are writable.

**STOP at Q_FIXTURE_CLOSEOUT_REVIEW_READY.**
