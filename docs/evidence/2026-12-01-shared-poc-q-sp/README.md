# Q-SP Evidence — Shared PoC Scanner Qualification

Offline qualification of the R11 leak scanner for Shared PoC `Q-SP` (2026-12-01). This is not a product security PASS and does not close SEC findings or accept SP-10/SP-12.

- Authority: `audit-and-analysis@2d3be761df75c10dbc72c2dbb0c8573941d47c70`; OD-E comment `7298788701`; execution authorization comment `7298974845`.
- Frozen scanner source: `research/r11@abe3409f docs/evidence/2026-11-30-r11/scan-leaks-v2.mjs` (sha256 `77504fba…dd983`).
- Qualified scanner: `scanner/scan-leaks-qsp.mjs` (v4; exit codes 0=PASS, 1=FAIL, 2=INCOMPLETE, 3=BASELINE, usage 64).
- Fixture set: 40 self-contained synthetic scenarios. Deliberately distinct from the canonical Q-FIXTURE suite; all markers are `QSP-*`.
- Results: 40/40 scenarios, 72/72 self-tests, 7/7 CLI cases, 27/27 obligations. `QSP_QUALIFICATION=PASS`.

## Files

| Path | Purpose |
| --- | --- |
| `scanner/scan-leaks-qsp.mjs` | Qualified scanner v4 (no third-party runtime dependencies). |
| `scanner/scenarios.mjs` | Single source of truth for the 40 synthetic fixtures. |
| `scanner/obligations.mjs` | 27 qualification obligations and gate/residual references. |
| `scanner/qsp-qualification.test.mjs` | Scenario matrix, CLI exit codes, tar compatibility, false-PASS guards. |
| `scanner/scan-leaks-qsp-v3-self.test.mjs` | Ported frozen v3 self-tests (9). |
| `scanner/scan-gates-qsp.test.mjs` | Ported frozen P11 gate tests (18). |
| `scanner/run-qualification.mjs` | Runs scenarios, writes reports and the coverage matrix. |
| `fixtures/fixture-spec.json` | Machine-readable fixture spec with resolved per-scenario specs. |
| `results/qualification.json` | Machine-readable run summary and per-scenario actual outcomes. |
| `results/reports/*.json` | Full report for every scenario. |
| `results/cli-exit-codes.json` | Actual CLI exit-code matrix. |
| `results/coverage.json` | Obligation-level coverage result. |
| `coverage-matrix.tsv` | Human/machine coverage matrix (27/27 PASS). |
| `residual-applicability.tsv` | Full SEC/RH/policy residual mapping (77 rows). |
| `provenance.json` | Source and evidence hashes, authority, environment. |
| `authority/*.json` | Verbatim GitHub API readback of the two authorizing comments. |
| `logs/self-tests.log` | Actual `node --test` output. |
| `logs/qualification.log` | Actual scenario/CLI/coverage output. |
| `SHA256SUMS` | Integrity manifest for this directory. |

## Reproduction

```bash
cd docs/evidence/2026-12-01-shared-poc-q-sp
node --test scanner/*.test.mjs
node scanner/run-qualification.mjs
sha256sum -c SHA256SUMS
```

Expected: `72/72` tests pass, `QSP_QUALIFICATION=PASS`, and all checksums OK. The runner rewrites `results/`, `fixtures/fixture-spec.json`, `coverage-matrix.tsv` and `provenance.json`; recompute `SHA256SUMS` after a rerun.

`PASS` with binary assets means the text scan passed while those bytes are explicitly `NOT_VERIFIED` (see `not_verified.binary_files_not_scanned`). It is not a whole-artifact CLEAN claim.

**STOP at Q_SP_REVIEW_READY.**
