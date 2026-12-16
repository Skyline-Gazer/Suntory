# Gibbs closeout reconciliation — DEP-COMPAT P-06 and the six npm extraneous root records

## Scope and pinned identity

- Work package: `WP-L5-DEP-COMPAT`, acceptance gate `GATE-L5-DEP-COMPAT`, independent review `REV-L5-DEP-COMPAT`.
- Candidate: commit `300b08f147da1848eef3e969a14713360a092f17`, tree `cbc117c6250d320cbdde3a002b1afd57be467c36`.
- Active contract: `docs/wp-l5-dep-compat-contract-v3.md`, SHA-256 `d271e92dc37a809d29a1e1d573079ffc06e1f745dade307b04f98dadf028ba64`.
- Active activation record: `docs/contract-activation-dep-compat-2026-12-14.md`, SHA-256 `975c311e98ae75d6488d009589b6f4eb0ed3b6b1aa0c70cc17ec877b5d539fb8`.
- Prospective delta v3.1: `docs/wp-l5-dep-compat-contract-delta-v3.1.md`, SHA-256 `33c2afee0d6000352faa8b31553e69d0375d6a6a03955a3916d6f5ade9725782`. This file is prospective and has no separate activation record in the candidate tree. It changes v3 §5.3 and P-15 only and preserves P-01 through P-26.
- No active contract, candidate file, workflow, or GitHub state was modified by this reconciliation. All outputs are under `/tmp/s154-dep-p06-gibbs`.

## 1. Are the six exact root records optional-hoisting residue?

Yes. The captured candidate npm-strict evidence shows optional bundled npm hoisting residue. It does not show a genuine `invalid`, `missing`, `overridden`, or `peerMissing` dependency failure.

### Exact six root records and their nested counterparts

| Root record | Root version | Nested version under `@tailwindcss/oxide-wasm32-wasi@4.3.5` |
|---|---:|---:|
| `@emnapi/core` | `1.11.3` | `1.11.3` |
| `@emnapi/runtime` | `1.11.3` | `1.11.3` |
| `@emnapi/wasi-threads` | `1.2.3` | `1.2.3` |
| `@napi-rs/wasm-runtime` | `1.3.0` | `1.2.2` |
| `@tybys/wasm-util` | `0.10.5` | `0.10.3` |
| `tslib` | `2.9.1` | `2.8.1` |

The theme chain in the captured graph is:

`suntory-theme@6.17.0 -> @tailwindcss/vite@4.3.5 -> @tailwindcss/oxide@4.3.5 -> @tailwindcss/oxide-wasm32-wasi@4.3.5`

### Independent evidence facts

- `npm install --strict-peer-deps --registry=https://registry.npmjs.org/` exited `0` at the candidate.
- `npm ls --all --json` exited `0` at the candidate.
- The root `problems` array contains exactly six strings, all of kind `extraneous`, for the six packages above.
- Across the complete npm graph, the counts are: `invalid: 0`, `missing: 0`, `peerMissing: 0`, `overridden: 0`, `extraneous: 6`.
- The only six nodes with `extraneous: true` are the six root direct children. Each has one matching `problems` entry.
- Neither the consumer lockfile root declarations nor the shipped theme lockfile declarations contain any of the six package names.
- The lockfile marks each root record `optional: true`.
- The lockfile marks `@tailwindcss/oxide-wasm32-wasi@4.3.5` `optional: true` and lists exactly the six package names in `bundleDependencies`.
- Every nested copy under `@tailwindcss/oxide-wasm32-wasi@4.3.5` is present in the graph, non-extraneous, and lock-marked `optional: true` and `inBundle: true`.
- The nested copies satisfy the oxide-wasm dependency ranges: `^1.11.3`, `^1.11.3`, `^1.2.3`, `^1.2.2`, `^0.10.3`, and `^2.8.1`.
- `npm explain` records the root occurrences as `extraneous` and the nested occurrences as `optional bundled`.
- The resolved peer set is consistent with the theme declarations: `astro@7.4.14`, `@astrojs/mdx@8.1.6`, `@astrojs/markdown-satteri@0.4.10`, and `@astrojs/markdown-remark@7.4.0` against `^7.3.10`. A separate installed peer diagnostic reports 38 required peer requirements satisfied, 0 invalid, 0 missing, and 0 failures.
- The candidate pnpm install attempts in the captured pack exited `1` for a supply-chain policy violation and an unsupported `--trust-lockfile` option. There is no candidate-bound pnpm strict install and `pnpm list --depth Infinity` evidence in that captured pack. P-05 and the pnpm half of P-06/P-07/P-08 remain unqualified.

### Evidence bindings

