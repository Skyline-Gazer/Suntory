# Averroes Generation 8 interim independent review

**Reviewer.** Averroes  
**Routing.** `group/free-deepseek` only. No routing failure occurred.  
**Candidate.** Commit `a8bbb30e3f58a4df48a367c47e36264880d94108`, tree `39bda937ab9784502880768ee7171aab466a7278`.  
**Scope.** Read-only review of the staged closeout-2 proposal, current-candidate matrix, peer evidence, R9 first-failure evidence, and existing controls. No repository edits, cleanup, tests, builds, installs, I4E replay, implementation, activation, or delegation were performed. This is an interim report. The matrix verdict is withheld and no Gate verdict is issued.

## Summary

| Area | Interim disposition | Basis |
|---|---|---|
| Proposal and active P-06 boundary | **REVISION_REQUIRED** | Staged design adds dependency rejection and an inventory exception beyond active DEP-COMPAT v3 P-06 and P-08. No active amendment authorizes that change. |
| Pack, installed data, and eight builds | **Verified for current candidate** | Pack, installed theme bytes, graphs, and all eight build outputs were independently checked. This does not close R9, P-06/P-07, scope, or I4E reuse. |
| R9 and OG route | **BLOCKED** | The R9 package-boundary run exits 1 before tests execute because `R9_LOCK_SHA256` is stale. The OG route change has only containment-test evidence and lacks shown write-scope authorization. |
| Peer evidence | **BLOCKED / P-07 pending** | Residue-internal peer edges are outside the theme closure. Tailwind's peer range is unparseable by standard semver. The npm diagnostic classification contains only six distinct messages, not 18, and remains theme-triggered optional-bundle hoisting residue. P-07 environment evidence is still separate and in progress. |
| Matrix verdict | **WITHHELD** | Pending closure of the proposal/P-06 boundary, R9 lock pin, P-07 environment evidence, scope authorization, and peer/range disposition. |

## 1. Stage and governing-contract binding

The staged proposal manifest verifies all six staged OpenSpec files. The manifest-verified design is at `closeout-2/proposal/openspec/changes/simplify-decouple-ci/design.md`, SHA-256 `083eba083b50be2c539c1c1d078f9f62553157fa66f07c7e19ab97a795a78d3d`.

Active governing documents remain:

- `docs/wp-l5-dep-compat-contract-v3.md` SHA-256 `d271e92dc37a809d29a1e1d573079ffc06e1f745dade307b04f98dadf028ba64`
- `docs/contract-activation-dep-compat-2026-12-14.md` SHA-256 `975c311e98ae75d6488d009589b6f4eb0ed3b6b1aa0c70cc17ec877b5d539fb8`

Active §2.3 and P-06 prohibit theme-attributable `invalid`, `missing`, or `extraneous` **peer** diagnostics. P-08 applies only to diagnostics not attributable to the theme. Active v3 has no waiver route or conditional-acceptance route outside §2.2.

Staged `design.md:103` is wider in two material respects. It rejects theme-attributable invalid or missing **dependencies** in addition to peer diagnostics, and it creates an exception for "independently proven non-peer residue in the exact Owner-reviewed candidate inventory." Neither change is in active v3, and the staged files do not identify a separately approved and activated contract amendment. The design therefore cannot be treated as a restatement of active P-06. It needs prospective wording that preserves P-06/P-08 exactly, or a separately approved and activated narrow contract delta. Any unclaimed disposition must remain fail-closed.

## 2. Current-candidate matrix verification

Evidence root: `$HOME/workspace/tmp/s154-final-matrix/runs/gen8-a8bbb30e`.

Identity bindings independently verified:

- `candidate/source.tar` SHA-256 `584ad7f6ee126c26204eea896b08d188df6676361f3a80cdc129db1dee8b785d`, byte-identical to `git archive` for candidate `a8bbb30e...`.
- Pack `pack/suntory-theme-6.17.0.tgz` SHA-256 `c5f5402e8d8173e8a6e604083a717a8fbd3efb58763c85e4afa2db08939736b7`, 608010 bytes, 318 safe regular-file entries.
- Pack `package.json` SHA-256 `287089f68a22c86043e70132efd446e4df7724e723149010d09e785b39ffe615`.
- Pack integration bundle SHA-256 `c219983f2f0b8c4a1ae4b572577e7e76893c67a762684362b2192769fdf02410`.
- Every packed `dist/` file matches the candidate source `dist/` file.
- The installed `suntory-theme` package in both npm and pnpm consumers has the same package and integration hashes. The pnpm duplicate path reflection resolves to the same installed package.

Strict install and graph observations independently checked from raw evidence:

- npm install exited 0 with `--strict-peer-deps` and official registry. `npm ls --all --json` exited 0 with zero `invalid`, `missing`, `overridden`, or peer-missing flags and exactly six root `extraneous` records. The same six versions and names appear in lockfile and graph.
- pnpm add exited 0 with `--strict-peer-dependencies`, official registry, and private store. `pnpm list --depth Infinity --json` exited 0 with zero `invalid`, `missing`, `extraneous`, `overridden`, or peer-missing flags. The only non-registry resolution is the candidate tarball's local `file:` dependency for `suntory-theme`.

