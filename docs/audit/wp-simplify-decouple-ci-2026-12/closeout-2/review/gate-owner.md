# GATE-SIMPLIFY-DECOUPLE-CI Generation 8 prerequisite assessment

**Role.** Incumbent accountable independent Gate Owner.

**Routing.** `group/free-deepseek` exclusively. No routing failure occurred.

**Scope.** Read-only prerequisite assessment at Generation 8 candidate `a8bbb30e`. No repository edits, cleanup, tests, builds, installs, network actions, activation, integration, or I4E replay were performed. This is not a final Gate verdict and grants no activation, cutover, integration, release, or lifecycle credit.

## Overall disposition

**BLOCKED. Prerequisite acceptance is not established.** The current matrix is complete at the exact candidate, but R9 qualification stops on a stale lock pin, P-06 through P-08 remain unresolved, P-15 lacks candidate-bound proof, and closeout QA is still forthcoming. No historical verdict is inherited.

## Candidate and evidence identity

| Item | Verified value |
|---|---|
| Candidate commit | `a8bbb30e3f58a4df48a367c47e36264880d94108` |
| Candidate tree | `39bda937ab9784502880768ee7171aab466a7278` |
| Parent | `300b08f147da1848eef3e969a14713360a092f17` |
| Candidate delta | `scripts/package-boundary.test.mjs`, `src/pages/og/[...slug].ts` |
| Candidate archive | `584ad7f6ee126c26204eea896b08d188df6676361f3a80cdc129db1dee8b785d` |
| Matrix tarball | `c5f5402e8d8173e8a6e604083a717a8fbd3efb58763c85e4afa2db08939736b7` |
| Matrix verification | `757743c45b5b0f473a883e948d93a845439e086639604318f249bafafd6e6038` |
| Peer analysis | `10ef8cfaa53a05768a2fb95ca5b1d08db1574487957cc9e9fee6e4ff92587293` |
| R9 results | `2fa1267f3ba93b47cbfc21bb8b80f33a8088c04304eeb9de5f0d7d4abaf72222` |
| Closeout preliminary QA | `220bf78f233559ff78192678fe3bf636419a83b007d317cbae5196888182b385` |

All inspected case manifests verified. The candidate archive excludes four dirty worktree files: `openspec/changes/simplify-decouple-ci/tasks.md`, `scripts/lib/consumer-contract.mjs`, `scripts/lib/dep-compat-consumer.mjs`, and `scripts/wp-l5-dep-compat.test.mjs`. Their content is not candidate evidence.

## Established current evidence

### Generation 8 package-manager matrix

The eight-cell matrix covers npm and pnpm at `/` and `/blog/`, with default locales `en` and `zh-cn`. All eight builds exit 0 with a present `dist`, MDX frontmatter, component and fence assertions, valid OG PNGs, actual base/locale routes, attachment isolation, capacity records, and exact tarball binding. Matrix verification reports 105 checks passed and zero failures.

The matrix run records source-dirty state before and after, while also proving the exact candidate archive and using that archive. It qualifies the exact committed candidate only. It does not qualify the four excluded worktree files.

### R9 narrow containment observation

The targeted `SEC-R11-10a` OG containment test passes 1/1. That isolated result covers only the containment assertion. It does not establish the R9 package-boundary, transition, integrity fallback, or user-preservation predicates.

### Controls bundle

The controls bundle records direct P-13, P-14, P-16 and P-17 preparation observations. P-16 restoration checks restore the isolated fixtures exactly and leave the check source unchanged. These are supporting observations only. They do not replace candidate-bound installed-consumer, CI, or independent QA evidence.

## Blockers and unresolved predicates

### 1. R9 lock verification stops before tests

The candidate `pnpm-lock.yaml` is `2378a83d26d8245a167d0c1f8dc4c2ba72ab2e926d7b2fd68c40474a36d25176`. The committed executable harness constant `R9_LOCK_SHA256` in `scripts/lib/consumer-contract.mjs:279-280` is stale at `9e4cc5c6ad92a09f8e2a97099fa47724e38ec0dd79fc7e44e0d2a8c64f3d7d06`.

`SUNTORY_R9_CONSUMER_E2E=1 ... node --test scripts/package-boundary.test.mjs` exits 1 at `verifyPackingLock` before executing any test. Tests executed: 0. npm and pnpm transitions, integrity fallback, single-package behavior, and user preservation remain unqualified.

No inspected contract or activation record freezes the lock digest. The stale value is executable harness state. It nevertheless requires a candidate correction and renewed qualification because candidate evidence must bind exact bytes. A worktree-only patch cannot qualify under candidate `a8bbb30e`.

**Scope decision required.** The Owner must choose whether to keep `a8bbb30e` fixed and record R9 blocked, or authorize a new committed candidate that corrects the lock expectation and explicitly decides whether the protected dirty harness changes are included. Any new candidate requires fresh affected qualification.