| Evidence item | SHA-256 |
|---|---|
| Candidate npm graph `evidence/npm-strict/npm-ls-all.json` | `28df3638c91f2016589f292630f08c9668a6d8d283f5ef36820475137694b82c` |
| Candidate consumer `npm-strict-consumer/package-lock.json` | `fbfd9964324ce19f099db62f1c80c772314e1e1a15030a5bb166a188b0ac73d3` |
| Candidate npm verification `evidence/npm-strict/npm-strict-verification.json` | `2bbdbc42d0e72f2af644704db6d3ec13e0c09c29bdba98d88ce137e39c9af5f2` |
| Candidate npm install log `evidence/npm-strict/install.log` | `d0fc167e59f58189f41b7878627e4c4c00bc6ac2b686946dd070e9b0e539cc6b` |
| Candidate tarball `suntory-theme-6.17.0.tgz` | `f77ec195d6f163f8b2794d6624c1edc9d60848648e249f877fa6048c414b04d9` |
| Candidate archive aggregate `evidence/candidate-archive-verification.json` | `0a5d6a416a794236a777659b4227080748ae88f2d3012acb2916c7fb91c19b67` |

The candidate archive verification records `exact_tree_match: true` for 688 files at commit `300b08f147da1848eef3e969a14713360a092f17` and tree `cbc117c6250d320cbdde3a002b1afd57be467c36`.

## 2. Does active P-06 permit conditional residual-risk acceptance?

Under the active v3 text, P-06 does not contain a conditional-acceptance or residual-risk exception.

- v3 §2.3 (lines 171-173) requires `npm ls --all` and `pnpm list --depth Infinity` to exit 0 with no `invalid`, `missing`, or `extraneous` peer diagnostic attributable to the theme's declarations.
- v3 §2.5 (lines 182-184) permits explicit classification and evidence only for diagnostics that are not attributable to the theme.
- v3 §9 (lines 334-336) says every predicate is mandatory and `PASS_WITH_LIMITATIONS` may not carry any predicate except §2.2. The §2.2 Owner escalation route applies to a non-zero strict install and does not create a P-06 exception.
- v3 P-06 (line 345) states the mandatory predicate without an exception.
- v3 §10 (lines 367-376) and §11 (lines 378-383) require a verdict with no unexecuted mandatory predicate and P-01 through P-26 each evidenced.

Therefore:

1. If the six `extraneous` records are treated as attributable to the theme's declarations, active v3 prohibits conditional acceptance of P-06. No `PASS_WITH_LIMITATIONS`, waiver, or Gate-level acceptance is available.
2. If the Owner determines that these six exact npm optional-bundled hoisting records are non-theme diagnostics under §2.3 and §2.5, the existing clause permits P-06 to pass with explicit P-08 classification and independent proof. That is an attribution determination the contract does not make for the Contractor, because the records arise inside the theme's declared transitive dependency chain through `@tailwindcss/vite`.
3. If the Owner adopts the theme-attributable reading and still authorizes conditional acceptance, a narrowly scoped prospective contract delta is required. A candidate-bound v3.2 proposal is provided at `/tmp/s154-dep-p06-gibbs/wp-l5-dep-compat-contract-delta-v3.2-proposal.md`.

## 3. Proposed prospective delta

Proposal path: `/tmp/s154-dep-p06-gibbs/wp-l5-dep-compat-contract-delta-v3.2-proposal.md`

The proposal is prospective only. It does not alter the active v3 contract, does not activate v3.1, and creates no new gate, review, or governance layer. It is candidate-bound to commit `300b08f147da1848eef3e969a14713360a092f17` and tree `cbc117c6250d320cbdde3a002b1afd57be467c36`.

Exact affected clauses:

- v3 §2.3: add a candidate-bound paragraph defining the six exact Table A records as non-theme optional-bundled hoisting residue only when conditions (a) through (g) are independently verified.
- v3 §9 P-06 row: require the §2.3 conditions and P-08 classification table as additional P-06 evidence for that candidate-bound exception.
- v3 §9 P-08 evidence column: require retention of all six raw diagnostics with attribution, lock and graph proof, hashes, and no suppression.

Explicitly unchanged clauses:

- §2.5 remains the classification basis.
- §2.2 remains limited to non-zero strict installs outside the theme declaration graph.
- §2.6 and §6.1 continue to prohibit suppression, overrides, force, and resolver exceptions.
- §6.3 and all five P-17 activation duties remain binding.
- §9 preamble, §10, and §11 continue to prohibit waivers and `PASS_WITH_LIMITATIONS` outside §2.2.
- P-01 through P-05 and P-07 through P-26 remain binding.
- v3.1 remains prospective and is not amended.

## 4. Minimal interpretation and proof if no delta is adopted

If the Owner determines that the six exact records are non-theme optional-hoisting residue under existing §2.3 and §2.5, no delta is required. The following obligations remain mandatory for independent proof:

1. Bind fresh evidence to the exact candidate commit and tree, both npm and pnpm, with raw commands, exits, package-manager versions, effective configuration, relevant environment, and complete graph digests.
2. Demonstrate `npm ls --all` and `pnpm list --depth Infinity` both exit 0 at the candidate.
3. Demonstrate zero `invalid`, `missing`, `peerMissing`, and `overridden: true` anywhere in either graph.
4. Prove the six npm records are the only `extraneous` nodes and problems, that neither consumer nor theme declares them, that the oxide-wasm package is optional and lists all six in `bundleDependencies`, that each root lock entry is `optional: true`, and that every nested copy is present, non-extraneous, version-matched, range-satisfied, `optional: true`, and `inBundle: true`.
5. Demonstrate no override, resolution, force, legacy-peer-deps, strict-peer weakening, omit-peer/optional, or other environment or configuration suppression was used or present.
6. Preserve all six raw diagnostics without filtering and publish the P-08 classification table with attribution and hashes.
7. Obtain independent `REV-L5-DEP-COMPAT` review and Gate verification. Do not cite the uncommitted classifier as candidate evidence.
8. Close the pnpm gap. The six npm records do not discharge P-05 or the pnpm side of P-06/P-07/P-08.

## 5. Existing uncommitted classifier assessment

The worktree contains uncommitted changes to `scripts/lib/consumer-contract.mjs`, `scripts/lib/dep-compat-consumer.mjs`, and `scripts/wp-l5-dep-compat.test.mjs`. They are not in candidate `300b08f147da1848eef3e969a14713360a092f17` and are not accepted as evidence.

Limits of that classifier:

- It is not candidate-bound and is not present in the candidate archive manifest.
- It hardcodes the exact six root versions, nested versions, and lock paths. That is conservative and fail-closed, but it cannot adapt to changed versions without a new reviewed classifier and evidence.
- It depends on uncommitted `recordConsumerDependencyEvidence` metadata fields for the lockfile, consumer configuration, and environment snapshot. Candidate 300b08f does not provide those fields.
- It has not been exercised against the full captured candidate npm graph as independent evidence. Its tests use a sanitized fixture.
- It does not supply the missing candidate pnpm strict install and graph evidence.
- It can support a future implementation after review and commit, but it cannot substitute for candidate evidence, independent review, or an Owner decision on P-06 attribution.

## 6. P-01 through P-26 reconciliation

Legend for the final column: **continuing product requirement**, **current qualification**, **independent review**, and **historical fact** identify the role of the evidence or obligation. A row may carry more than one role.