All eight build cells exited 0. Each output has 224 files, the expected default-locale and secondary-locale routes, expected canonical base, exact attachment bytes at locale-isolated paths, rendered MDX frontmatter/component/fence markers, and three valid 1200x630 OG PNGs. Aggregate inventories independently reproduced the recorded digests:

| Cell | Aggregate SHA-256 |
|---|---|
| `npm-en-root` | `dcae9832699e44ac6bd3ffc41efcec65f43a41da72077b820e8629009260645f` |
| `npm-en-blog` | `7a24d3fc00d4ce33fe41ec0f971f5f0cdddde5a62b7eea713ea1e7a39fabb2d0` |
| `npm-zh-cn-root` | `441fb6e3decbe1f1b838c44b62144922b39f872ee86e103cb708514e63078fac` |
| `npm-zh-cn-blog` | `17ed7f3701bf8dd7c41e4c74eafcc685c56fce82ace43f83ed7db84c316db9b5` |
| `pnpm-en-root` | `e5ef832df377905934b40b48c8020ac6e948dece17d24088b5234cb8327e3711` |
| `pnpm-en-blog` | `c411f22d6478777837b27849209f2b37023b3f9b930f7d1f4fa51cee358680cc` |
| `pnpm-zh-cn-root` | `5cbafbc1399aa9c6d0f797fe60f165827567747412d85634ff4012c4219d6c78` |
| `pnpm-zh-cn-blog` | `ee13e528670ef8688eb05c13142c67fad03f28fbc86f862ab30f8ead69f3b6eb` |

This independently verifies the current candidate's pack, installed bytes, graphs, and eight build outputs. The run directory has no separate top-level aggregate manifest. Integrity is distributed through the runner/verifier records and command ledger.

## 3. R9 RED/first-failure and OG code

At `a8bbb30e`, `scripts/lib/consumer-contract.mjs:279-280` still binds `R9_LOCK_SHA256` to `9e4cc5c6ad92a09f8e2a97099fa47724e38ec0dd79fc7e44e0d2a8c64f3d7d06`. Actual `pnpm-lock.yaml` SHA-256 is `2378a83d26d8245a167d0c1f8dc4c2ba72ab2e926d7b2fd68c40474a36d25176`.

`$HOME/workspace/tmp/s154-final-r9/evidence/summary.json`, SHA-256 `dd9b378178bf96473362298bd93396e1d90a7f4e27bde7755d7ed64977e28b5c`, records that `SUNTORY_R9_CONSUMER_E2E=1` package-boundary execution exited 1 at `scripts/lib/consumer-contract.mjs:verifyPackingLock`, called from `scripts/package-boundary.test.mjs:59`. It executed zero tests. The package-boundary stdout confirms the actual/expected hash mismatch. The separate `SEC-R11-10a` containment test passed, but it does not execute the R9 consumer transitions or OG image-rendering assertions.

The candidate delta from `300b08f147da1848eef3e969a14713360a092f17` contains only:

- `src/pages/og/[...slug].ts`, moving static `takumi-js/response` import resolution into `GET` through `requireFromTheme()`
- `scripts/package-boundary.test.mjs`, adding npm/pnpm starter PNG metadata and `sharp().stats()` checks for `/` and `/blog/`

The changed OG source is outside DEP-COMPAT v3 §5 permitted scope, which forbids `src/**` product behaviour. The staged closeout-2 evidence does not show separate Owner authorization or an approved amendment for that route change. P-23 remains unresolved. Because the route change alters packed product bytes, historical I4E PASS cannot be inherited. I4E reuse still requires an exact final candidate, unchanged attachment/locale inputs, a fresh genuine pack, and fresh candidate-bound evidence for every affected predicate.

## 4. Peer evidence

Reviewed evidence:

- `$HOME/workspace/tmp/s154-final-peer/results.json`, SHA-256 `10ef8cfaa53a05768a2fb95ca5b1d08db1574487957cc9e9fee6e4ff92587293`
- `$HOME/workspace/tmp/s154-final-peer/report.md`, SHA-256 `f64f8ab0f9449455e213abfa97e8d96b3e06e315686c1d67d47bc197fcf3c4b4`
- `$HOME/workspace/tmp/s154-final-peer/analyze.mjs`, SHA-256 `c2572942a87e23a8b0f59242356062e393d4b33c401e52fdd9b6910e4f9c11b8`
- `$HOME/workspace/tmp/s154-final-peer/SHA256SUMS`, SHA-256 `d13c61d6a037947ae5cbd9d575ad674bc8ac149f6609f7c7a2666b9d76479b21`

The listed checksum manifest verifies all listed peer artifacts.

### Residue-internal peer edges outside the theme closure

