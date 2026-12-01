# Shared PoC Q-FIXTURE — Independent Review Closeout (2026-12-01)

- **Status: Q_FIXTURE_CLOSEOUT_REVIEW_READY**
- Branch: `research/shared-poc-q-fixture`
- Base: `2d3be761df75c10dbc72c2dbb0c8573941d47c70`
- Review target: `e30b30711a6634ff5f2c48b2e96fa0334cd1c78a`
- Product baseline: `9df2a1a2ebe895c277ea267434476acff7758fd6`
- Owner authorization: Issue #15 comment `7298974845`
- Worktree: `/home/ian/workspace/Suntory-q-fixture`

This closeout corrects the verification flow, dependency semantics, semantic
coverage checks, approved fixture gaps and fail-closed qualification. It does
not construct candidates, execute PoC gates, approve open ODs, freeze a SPEC or
modify frozen research authority.

---

## 1. D1–D5 resolution

| Item | Resolution | Evidence |
|---|---|---|
| **D1** immutable verification | `reproduce.sh` is read-only; `author_fixtures.sh` is the only authoring path. Baseline, tree digest and `SHA256SUMS` are verified before any regeneration. Regeneration uses `generate_fixtures.py --out <disposable>`. Symlinks have a separate `SYMLINKS.tsv` path/type/target inventory and are excluded from dereferenced hashes. `FROZEN-BASELINE.json` anchors the reviewed commit and frozen digests. | `reproduce.sh`, `author_fixtures.sh`, `FROZEN-BASELINE.json`, `SYMLINKS.tsv`, validator `check_baseline` / `check_sums_and_symlinks` / `check_regeneration` |
| **D2** dependency semantics | Q-FIXTURE has no candidate, Q-PKG or Q-SP dependency. C1 is the general packed-consumer prerequisite; C2 is required only for SP-08; C3 is an independent AUTH-06 experiment that never blocks minimum-PoC acceptance. SP-09 retained navigation runs on C1; C3 is optional. SP-07-INCR starts only after AUTH-05, SP-07-BASE acceptance, Q-FIXTURE and C1; ICR-OD-08 governs final acceptance, not start. | `gate-coverage.tsv`; validator `check_gates` |
| **D3** semantic coverage | Inventory-only `SITE-*` containers are separated from executable `FX-*` scenarios. Every executable scenario has an exact required surface set in `surface-contract.tsv`. Duplicate `(fixture, surface, expectation)` keys are rejected. Outcome gates must be declared by the fixture; state fixtures require exact gate equality. Authority status must match expectation status. Candidate fixtures cannot appear in required gate lists. KEEP / OPTIONAL-default-off / REMOVE absence is audited in `scope-coverage.tsv`. | `surface-contract.tsv`, `scope-coverage.tsv`; validator `check_structure` / `check_gates` / `check_scope` |
| **D4** approved fixtures | Added Asia/Tokyo bare-date, explicit-instant and local end-of-day expiry fixtures; private preview default-off and explicit opt-in; OD-03 noindex taxonomy exclusion with the frozen conflict retained; legacy URL-GUID input with serializer behavior NOT_VERIFIED; configurable content root; pages collection; optional default-off; removed-feature absence; base-aware robots. | `timezone-tokyo`, `private-preview-*`, `feed-migration`, `custom-content-root`, `optional-off`, `removed-features`, `state-combos`, `single-en/content/pages` |
| **D5** fail-closed qualification | Validator reports PASS / FAIL / INCOMPLETE with exit 0 / 1 / 2. Any skipped mandatory check is INCOMPLETE, never PASS. Symlink capability is preflighted. Unreadable input is provisioned in a disposable directory; read denial is tested under the effective identity (euid 1000 here), and root bypass is INCOMPLETE. OG OCR remains NOT_VERIFIED. No scanner or product security acceptance is claimed. | validator `Checker.status`, `check_preflight`, `check_unreadable`; `validation.json` |

---

## 2. Counts: old vs new

| Metric | Review target `e30b3071` | Closeout |
|---|---:|---:|
| Fixture manifest rows | 142 | **161** |
| Expected-outcome rows | 476 | **502** |
| Authority refs | 108 | **111** |
| Site trees | 46 | **53** |
| Fixture files | 616 | **642** |
| Symlinks | 5 | **5** |
| Exact surface-contract rows | — | **108** |
| Scope-audit rows | — | **28** |

