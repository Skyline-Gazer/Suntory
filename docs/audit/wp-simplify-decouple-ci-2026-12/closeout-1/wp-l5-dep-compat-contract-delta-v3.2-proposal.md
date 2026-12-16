# WP-L5-DEP-COMPAT prospective delta v3.2 — candidate-bound npm optional-hoisting residue

**Status: `PROPOSAL_ONLY` — not approved, not activated, and not in force.**

Requires exact-byte Owner approval and separate activation. This proposal does not alter `docs/wp-l5-dep-compat-contract-v3.md` (SHA-256 `d271e92dc37a809d29a1e1d573079ffc06e1f745dade307b04f98dadf028ba64`), `docs/wp-l5-dep-compat-contract-delta-v3.1.md` (SHA-256 `33c2afee0d6000352faa8b31553e69d0375d6a6a03955a3916d6f5ade9725782`), or `docs/contract-activation-dep-compat-2026-12-14.md` (SHA-256 `975c311e98ae75d6488d009589b6f4eb0ed3b6b1aa0c70cc17ec877b5d539fb8`).

Preserve `GATE-L5-DEP-COMPAT`, `REV-L5-DEP-COMPAT`, the five P-17 activation duties, and P-01 through P-26 except as expressly amended below. This delta composes with prospective v3.1 without amending v3.1. It does not approve or activate v3.1. It creates no new gate, review, or governance layer. It is not a blanket waiver and does not authorize `PASS_WITH_LIMITATIONS`.

## Candidate-bound scope

This delta applies only to candidate commit `300b08f147da1848eef3e969a14713360a092f17`, tree `cbc117c6250d320cbdde3a002b1afd57be467c36`, and only to the six exact npm root `extraneous` records listed in Table A. It does not apply to any other candidate, package, version, manager, diagnostic, or graph.

The candidate evidence binding is:

| Evidence item | SHA-256 |
|---|---|
| Candidate npm graph `evidence/npm-strict/npm-ls-all.json` | `28df3638c91f2016589f292630f08c9668a6d8d283f5ef36820475137694b82c` |
| Candidate consumer `npm-strict-consumer/package-lock.json` | `fbfd9964324ce19f099db62f1c80c772314e1e1a15030a5bb166a188b0ac73d3` |
| Candidate npm verification `evidence/npm-strict/npm-strict-verification.json` | `2bbdbc42d0e72f2af644704db6d3ec13e0c09c29bdba98d88ce137e39c9af5f2` |
| Candidate npm install log `evidence/npm-strict/install.log` | `d0fc167e59f58189f41b7878627e4c4c00bc6ac2b686946dd070e9b0e539cc6b` |
| Candidate tarball `suntory-theme-6.17.0.tgz` | `f77ec195d6f163f8b2794d6624c1edc9d60848648e249f877fa6048c414b04d9` |

### Table A — exact six records

The root install paths are `node_modules/<package>`. The nested install paths are `node_modules/@tailwindcss/oxide-wasm32-wasi/node_modules/<package>`.

| Package | Root version | Nested version under `@tailwindcss/oxide-wasm32-wasi@4.3.5` |
|---|---:|---:|
| `@emnapi/core` | `1.11.3` | `1.11.3` |
| `@emnapi/runtime` | `1.11.3` | `1.11.3` |
| `@emnapi/wasi-threads` | `1.2.3` | `1.2.3` |
| `@napi-rs/wasm-runtime` | `1.3.0` | `1.2.2` |
| `@tybys/wasm-util` | `0.10.5` | `0.10.3` |
| `tslib` | `2.9.1` | `2.8.1` |

The attributed chain is:

`suntory-theme@6.17.0 -> @tailwindcss/vite@4.3.5 -> @tailwindcss/oxide@4.3.5 -> @tailwindcss/oxide-wasm32-wasi@4.3.5`

## Exact amendments

### 1. v3 §2.3 — add the candidate-bound classification paragraph

Amend `docs/wp-l5-dep-compat-contract-v3.md` §2.3 (lines 171-173) by appending after the existing text:

> **Candidate-bound classification for npm optional-bundled hoisting residue.** For candidate `300b08f147da1848eef3e969a14713360a092f17`, tree `cbc117c6250d320cbdde3a002b1afd57be467c36` only, the six exact root `extraneous` records in Table A are non-theme diagnostics for §2.3 and P-06 when, and only when, all of the following are independently verified from raw candidate-bound evidence:
>
> (a) `npm install --strict-peer-deps` and `npm ls --all` both exit 0, and no node in the complete npm graph reports `invalid`, `missing`, `peerMissing`, or `overridden: true`.
>
> (b) The only nodes with `extraneous: true` and the only non-empty `problems` entries are the six exact records in Table A, each matching its root graph node and root diagnostic.
>
> (c) Neither the consumer manifest nor the shipped theme manifest or lockfile declares any of the six packages.
>
> (d) The consumer lockfile marks each root record `optional: true`, marks `@tailwindcss/oxide-wasm32-wasi@4.3.5` `optional: true`, lists exactly the six package names in `bundleDependencies`, and marks every nested copy under that package `optional: true` and `inBundle: true`.
>
> (e) Every nested copy is present and non-extraneous in the graph, matches the nested version in Table A, and satisfies the oxide-wasm dependency range.
>
> (f) No prohibited resolver configuration, override, resolution, force, legacy-peer-deps, strict-peer weakening, omit-peer or omit-optional setting, or environment suppression is present or relied on.
>
> (g) All six raw diagnostics are retained without filtering and appear in the P-08 classification table with attribution to the optional bundled oxide-wasm chain and with evidence hashes.
>
> If any condition (a) through (g) is absent, unparseable, inconsistent, or not independently verified, P-06 fails. This paragraph does not apply to any other diagnostic, package, candidate, manager, or version. It does not waive P-06 and does not authorize `PASS_WITH_LIMITATIONS`.

### 2. v3 §9 P-06 row — bind the evidence

Replace the P-06 row at line 345 with:

| P-06 | No theme-attributable `invalid`/`missing`/`extraneous` peer diagnostic. For candidate `300b08f147da1848eef3e969a14713360a092f17` only, the six Table A records are non-theme when every §2.3 condition (a) through (g) is independently verified. | 2.3 | `npm ls --all`, `pnpm list --depth Infinity`, both exits; raw six-record graph and lock evidence; §2.3 (a) through (g) verification; P-08 classification table |

### 3. v3 §9 P-08 row — require retention and attribution

Replace the P-08 row at line 347 with:

| P-08 | Non-theme diagnostics classified and evidenced | 2.5, 2.3 | Classification table retaining all six raw Table A diagnostics with attribution, lock and graph proof, hashes, and no suppression |

## Explicitly unchanged clauses

- v3 §2.2 remains limited to non-zero strict installs whose sole demonstrated cause is outside the theme's declaration graph. It is not a route for this residue because both strict installs must exit 0 for this delta to apply.
- v3 §2.5 remains the classification basis. The delta does not broaden §2.5 beyond the exact Table A records and conditions.
- v3 §2.6 and §6.1 continue to prohibit manufactured compatibility, suppression, overrides, resolutions, forced installation, and consumer patches.
- v3 §6.3 and all five P-17 activation duties remain binding.
- v3 §9 preamble, §10, and §11 remain binding. No predicate is waived and `PASS_WITH_LIMITATIONS` remains unavailable except §2.2.
- P-01 through P-05 and P-07 through P-26 remain binding without amendment.
- v3.1 remains prospective and unchanged. If both deltas are separately approved and activated, they apply cumulatively.

## Mandatory evidence and independent proof

Approval of this proposal does not discharge any predicate. At the exact candidate, the independent Gate and `REV-L5-DEP-COMPAT` must verify:

1. Both npm and pnpm strict installs and complete graphs. The six npm records do not discharge P-05 or the pnpm side of P-06/P-07/P-08.
2. The exact six npm records and their nested counterparts, with raw diagnostics retained and no filtering.
3. Every §2.3 condition (a) through (g), including the lockfile optional and bundled metadata, the absence of overrides and suppression, and the absence of invalid, missing, peerMissing, or overridden flags anywhere.
4. The P-08 classification table with attribution and hashes.
5. All remaining P-01 through P-26 evidence, including the five P-17 duties and the current candidate-bound regression, build, MDX, capacity, and write-scope evidence.
6. Independent review of the exact candidate and the exact activated delta bytes. A green test file or an uncommitted classifier cannot discharge these obligations.

## Effect of approval and activation

If this delta is approved byte-for-byte and separately activated, it resolves only the P-06 attribution of the six Table A records for the exact candidate. It does not create a new acceptance route, does not waive P-06 for any other record, does not change the package, and does not authorize release, publication, deployment, or merge.