Independently confirmed in the npm install. The six root `extraneous` packages are not the theme closure's nested copies. The theme closure resolves `@tailwindcss/oxide-wasm32-wasi` to nested bundled copies, including `@napi-rs/wasm-runtime@1.2.2`. The root npm residue contains `@napi-rs/wasm-runtime@1.3.0` plus root `@emnapi/core@1.11.3` and `@emnapi/runtime@1.11.3`.

The root residue package `@napi-rs/wasm-runtime@1.3.0` has two peer declarations, for root-residue `@emnapi/core` and `@emnapi/runtime`, whose ranges are satisfied by the root versions. Both edges are internal to root residue and outside the theme closure. No theme-closure peer edge resolves to root residue. The analyzer's `rootResiduePeerSupplyCount: 0` for the theme closure is therefore independently supported. These edges do not remove the separate fact that the six root `extraneous` records arise from theme-triggered optional-bundle hoisting.

### Tailwind peer range

`@tailwindcss/typography@0.5.20` is a direct dependency in the theme closure and declares:

`tailwindcss: ">=3.0.0 || >=4.0.0 || insiders"`

The actual installed and resolved Tailwind version is `4.3.5` for both managers. Node require cross-check resolves that version. Strict npm and pnpm installs exit 0, and neither manager graph reports this peer as invalid.

The installed npm/semver 7.8.6 parser nevertheless returns `validRange: null` and `satisfies("4.3.5", range): false`. The range is therefore unparseable by standard semver. Actual resolution and package-manager acceptance do not produce the machine-verifiable range proof required by §3.1 and P-01/P-07. This is a theme-closure compatibility proof failure. It does not itself become a manager graph diagnostic, so its current-contract disposition belongs to peer/range proof rather than a P-06 graph diagnostic.

### npm diagnostic classification

Raw `npm ls --all --json` contains six distinct `root.problems` strings, all `extraneous`, for `@emnapi/core@1.11.3`, `@emnapi/runtime@1.11.3`, `@emnapi/wasi-threads@1.2.3`, `@napi-rs/wasm-runtime@1.3.0`, `@tybys/wasm-util@0.10.5`, and `tslib@2.9.1`. pnpm has zero diagnostic records.

The analyzer reports `rawDiagnosticCount: 18`, `themeAttributable: 12`, and `unclassified: 6`. That count is a repeated-view count. It counts the six root-problem strings, the same six graph-node problem views, and six `residue.root` checks. There are six distinct raw diagnostic messages. The report label "raw diagnostics 18" should be corrected to avoid overstating the raw npm output.

The six records are one provenance class: npm root hoisting residue from the optional bundled dependency graph below `suntory-theme -> @tailwindcss/vite -> @tailwindcss/oxide -> @tailwindcss/oxide-wasm32-wasi`. Three root versions differ from the nested bundled copies and all six nested copies satisfy their declared ranges. None is declared by the consumer root. They are not classifiable as unrelated non-theme diagnostics under P-08.

The analyzer's P-06 and P-08 outcomes remain `BLOCKED`. That is consistent with the absence of an approved active exception or Owner-reviewed candidate inventory. The record must remain theme-attributable and fail-closed unless the governing contract is changed through proper approval and activation.

### P-07

The peer report labels P-07 `PASS_WITH_LIMITATION` because the matrix ledger records no full install-time environment snapshot. That limitation does not close P-07 at mandatory Gate scope. The separate environment controls are reported as in progress and were not counted as complete in this interim review.

## 5. Existing control evidence boundary

The controls evidence under `$HOME/workspace/tmp/s154-final-controls/evidence` is bound to `a8bbb30e...` and the same candidate archive hash. Direct-function P-13/P-14/P-16 checks pass, including four distinct fail-closed messages and NC-1 through NC-3 with restoration checks. Static P-15 wiring passes, but removal-of-invocation proof is explicitly unproved because no candidate-bound CI mutation/run or equivalent workflow-diff proof is present. P-17 enumeration covers nine files and records only the two pre-existing `katex` overrides with no suppression or force flag. Independent graph proof remains required. These controls do not close P-07, P-06, P-15, or Gate acceptance.

## 6. Required closure before matrix verdict

1. Revise staged design wording to match active P-06 and P-08 exactly, or approve and activate a narrow contract delta with no unqualified exception.
2. Resolve the stale `R9_LOCK_SHA256` against the actual current lockfile and rerun qualification at the final exact candidate. Preserve the failed attempt.
3. Supply separate authority for the `src/**` OG change, or keep P-23 blocked and obtain a fresh eligible route.
4. Produce a valid machine-verifiable disposition for the Tailwind peer range and the theme-triggered npm extraneous residue under the active contract.
5. Complete the pending P-07 environment evidence and any remaining mandatory predicates.
6. Rebind I4E reuse to the final candidate and prove every affected predicate with current-candidate evidence.

**Interim conclusion.** The current-candidate pack, installed bytes, graphs, and eight builds are independently verified. The proposal still needs revision against active P-06, R9 still fails at its stale lock pin, the OG source change lacks shown scope authorization, peer proof remains blocked, and P-07 is incomplete. The matrix verdict remains withheld. No activation, cutover, or Gate decision is made.
