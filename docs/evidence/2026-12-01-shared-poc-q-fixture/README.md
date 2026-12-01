# Q-FIXTURE — Shared PoC fixture tree

Status: **Q_FIXTURE_REVIEW_READY** (fixture preparation and local qualification only).

This directory is the frozen, reproducible fixture input set for the Shared PoC
defined by the Integrated Cross-Review protocol and the frozen P4-E authority
archive. It contains no product code, no candidate artifacts (C0/C1/C2/C3), no
PoC execution results, and no real credentials or private content.

## Authority

| Source | Revision |
|---|---|
| Frozen research archive | `2d3be761df75c10dbc72c2dbb0c8573941d47c70` |
| ICR protocol and contracts | `40b52ec33e75250cd5418921227ac16cc5849ec1` |
| Product baseline (reference only) | `9df2a1a2ebe895c277ea267434476acff7758fd6` |
| Owner authorization | Issue #15 comment `7298974845` |
| Owner decisions | Issue #15 comments `7297642050`, `7297679354`, `7297747807`, `7298057393`, `7298373514`, `7298788701` |

Read-only copies of the Owner comments are under `authority/owner-comments/`.
`authority/authority-rows.tsv` binds every expectation to an exact frozen row or
section. Expectations are derived from Owner decisions and frozen contracts, not
from current product implementation behavior.

## Layout

```
fixtures/sites/<site>/          synthetic site input trees
fixtures/matrices/              agent tasks, CJK queries, sentinel inventory
fixture-manifest.tsv            fixture inventory (142 rows)
expected-outcomes.tsv           per-fixture, per-surface expectations (476 rows)
gate-coverage.tsv               fixture-to-gate coverage and readiness
provenance.tsv                  synthetic-data provenance
authority/                      frozen authority rows and Owner comment copies
generate_fixtures.py            deterministic generator
validate_fixtures.py            independent validator
provision_unreadable.sh         provisions the mode-000 unreadable fixture copy
TREE-SHA256                     canonical fixture tree digest
SHA256SUMS                      checksums of immutable files
```

## Reproduce

```bash
cd docs/evidence/2026-12-01-shared-poc-q-fixture
./reproduce.sh
```

The script regenerates the tree, validates it, and verifies `SHA256SUMS`.
Regeneration is byte-identical: no wall clock, random source, network access or
environment-dependent ordering is used. A regenerated tree that differs is a
FAIL, not a new baseline.

## Checksum policy

`SHA256SUMS` covers every immutable file in this directory except itself and the
volatile validation outputs (`validation.json`, `validation.log`,
`reproducibility.log`). `TREE-SHA256` is the canonical digest over
`fixtures/` using sorted `path<TAB>sha256|link-target<TAB>size` rows.

## What this is not

- Not a PoC gate execution; no SP-xx verdict is produced.
- Not C0/C1/C2/C3 construction.
- Not scanner qualification (Q-SP); dirty-dist scanner fixtures remain Q-SP scope.
- Not an approval of ICR-OD-05, ICR-OD-08 or ICR-OD-10; their scenarios are
  marked `CANDIDATE` in `expected-outcomes.tsv`.
- Not a SPEC, Gate B, release or product change.