### 2. P-06 and P-08 remain unresolved for the six npm root records

Fresh strict npm and pnpm installs and graphs exit 0. The npm graph retains exactly six root `extraneous` records:

`@emnapi/core@1.11.3`, `@emnapi/runtime@1.11.3`, `@emnapi/wasi-threads@1.2.3`, `@napi-rs/wasm-runtime@1.3.0`, `@tybys/wasm-util@0.10.5`, and `tslib@2.9.1`.

Each has a nested bundled copy under optional `@tailwindcss/oxide-wasm32-wasi@4.3.5`, and every nested declared range is satisfied. Two internal peer edges supplied by root residue are also satisfied: root `@napi-rs/wasm-runtime@1.3.0` to `@emnapi/core@1.11.3` and `@emnapi/runtime@1.11.3`. Those satisfied peer edges do not remove the six root `extraneous` diagnostics.

The peer analysis blocks P-06 and P-08. It records one theme-closure peer-range result per manager marked `invalid_range` by its semver check for `@tailwindcss/typography`'s `tailwindcss` range `>=3.0.0 || >=4.0.0 || insiders`; pending QA must resolve that result. It also reports zero classified diagnostics and six unclassified root-record views.

Active DEP-COMPAT v3 (`d271e92dc37a809d29a1e1d573079ffc06e1f745dade307b04f98dadf028ba64`) P-06 rejects theme-attributable `invalid`, `missing`, or `extraneous` peer diagnostics and provides no waiver or `PASS_WITH_LIMITATIONS` route. P-08 does not accept theme-attributable diagnostics.

The closeout-2 design revision at `083eba083b50be2c539c1c1d078f9f62553157fa66f07c7e19ab97a795a78d3d` is a proposal. It differs from approved prospective design `d7b03d806629e5ab4ebf233eafea46647ce77c8d38672f6380e01dcc35b3c324`. No evidence inspected establishes its separate approval or activation, and it cannot displace active v3.

**Scope decision required.** The Owner must determine whether these six exact root records are theme-attributable under active P-06 or independently proven non-peer residue outside P-06 and P-08. If acceptance requires new wording, an exact approved contract delta and separate activation record are needed before it can govern. A proposal or design note supplies no activation credit. Changing the dependency outcome so the records disappear would require a new candidate and fresh graphs.

### 3. P-07 follow-up and QA are pending

The peer analysis labels P-07 `PASS_WITH_LIMITATION` because the full install-time environment snapshot is absent and the matrix ledger records `env_overrides=null`. Active v3 P-07 is mandatory, and the carve-out in §2.2 does not apply to P-07. The pending follow-up must close that gap. The label in the analyzer is not a Gate PASS.

QA is forthcoming. P-08 classification, the semver result above, P-15 candidate-bound invocation and removal behavior, and independent verification of the controls remain open. No preliminary QA result is treated as final.

### 4. P-15 still lacks candidate-bound proof

Active DEP-COMPAT wiring is present in `.github/workflows/build.yml` and referenced files exist. The isolated guard harness demonstrates expected behavior on a dummy fixture. Missing evidence remains for a candidate-bound CI run showing the DEP-COMPAT check executed and for proving invocation or guard removal fails CI. The P-15 active predicate is not complete from static wiring alone.

## Scope boundaries

- **Candidate boundary.** Only exact commit `a8bbb30e` and its archive are qualified by the matrix. The four dirty files are excluded. If any is intended for acceptance, it must enter a new committed candidate and be requalified as applicable.
- **Proposal boundary.** The closeout-2 proposal, prospective DEP-COMPAT v3.1, and all activation-dependent requirements supply no current acceptance or activation credit.
- **I4E boundary.** No I4E replay or sufficiency determination was performed. The candidate changes shipped OG route bytes. Neither the generic matrix nor the narrow OG containment test establishes I4E equivalence or candidate-bound reuse. No historical I4E verdict is inherited.
- **Upstream boundary.** The upstream Takumi/Astro/Vite report is bound to prior candidate `300b08f`, not `a8bbb30e`, and supplies background research only.
- **Operations boundary.** This assessment authorizes no implementation, cleanup, tests, builds, protection change, PR, integration, activation, cutover, deployment, main promotion, or lifecycle progression.

## Minimum Owner actions

1. Decide the scope of a new R9 correction candidate and whether the dirty harness changes are included, or keep `a8bbb30e` frozen and R9 blocked.
2. Decide P-06/P-08 treatment for the six exact npm root records. Require an approved and separately activated contract change if active v3 does not authorize the disposition.
3. Require the P-07 environment follow-up, full QA, peer-range resolution, and candidate-bound P-15 evidence before prerequisite completion.
4. Preserve every existing receipt and verdict. Any new candidate requires exact identity, fresh affected evidence, independent verification, and a separate authorization boundary.

No activation credit is granted.
