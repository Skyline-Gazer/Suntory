# Q-FIXTURE — Shared PoC fixture tree

Status: **Q_FIXTURE_CLOSEOUT_REVIEW_READY** (fixture preparation and local
qualification only; independent review pending).

This directory is the frozen, reproducible fixture input set for the Shared PoC.
It contains no product code, no candidate artifacts (C0/C1/C2/C3), no PoC
execution results, and no real credentials or private content.

## Authority

| Source | Revision |
|---|---|
| Frozen research archive | `2d3be761df75c10dbc72c2dbb0c8573941d47c70` |
| ICR protocol and contracts | `40b52ec33e75250cd5418921227ac16cc5849ec1` |
| Product baseline (reference only) | `9df2a1a2ebe895c277ea267434476acff7758fd6` |
| Owner authorization | Issue #15 comment `7298974845` |
| Owner decisions | Issue #15 comments `7297642050`, `7297679354`, `7297747807`, `7298057393`, `7298373514`, `7298788701` |
| Review target for this closeout | `e30b30711a6634ff5f2c48b2e96fa0334cd1c78a` |

Read-only copies of the Owner comments are under `authority/owner-comments/`.
`authority/authority-rows.tsv` binds every expectation to an exact frozen row or
section. Expectations are derived from Owner decisions and frozen contracts, not
from current product implementation behavior.

## Read-only reproduction vs authoring

- `./reproduce.sh` verifies immutable inputs read-only. It validates the
  committed tree and frozen checksums **before** regenerating, regenerates only
  into a disposable directory, compares the result, runs negative self-tests on
  disposable copies, and verifies `SHA256SUMS`. It never rewrites fixtures,
  manifests or the checksum baseline; only volatile execution logs
  (`validation.json`, `validation.log`, `reproducibility.log`) are writable.
- `./author_fixtures.sh` is the explicit authoring/update operation. Only it may
  rewrite the fixture tree, manifests, `TREE-SHA256`, `SYMLINKS.tsv`,
  `SHA256SUMS` and `FROZEN-BASELINE.json`.

## Verification status

| Result | Meaning | Exit |
|---|---|---|
| PASS | every required qualification check ran and passed | 0 |
| FAIL | an assertion or integrity check failed | 1 |
| INCOMPLETE | a prerequisite, environment capability or mandatory check was skipped; flattened symlink checkout is this case, not tamper | 2 |

Partial or skipped modes never qualify Q-FIXTURE.

## Layout

```
fixtures/sites/<site>/          synthetic site input trees
fixtures/matrices/              agent tasks, CJK queries, sentinel inventory
fixture-manifest.tsv            161 fixture rows
expected-outcomes.tsv           502 per-surface expectations
surface-contract.tsv            exact required surface set per executable fixture
gate-coverage.tsv               gate readiness, required/optional fixtures and counts
gate-outcome-coverage.tsv       1012 Gate -> Fixture -> Outcome rows with classification
site-expansion.tsv              explicit gate-specific SITE -> FX expansion
execution-input-contract.tsv    25 execution inputs and candidate handoffs
scope-coverage.tsv              KEEP / OPTIONAL-default-off / REMOVE audit
provenance.tsv                  synthetic-data provenance
authority/                      frozen authority rows and Owner comment copies
generate_fixtures.py            deterministic generator (`--out DIR` required)
validate_fixtures.py            fail-closed verifier
self_test_negative.py           negative self-tests on disposable copies
author_fixtures.sh              explicit authoring/update
reproduce.sh                    read-only reproduction
provision_unreadable.sh         disposable mode-000 fixture copy
TREE-SHA256                     canonical fixture tree digest
SYMLINKS.tsv                    symlink path, type and target inventory
SHA256SUMS                      checksums of immutable non-symlink files
FROZEN-BASELINE.json            reviewed-commit anchor and frozen digests
```

## Frozen baseline

`FROZEN-BASELINE.json` records:

- the reviewed commit `e30b3071` and its frozen tree/checksum digests;
- the fixture-dataset freeze target `59b2b3a4` and the frozen
  manifest/outcome/surface-contract/gate-outcome hashes;
- the current fixture tree digest;
- the current `SHA256SUMS` digest;
- fixture, outcome, authority, execution-contract, file and symlink counts.

`SHA256SUMS` covers every immutable non-symlink file except itself,
`FROZEN-BASELINE.json` and the volatile validation outputs. Symlinks are covered
by `SYMLINKS.tsv` and the tree digest, never by dereferenced file hashes. A
flattened symlink checkout produces INCOMPLETE; a changed symlink target in a
symlink-capable checkout produces FAIL.

## What this is not

- Not a PoC gate execution; no SP-xx verdict is produced.
- Not C0/C1/C2/C3 construction.
- Not scanner qualification (Q-SP); dirty-dist scanner fixtures remain Q-SP scope.
- Not an approval of ICR-OD-05, ICR-OD-08 or ICR-OD-10; their scenarios are
  marked `CANDIDATE`. `execution-input-contract.tsv` records required evidence
  inputs and candidate handoffs separately from binding acceptance outcomes.
- Not a SPEC, Gate B, release or product change.