| ID | Residue impact | Reconciliation |
|---|---|---|
| P-01 | Not directly affected. The six root records are not peer requirements. | Continuing product requirement. Current qualification must resolve the admitted range at the candidate. Independent review checks the resolution and peer evidence. |
| P-02 | Not directly affected. | Continuing product requirement. Current qualification checks exact pins and the stated invariant for `@astrojs/markdown-remark` or any bounded range. Independent review checks the manifest diff. |
| P-03 | Not directly affected. Resolved peers are consistent. | Continuing product requirement. Current qualification records `astro@7.4.14`, `@astrojs/mdx@8.1.6`, `@astrojs/markdown-satteri@0.4.10`, and `@astrojs/markdown-remark@7.4.0`. Independent review verifies both managers. |
| P-04 | Related. The strict npm install exits 0 while the six extraneous records exist. | Continuing product requirement. Current qualification has candidate npm strict install exit 0. Independent review verifies raw command, exit, and output. |
| P-05 | Not npm residue, but required. | Continuing product requirement. Current qualification is incomplete because captured candidate pnpm attempts exited 1 for policy and unsupported option. Independent review cannot pass P-05 until fresh strict pnpm evidence exists. |
| P-06 | Directly affected. Six root `extraneous` records exist and no invalid/missing/peerMissing/overridden flags exist. | Continuing product requirement. Current qualification is partial for npm and missing for pnpm. Independent review must verify attribution and classification. Genuine Owner decision is required on the §2.3/§2.5 reading or v3.2 exception. |
| P-07 | Directly affected. Raw six-record diagnostics and lock metadata must be preserved. | Continuing product requirement. Current qualification is partial because pnpm and some effective configuration and machine-verifiable peer evidence remain to be bound. Independent review verifies the complete per-manager set. |
| P-08 | Directly affected. The six records must appear in the classification table. | Continuing product requirement. Current qualification lacks an accepted candidate-bound P-08 table. Independent review verifies retention, attribution, hashes, and no filtering. |
| P-09 | Directly affected. Classification must not become suppression or an override. | Continuing product requirement. Current candidate manifest has no overrides or resolutions, and `.npmrc` has no peer suppression. The pre-existing `katex` override in `pnpm-workspace.yaml` is a baseline fact and must remain classified, not relied on. Independent review verifies the scan. |
| P-10 | Not directly affected. | Continuing product requirement. Current qualification has npm `/` builds at the candidate. Pnpm consumer build evidence is missing. Independent review verifies both managers. |
| P-11 | Not directly affected. | Continuing product requirement. Current qualification has npm `/blog/` builds at the candidate. Pnpm consumer build evidence is missing. Independent review verifies both managers. |
| P-12 | Not directly affected. | Continuing product requirement. Current qualification still needs the MDX frontmatter, component, and fenced-block assertions at the candidate for both managers. Independent review verifies rendered output. |
| P-13 | Not directly affected. | Continuing product requirement. Current qualification must bind the check source and an actual failing run at the candidate. Independent review verifies the failure. |
| P-14 | Directly affected. Fail-closed behavior must reject unproved evidence, prohibited settings, and suppression. | Continuing product requirement. Current qualification cannot rely on the uncommitted classifier. Independent review verifies four demonstrated failures at the candidate. |
| P-15 | Indirectly affected through CI invocation and diagnostic handling. | Continuing product requirement. Current qualification must verify the existing CI invocation and removal failure. v3.1 is prospective and not active. Independent review verifies the workflow evidence. |
| P-16 | Directly affected through NC-3 suppression detection. | Continuing product requirement. Current qualification must demonstrate NC-1 through NC-3 and restoration at the candidate. Independent review verifies the outputs. |
| P-17 | Directly affected. No override or suppression may support the residue classification. | Continuing product requirement. Current qualification must complete all five activation duties. Independent review verifies the enumeration and non-participation proof. The pre-existing `katex` override is a historical baseline fact, not a new correction. |
| P-18 | Not directly affected. | Continuing product requirement. Current qualification checks no unjustified range widening. Independent review verifies the declaration diff and invariant. |
| P-19 | Indirectly affected through candidate regression evidence. | Continuing product requirement. Current qualification must run existing suites at the candidate. Independent review verifies green results and R7/R8/R9 preservation. |
| P-20 | Directly affected through reuse of the existing DEP-COMPAT suite. | Continuing product requirement. Current qualification may reuse `scripts/wp-l5-dep-compat.test.mjs`. Independent review verifies no new broad framework and no skipped mandatory cases. |
| P-21 | Not affected because Family A was selected. | Family A selection is a historical fact. P-21 is not applicable unless Family B is selected. Independent review verifies the selection basis. |
| P-22 | Not directly affected. | Continuing product requirement. Current qualification checks no regression against frozen requirements. Independent review verifies the gate statement and regression set. |
| P-23 | Directly affected. Uncommitted classifier bytes are outside candidate 300b08f. | Continuing product requirement. Current qualification must verify candidate scope and keep uncommitted files out of candidate evidence. Independent review verifies the diff. |
| P-24 | Not directly affected. | Continuing product requirement. Current qualification verifies candidate `300b08f147da1848eef3e969a14713360a092f17` and tree `cbc117c6250d320cbdde3a002b1afd57be467c36`. The activation baseline `7f0c05b142bed4d1f81ee13397d99885981bfbe3` is a historical fact. Independent review verifies the dispatch record. |
| P-25 | Not affected. | Continuing product requirement. Current qualification must preserve R9 evidence and avoid substitution. Independent review verifies unchanged R9 receipt digests. The original R9 receipts are historical facts. |
| P-26 | Not directly affected. | Continuing product requirement. Current qualification must record capacity before and after each install and build. Independent review verifies the capacity logs. |

## 7. Genuine Owner decisions

1. **P-06 attribution decision.** Decide whether the six exact npm optional-bundled hoisting records are non-theme diagnostics under existing §2.3 and §2.5, or theme-attributable under §2.3 and P-06.
2. **Delta decision if theme-attributable.** If the six are theme-attributable and conditional acceptance is still desired, approve or reject the exact bytes of the prospective v3.2 proposal and authorize a separate activation record. Until then, active v3 prohibits P-06 conditional acceptance.
3. **v3.1 relationship.** Confirm whether v3.2, if approved, composes with prospective v3.1 without altering v3.1 §5.3 or P-15. v3.1 is not active in the candidate tree.
4. **Candidate and evidence boundary.** Confirm that candidate `300b08f147da1848eef3e969a14713360a092f17` is the only revision covered by this closeout and that the uncommitted classifier and tests are not candidate evidence.
5. **Pnpm closeout.** Acknowledge that P-05 and the pnpm half of P-06/P-07/P-08 remain unqualified until fresh candidate-bound pnpm strict install and `pnpm list --depth Infinity` evidence exists. The six npm records cannot discharge those obligations.