New fixture families: timezone (4), preview (2), scope (2), feed migration (1),
configurable content root (1), pages collection (1), robots (1).

Outcome status: 487 APPROVED, 14 CANDIDATE, 1 CONFLICT. Three outcomes are
NOT_VERIFIED (OG OCR, legacy GUID serializer, optional-feature runtime).

---

## 3. Negative self-tests

`self_test_negative.py` mutates a disposable copy and requires FAIL (exit 1)
with a matching failure. All nine cases pass:

| Mutation | Expected failure | Result |
|---|---|---|
| modified fixture | `baseline.tree` | PASS |
| missing fixture | `baseline.tree` / exception | PASS |
| unexpected fixture | `baseline.tree` | PASS |
| changed symlink target | `baseline.tree` | PASS |
| modified expected outcomes | `outcomes.rows` / `baseline.sums` | PASS |
| modified manifest | `manifest.rows` / `baseline.sums` | PASS |
| checksum drift | `baseline.sums` | PASS |
| silent repair (fixture + rewritten SHA256SUMS) | `baseline.tree` / `baseline.sums` | PASS |
| baseline tamper | `baseline.tree` | PASS |

Result: **9/9 PASS**. A mutation that would be silently repaired into PASS or
INCOMPLETE fails the self-test.

---

## 4. Qualification result

Full authoring validation (dirty worktree allowed):

- **PASS**, 1202/1202 checks, exit 0.

Full read-only reproduction from a fresh detached worktree at closeout commit
`a0df259c37a8cecc6a17291b61c819317c085ab0`:

- **PASS**
- **1204/1204 checks**, 0 failed, 0 incomplete
- exit code **0**
- execution identity: euid 1000 / egid 1000 (`ian`)
- unreadable fixture: mode 000 read denied under euid 1000
- negative self-tests: **9/9 PASS**
- `sha256sum -c SHA256SUMS`: all OK

Partial modes (`--skip-regen`, `--skip-authority`) return INCOMPLETE (exit 2)
and never qualify Q-FIXTURE.

---

## 5. Immutable digests

| Item | Value |
|---|---|
| Fixture tree SHA-256 | `3caa8c1ea7cd2733b6b6f803d7659ffc4b1170bba1edb1123432c7bd6db26af5` |
| Tree entries | 647 (642 files + 5 symlinks) |
| `SHA256SUMS` SHA-256 | `2c17e2a318c938abf95af295e828d27d74481930beee06be609a491363cf9817` |
| Reviewed-commit tree | `417e253aabc9027d34a1278730f640571c67bfeaf9e61a88b309ff1c6ddb457b` |
| Reviewed-commit sums | `cb3afb6856be13915b47915f2fa8bb1a1ade4237a9597a5ab9d8206dcd684d45` |

The reviewed-commit digests are re-read from git in `check_baseline`; the
current baseline is recorded in `FROZEN-BASELINE.json`.

---

## 6. Corrected gate dependency / readiness

| Gate | Readiness | Corrected dependency semantics |
|---|---|---|
| Q-FIXTURE | **READY** | no candidate, Q-PKG or Q-SP dependency |
| Q-PKG | MISSING | C1 is the general prerequisite; C2 only for SP-08; C3 independent AUTH-06 |
| Q-SP | MISSING | offline scanner qualification; not executed |
| SP-01 | INPUTS_READY | C1 |
| SP-02 | INPUTS_READY | C1; ICR-OD-05 final acceptance |
| SP-03 | INPUTS_READY | C1 |
| SP-04 | INPUTS_READY | C1 |
| SP-05 | INPUTS_READY | C1 |
| SP-06 | INPUTS_READY | C1 |
| SP-07-BASE | INPUTS_READY | C1; L2 byte determinism |
| SP-07-INCR | INPUTS_READY | independent: AUTH-05 + SP-07-BASE accepted + Q-FIXTURE + C1; ICR-OD-08 final acceptance |
| SP-08 | INPUTS_READY | C1 + C2 (C2 only here) |
| SP-09 | INPUTS_READY | retained navigation on C1; C3 optional AUTH-06 comparison, never a minimum-PoC prerequisite |
| SP-10 | INPUTS_READY | C1 + Q-SP; OD-01 security acceptance |
| SP-11 | INPUTS_READY | C1 |
| SP-12 | INPUTS_READY | C1; Q-SP only for scanner assertions |

