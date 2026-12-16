# R9 first failure, lock provenance and OG containment

## Scope and candidate

- Candidate commit `a8bbb30e3f58a4df48a367c47e36264880d94108`
- Candidate tree `39bda937ab9784502880768ee7171aab466a7278`
- Export method `git archive HEAD`
- Archive SHA-256 `584ad7f6ee126c26204eea896b08d188df6676361f3a80cdc129db1dee8b785d`
- Exported tree status clean
- Source evidence was read only. No test, build, install, edit, cleanup or rerun was performed.

## R9 package-boundary first failure

Command: `SUNTORY_R9_CONSUMER_E2E=1 npm_config_registry=https://registry.npmjs.org/ TMPDIR=<isolated> node --test scripts/package-boundary.test.mjs`

Exit status `1`. The suite stopped at top-level lock verification before any test executed.

- Location `scripts/lib/consumer-contract.mjs:verifyPackingLock`, called from `scripts/package-boundary.test.mjs:59`
- Assertion `lockfile differs from authorized shared toolchain lock`
- Actual `pnpm-lock.yaml` SHA-256 `2378a83d26d8245a167d0c1f8dc4c2ba72ab2e926d7b2fd68c40474a36d25176`
- Expected `R9_LOCK_SHA256` `9e4cc5c6ad92a09f8e2a97099fa47724e38ec0dd79fc7e44e0d2a8c64f3d7d06`
- Tests executed `0`
- npm and pnpm transitions, integrity fallback and user-preservation checks remain unexecuted

Sanitized raw output is in `first-failure.txt`. The raw stderr was empty.

## Lock provenance

| Commit | Subject | `pnpm-lock.yaml` SHA-256 | `R9_LOCK_SHA256` | Contract file touched |
| --- | --- | --- | --- | --- |
| `d90c0e97a4c726f32178412b46ec7a6ca41f4295` | R9 pack base | `764a5a8f...` | `764a5a8f...` | baseline |
| `f8334398630e718e65533e2ceb20c6bc7338f386` | refresh authorized packing lock digest | `9e4cc5c6...` | `9e4cc5c6...` | yes |
| `e9d08f4284c2df845d666258e03a767706a905e4` | verify packing lock per commit | `9e4cc5c6...` | `9e4cc5c6...` | yes |
| `6cdd4c225aadb9236cbbbbe7ae4dbf6ce329c21d` | pinned local font faces | `2378a83d...` | `9e4cc5c6...` | no |
| `a8bbb30e3f58a4df48a367c47e36264880d94108` | packed-theme Takumi OG fix | `2378a83d...` | `9e4cc5c6...` | no |

The font commit changed `pnpm-lock.yaml` from `9e4cc5c6...` to `2378a83d...` without updating the harness constant. Full values and commit details are in `lock-provenance.json`.

## Contract pin-freeze check

No checked contract or activation record freezes the lockfile digest or `R9_LOCK_SHA256`.

- R9 v1.0 section 4 forbids modifying `pnpm-lock.yaml` within that work package write scope. It does not freeze a digest.
- R9 v1.2 is the activated R9 delta in `docs/contract-activation-2026-12-14.md`. R9 v1.3 remains prospective with no activation record found.
- DEP-COMPAT v3 section 3.1 requires exact pins or bounded invariants for affected Astro, MDX and markdown-satteri peer-set declarations. It does not freeze the lockfile digest.
- The `9e4cc5c6...` pin exists only in executable harness code at `scripts/lib/consumer-contract.mjs:279-280`.

## Existing OG containment result

Command: `node --import tsx --test --test-name-pattern=SEC-R11-10a scripts/security-regressions.test.mjs`

Exit status `0`. Test `SEC-R11-10a` passed with 1 pass, 0 fail and 0 skipped. The test verifies that `src/pages/og/[...slug].ts` enforces src/public path containment and rejects symlinks. Sanitized stdout is in `og-containment.stdout.txt`; raw stderr was empty.

## Evidence integrity

Machine-readable outcomes are in `results.json` and `lock-provenance.json`. `SHA256SUMS` covers all files in this directory except itself. Source evidence hashes are recorded in `results.json`.
