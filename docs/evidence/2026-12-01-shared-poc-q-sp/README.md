# Q-SP Evidence — Shared PoC Scanner Qualification (Closeout)

Offline qualification of the R11 leak scanner for Shared PoC `Q-SP`, corrected through the independent-review closeout D1–D8 (2026-12-01). This is not a product security PASS and does not close SEC findings or accept SP-10/SP-12.

- Authority: `audit-and-analysis@2d3be761df75c10dbc72c2dbb0c8573941d47c70`; OD-E `7298788701`; execution authorization `7298974845`.
- Frozen scanner source: `research/r11@abe3409f docs/evidence/2026-11-30-r11/scan-leaks-v2.mjs` (sha256 `77504fba…dd983`).
- Qualified scanner: `scanner/scan-leaks-qsp.mjs` v7, sha256 `8a0c9a07062c36a1b74b1a2a394f3bd64f109a8dcede39de113b58d880592984`; v5/v6 preserved as `scanner/scan-leaks-qsp-v5.mjs` / `scanner/scan-leaks-qsp-v6.mjs`.
- Fixtures: 104 self-contained synthetic scenarios, distinct from canonical Q-FIXTURE; current-policy clean tree plus historical R11 baseline.
- Results: 104/104 scenarios, 144/144 self-tests, 7/7 runner CLI and 10/10 verifier CLI cases, 27/27 obligations, 0 skipped. `QSP_QUALIFICATION=PASS`; `QSP_VERIFICATION=PASS`.

## Closeout changes

| Item | Resolution |
| --- | --- |
| D1 | Archive/compression classification runs before binary exemptions; `binary_assets` cannot exempt ZIP/RAR/7z/tar/gzip/Brotli/zstd/unknown archives or failed decompression. |
| D2 | `parseTar` validates checksum, strict size, truncation, zero padding, two-block termination, duplicate names, directory payload/name safety, orphan long names and record limits; PAX, hardlink, symlink, sparse and unknown types are explicit INCOMPLETE. GNU long names are supported. |
| D3 | Archive/compressed containers require actual nonempty text payload; required surface with text+unverified binary is PARTIAL/non-PASS, binary-only UNSCANNED, empty EMPTY, fully scanned nonempty text SCANNED. Required-files-only mixed/empty-member archives fail mandatory coverage; non-required opaque assets remain disclosed `NOT_VERIFIED`. |
| D4 | Positive controls default to ALL declared surfaces; ANY requires explicit justification. Baseline needs meaningful expectations; every expected surface must reproduce; extra leaks are FAIL. |
| D5 | Unknown/contradictory spec fields, field vocabulary, archive `binary_assets`, duplicate/extra CLI args and pre-scan failures are fail-closed; pre-scan INCOMPLETE is machine-readable. |
| D6 | `verify-qualification.mjs` + `inventory.mjs` enforce exact equality with the pinned inventory (26 non-report files + 104 scenario reports = 130 entries), unique safe non-symlink paths, required evidence/tests, scenario/test/obligation identities and counts, frozen Git objects, Owner authority, provenance, scenarios, tests and CLI. Mutation tests cover empty/omitted/extra checksum entries, missing scenario/test inventory and malformed controls. |
| D7 | Current-policy clean tree removes legacy protected routes/titles/URLs/ciphertext; negative fixtures cover legacy title, URL, description, tags, cover, filename, manifest and asset. |
| D8 | Mutually exclusive top-level dispositions and separate archive-entry dispositions; archive-contained binaries are disclosed in `NOT_VERIFIED`; accounting mismatch is INCOMPLETE. |

## Files

| Path | Purpose |
| --- | --- |
| `scanner/scan-leaks-qsp.mjs` | Scanner v7 (Node built-ins only); v5/v6 preserved as `scan-leaks-qsp-v5.mjs` / `scan-leaks-qsp-v6.mjs`. |
| `scanner/scenarios.mjs` | Single source of truth for 104 fixtures. |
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
| `residual-applicability.tsv` | 88-row residual/policy/D1–D8 matrix. |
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

Expected: `144/144` tests pass; `QSP_QUALIFICATION=PASS`; `QSP_VERIFICATION=PASS`; both checksum manifests OK. The verifier writes only `verification/`; it does not overwrite scanner results or the committed `SHA256SUMS`.

`PASS` with binary assets means the text scan passed while those bytes are explicitly `NOT_VERIFIED`; it is not a whole-artifact CLEAN claim.

**STOP at Q_SP_CLOSEOUT_REVIEW_READY.**
