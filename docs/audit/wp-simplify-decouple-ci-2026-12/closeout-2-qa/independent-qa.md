# Independent targeted QA for #154 Generation 8

Scope: read-only review of the four staged qualification files and retained evidence under `$HOME/workspace/tmp/s154-final-env`. No repository edits, installs, builds, tests, replay, activation, cutover, or Gate verdict.

## Reviewed bytes

- `peer/attribution.json` — SHA-256 `6c8364a4c49e7a9473d731d5a053c862ee2292d51560d62fb90a4a4e6e2c92f8`
- `peer/attribution.md` — SHA-256 `2b458a0a9e0c30e41767bd85d342c1fc0fd0c9ea805c4583ae4653017d521df5`
- `environment/comparison.json` — SHA-256 `18ae730f9a1d38099710098fa8805ce9681c758857ee7a7de26be42b63104057`
- `environment/gc-normalized.json` — SHA-256 `7aeca636cdc8d24036b47bce650f3776df79dafa645e244163515cea931fd776`

## Findings

**Six npm residue records. PASS for the stated non-peer classification.** The staged JSON and Markdown agree on six unique root `extraneous` records. The retained raw graphs contain the same six, the theme trigger chain is supported by matching manifests, and the root residue has no path supplying a peer to the actual theme closure. The two satisfied root-residue peer edges are internal to that residue. The nested bundle resolves its two required peers to nested bundled copies in both managers. These are theme-triggered installation residue rather than unrelated non-theme P-08 records.

**Actual Tailwind version. PASS.** Both strict graphs resolve `@tailwindcss/typography@0.5.20` and `tailwindcss@4.3.5`. The installed declaration is `>=3.0.0 || >=4.0.0 || insiders`. Both parseable stable arms evaluate true against `4.3.5`.

**Complete raw peer declaration. OPEN, no waiver.** `insiders` is not valid node-semver syntax, so the complete raw declaration remains unparseable even though the actual version and both stable alternatives are established. Strict installations and graph identity prove resolution under the tested managers. They do not convert the invalid token into a machine-verifiable full-range result. Non-peer classification of the six residue records does not resolve this separate P-07 evidence limitation.

**Strict graphs and environment control. PASS for graph identity after declared normalization, with limitations.** Both strict installs and graph commands exited zero. Independent recomputation confirmed the stated npm graph equality after substituting the isolated run roots and expanding `<CONSUMER>` to `<RUN_ROOT>/consumers/npm`. Both sides serialize to SHA-256 `84df016f03fb04503dba6d34068e5b96157766742a0556a4848325df63920476`. Both normalized npm graph summaries serialize to SHA-256 `eb975dbba1ae1a21220262fbc04cf90ff8d5a5d6b1ed95b7a9a7778a52f144fd`. The pnpm graph comparison is already equal.

`comparison.json` still records 22 passing and four failed checks. Two failures are the physical-root path differences reconciled by `gc-normalized.json`. The remaining differences are npm `color` configuration and an extra npm CLI update notice in stderr. These do not alter strictness or resolution, but the comparison is not zero-difference. The control captured its own environment and does not retroactively establish the environment of the earlier matrix run.

The attribution's prior-file hashes bind private originals. The published `followup.*` files are sanitized evidence extracts, as disclosed in `closeout-2/README.md`.

## Disposition

The non-peer classification and strict graphs prove the actual resolved Tailwind version `4.3.5` and the two stable-arm predicates. They do not prove that the complete raw range is parseable or machine-verifiable. That predicate remains open without waiver. No final Gate or activation disposition is issued.