Experiment start, artifact availability, OD-dependent final acceptance and
security acceptance remain separate. No candidate artifact exists.

---

## 7. Remaining NOT_VERIFIED / INCOMPLETE / candidate / deferred

| Item | Status | Reason |
|---|---|---|
| C0/C1/C2/C3 | MISSING | Q-PKG scope; no candidate construction |
| Q-SP dirty-dist fixtures and qualification | MISSING | Q-SP scope; not executed |
| Actual build/browser/CWV/npm-install outputs | NOT_VERIFIED | no C1 |
| OG text leak proof | NOT_VERIFIED | needs OCR gate |
| Legacy URL-GUID migration behavior | NOT_VERIFIED | serializer-dependent; input fixture frozen |
| ICR-OD-05 attachment publication | CANDIDATE | open decision |
| ICR-OD-08 incremental default | CANDIDATE | open decision |
| ICR-OD-10 router choice | CANDIDATE | open decision |
| Private preview runtime behavior | NOT_VERIFIED | input/config fixtures only; no candidate |
| Guestbook dedicated route | PARTIAL | generic pages fixture only |
| Shared wallpaper/animation removal regression | PARTIAL | no dedicated visual regression fixture |
| External integrations (Bilibili/Bangumi/MAL/VNDB), ads, wallpaper, lightbox, friends/projects UI | OUT_OF_Q_FIXTURE_SCOPE | not content-fixture semantics |
| Full migration tooling | DEFERRED | AUTH-07 |
| Scanner or product security acceptance | NOT_CLAIMED | Q-SP not executed |

No fixture is silently omitted; every gap is outside Q-FIXTURE scope or
explicitly marked CANDIDATE / NOT_VERIFIED / PARTIAL.

---

## 8. Changed-path inventory

- `docs/analysis/2026-12-01-shared-poc-q-fixture.md` (this report)
- `docs/evidence/2026-12-01-shared-poc-q-fixture/`:
  - new: `FROZEN-BASELINE.json`, `SYMLINKS.tsv`, `scope-coverage.tsv`,
    `surface-contract.tsv`, `author_fixtures.sh`, `self_test_negative.py`,
    `negative-self-tests.tsv`
  - updated: `generate_fixtures.py`, `validate_fixtures.py`, `reproduce.sh`,
    `README.md`, `fixture-spec.md`, `fixture-manifest.tsv`,
    `expected-outcomes.tsv`, `gate-coverage.tsv`, `provenance.tsv`,
    `authority/authority-rows.tsv`, `TREE-SHA256`, `SHA256SUMS`,
    `validation.json`, `validation.log`, `reproducibility.log`
  - new fixture trees: `timezone-tokyo`, `private-preview-default`,
    `private-preview-optin`, `feed-migration`, `custom-content-root`,
    `optional-off`, `removed-features`
  - new fixture entries: timezone, preview, legacy GUID, custom root, pages,
    optional-off, removed absence, robots; expanded state combinations

Full path list: `git diff --name-only 2d3be761..a0df259c37a8cecc6a17291b61c819317c085ab0`
(92 paths in the closeout implementation commit).

---

## 9. Commit and remote

- Closeout implementation commit: `a0df259c37a8cecc6a17291b61c819317c085ab0`
- Parent closeout commit: `4affd5bb87a2a5117a9a755fd7b2d301bc91cd5b`
- Remote: `origin/research/shared-poc-q-fixture`; final tip readback reported in
  the delivery reply.
- Delivery worktree: clean after the final commit.

## 10. Protected branches and frozen authority

- `main`, `dev` and `audit-and-analysis` were not modified.
- Frozen research `2d3be761` and ICR `40b52ec3` were read only; no frozen input
  was modified.
- No Issue, Project, candidate, SPEC, Gate B or release state changed.

**STOP at Q_FIXTURE_CLOSEOUT_REVIEW_READY.**
