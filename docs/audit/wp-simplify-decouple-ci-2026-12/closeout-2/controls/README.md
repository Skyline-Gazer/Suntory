# WP #154 Generation 8 audit controls and DEP-COMPAT mapping

**Status.** Audit evidence preparation only. This bundle makes no acceptance, PASS, FAIL, activation, cutover, release, integration, or replay determination.

## Candidate and baseline

| Item | Value |
|---|---|
| Candidate commit | `a8bbb30e3f58a4df48a367c47e36264880d94108` |
| Candidate tree | `39bda937ab9784502880768ee7171aab466a7278` |
| Candidate archive SHA-256 | `584ad7f6ee126c26204eea896b08d188df6676361f3a80cdc129db1dee8b785d` |
| P17 baseline commit | `b6eec48002f4f186b0afa840c81d1a737a90c020` |
| P17 baseline tree | `12a1dcdfd74375906357e23fb3cd3f72faf45722` |
| Active DEP-COMPAT v3 | `docs/wp-l5-dep-compat-contract-v3.md`, SHA-256 `d271e92dc37a809d29a1e1d573079ffc06e1f745dade307b04f98dadf028ba64` |
| Prospective DEP-COMPAT v3.1 | `docs/wp-l5-dep-compat-contract-delta-v3.1.md`, SHA-256 `33c2afee0d6000352faa8b31553e69d0375d6a6a03955a3916d6f5ade9725782`, not active |
| DEP-COMPAT activation record | `docs/contract-activation-dep-compat-2026-12-14.md`, SHA-256 `975c311e98ae75d6488d009589b6f4eb0ed3b6b1aa0c70cc17ec877b5d539fb8` |
| OpenSpec design | `openspec/changes/simplify-decouple-ci/design.md`, SHA-256 `d7b03d806629e5ab4ebf233eafea46647ce77c8d38672f6380e01dcc35b3c324` |
| Node | `v24.22.3` |
| Git | `git version 2.53.0` |

## Scope

- Controls were run against an isolated `git archive` of the exact candidate commit.
- The archive excludes all four dirty worktree files and contains committed script bytes only.
- No installs, builds, package-manager matrix runs, existing test reruns, I4E replay, repository edits, or cleanup were performed.
- P13, P14, and P16 observations come from direct calls into archived `scripts/check-dep-peer-compat.mjs` and `scripts/check-package-boundary.mjs`.
- P15 observations come from static workflow inspection and an isolated guard harness that does not execute candidate tests.
- P17 observations come from static enumeration and a Git diff against baseline `b6eec48002f4f186b0afa840c81d1a737a90c020`.

## Files in this bundle

| File | Purpose |
|---|---|
| `controls-evidence.md` | Sanitized control observations, exact restoration hashes, P15 wiring and gaps, P17 summary, and input-integrity hashes |
| `p17-diff-b6eec480.md` | P17-relevant file diff, override facts, suppression scan, and five P17 activation duties |
| `p01-p26-mapping.md` | P-01 through P-26 evidence and gap mapping, including P17 duties and evidence roles |
| `evidence.json` | Machine-readable sanitized evidence facts |
| `SHA256SUMS` | SHA-256 manifest for this controls bundle |

## Limits

- This bundle does not replace candidate-bound qualification, CI, Gate, or independent review.
- P15 lacks an actual candidate-bound CI run and a locally provable invocation-removal failure.
- P17 static enumeration does not establish dependency-graph non-participation or independence from the retained `katex` override.
- Most P-01 through P-26 predicates remain outside this controls bundle and require separate candidate-bound evidence.
- Private paths and identifiers have been removed. Evidence uses repository-relative paths, commit identifiers, and SHA-256 digests only.
