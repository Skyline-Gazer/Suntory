# Q-SP Evidence — Shared PoC Scanner Qualification (Closeout)

Offline qualification of the R11 leak scanner for Shared PoC `Q-SP`, corrected through the independent-review closeout D1–D8 (2026-12-01). This is not a product security PASS and does not close SEC findings or accept SP-10/SP-12.

- Authority: `audit-and-analysis@2d3be761df75c10dbc72c2dbb0c8573941d47c70`; OD-E `7298788701`; execution authorization `7298974845`.
- Frozen scanner source: `research/r11@abe3409f docs/evidence/2026-11-30-r11/scan-leaks-v2.mjs` (sha256 `77504fba…dd983`).
- Qualified scanner: `scanner/scan-leaks-qsp.mjs` v5, sha256 `ac3442c99ecbd7897f1e957e977adeb95e21ada601ba89f7e196a4f8002b87ec`.
- Fixtures: 88 self-contained synthetic scenarios, distinct from canonical Q-FIXTURE; current-policy clean tree plus historical R11 baseline.
- Results: 88/88 scenarios, 121/121 self-tests, 7/7 CLI cases, 27/27 obligations, 0 skipped. `QSP_QUALIFICATION=PASS`; `QSP_VERIFICATION=PASS`.

## Closeout changes

| Item | Resolution |
| --- | --- |
| D1 | Archive/compression classification runs before binary exemptions; `binary_assets` cannot exempt ZIP/RAR/7z/tar/gzip/Brotli/zstd/unknown archives or failed decompression. |
| D2 | `parseTar` validates checksum, strict size, truncation, padding, termination, duplicate names and resource bounds; PAX, hardlink, symlink, sparse and unknown types are explicit INCOMPLETE. GNU long names are supported. |
| D3 | `required_surfaces` requires actual scanned text/archive content, with MISSING / EMPTY / UNSCANNED / PARTIAL / SCANNED statuses; archive containers expand to entries. |
| D4 | Positive controls default to ALL declared surfaces; ANY requires explicit justification. Baseline needs meaningful expectations; every expected surface must reproduce; extra leaks are FAIL. |
| D5 | Unknown/contradictory spec fields, field vocabulary, archive `binary_assets`, duplicate/extra CLI args and pre-scan failures are fail-closed; pre-scan INCOMPLETE is machine-readable. |
| D6 | `verify-qualification.mjs` verifies committed checksums, frozen Git objects, Owner authority readback, provenance, all scenarios, tests and CLI before qualification PASS. |
| D7 | Current-policy clean tree removes legacy protected routes/titles/URLs/ciphertext; negative fixtures cover legacy title, URL, description, tags, cover, filename, manifest and asset. |
| D8 | Mutually exclusive top-level dispositions and separate archive-entry dispositions; archive-contained binaries are disclosed in `NOT_VERIFIED`; accounting mismatch is INCOMPLETE. |

## Files

| Path | Purpose |
| --- | --- |
| `scanner/scan-leaks-qsp.mjs` | Scanner v5 (Node built-ins only). |
| `scanner/scenarios.mjs` | Single source of truth for 88 fixtures. |
| `scanner/obligations.mjs` | 27 qualification obligations. |
| `scanner/qsp-qualification.test.mjs` | Scenario matrix, accounting guards, CLI strictness, tar compatibility. |
| `scanner/scan-leaks-qsp-v3-self.test.mjs` | Ported frozen v3 self-tests (9). |
| `scanner/scan-gates-qsp.test.mjs` | Ported P11 gate tests (18). |
| `scanner/run-qualification.mjs` | Evidence generation. |
| `scanner/verify-qualification.mjs` | Read-only independent verification. |
| `fixtures/fixture-spec.json` | Machine-readable fixture spec. |
| `results/qualification.json` | Scenario/CLI/coverage summary. |
| `results/reports/*.json` | Full report per scenario. |
| `results/coverage.json`, `coverage-matrix.tsv` | Obligation evidence matrix (27/27). |
| `residual-applicability.tsv` | 85-row residual/policy/D1–D8 matrix. |
| `verification/qualification-verification.json` | Independent verification result. |
| `verification/self-tests.tap` | Full TAP self-test output. |
| `provenance.json`, `source-manifest.tsv` | Source and artifact hashes. |
| `logs/*.log` | Actual run/test/checksum output. |
| `SHA256SUMS` | Integrity manifest (verification outputs are separately checksummed). |

## Reproduction

```bash
cd docs/evidence/2026-12-01-shared-poc-q-sp
node --test scanner/*.test.mjs
node scanner/run-qualification.mjs
node scanner/verify-qualification.mjs
sha256sum -c SHA256SUMS
sha256sum -c verification/SHA256SUMS
```

Expected: `121/121` tests pass; `QSP_QUALIFICATION=PASS`; `QSP_VERIFICATION=PASS`; both checksum manifests OK. The verifier writes only `verification/`; it does not overwrite scanner results or the committed `SHA256SUMS`.

`PASS` with binary assets means the text scan passed while those bytes are explicitly `NOT_VERIFIED`; it is not a whole-artifact CLEAN claim.

**STOP at Q_SP_CLOSEOUT_REVIEW_READY.**
