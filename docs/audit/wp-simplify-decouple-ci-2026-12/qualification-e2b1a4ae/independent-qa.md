## Kierkegaard — Independent reconciliation, Task 5.2

**Decision: P-17’s five duties are supported for `e2b1a4ae`. P-18–P-26 have substantial reusable evidence. Task 5.2 remains OPEN.**

One material contract issue remains alongside the previously identified evidence gaps. Active R9 §3 Outcome 1 still requires the guarded `run_package_tests` invocation. The candidate delegates R9 to `qualification.yml`, while R9 v1.3 remains inactive. Successful qualification establishes execution parity but cannot independently authorize that substitution.

### 1. Candidate and authority

| Identity | Verified value |
|---|---|
| Candidate | `e2b1a4ae47684fac51dd3716cba8b425ddfed830` |
| Tree | `3ba4681b27ca387902423de7d392a005fca70f3e` |
| #154 baseline | `b6eec48002f4f186b0afa840c81d1a737a90c020` |
| Baseline tree | `12a1dcdfd74375906357e23fb3cd3f72faf45722` |
| DEP-COMPAT v3 | `d271e92dc37a809d29a1e1d573079ffc06e1f745dade307b04f98dadf028ba64` |
| Repository lock | `2378a83d26d8245a167d0c1f8dc4c2ba72ab2e926d7b2fd68c40474a36d25176` |

Applicable sources: [active v3 contract](https://github.com/Skyline-Gazer/Suntory/blob/e2b1a4ae47684fac51dd3716cba8b425ddfed830/docs/wp-l5-dep-compat-contract-v3.md), [five-duty activation](https://github.com/Skyline-Gazer/Suntory/blob/e2b1a4ae47684fac51dd3716cba8b425ddfed830/docs/contract-activation-dep-compat-2026-12-14.md), [limited P-15 activation](https://github.com/Skyline-Gazer/Suntory/blob/e2b1a4ae47684fac51dd3716cba8b425ddfed830/docs/contract-activation-dep-compat-p15-2026-12-17.md).

### 2. P-09 / P-17 — five duties

| Duty | Independent finding | Assessment |
|---|---|---|
| 1. Complete enumeration | Root and starter manifests, `.npmrc`, workspace, lockfile and five workflows inspected. Exactly two representations of one retained override. | Supported |
| 2. Per-entry classification | `pnpm-workspace.yaml:8–9` declares `katex: ^0.19.1`. `pnpm-lock.yaml:184–185` records it. Both are pre-existing. | Supported |
| 3. No participation | Actual root and isolated consumer graphs confirm the relevant MDX peer resolutions independently of the KaTeX selector. | Supported |
| 4. No introduction or modification | Override blocks unchanged against historical implementation and #154 baselines. No new participating selector, relocation or replacement found. | Supported |
| 5. No dependency on retained override | Both strict consumer installations resolve successfully without the repository workspace override. Their consumer locks contain no override block. | Supported |

**Actual graph evidence**

| Resolution | Repository | Hosted npm | Hosted pnpm |
|---|---|---|---|
| Graph SHA-256 prefix | `231e57e0` | `a5c0a6c9` | `933ce854` |
| Astro | 7.4.14 | 7.4.14 | 7.4.14 |
| MDX | 8.1.6 | 8.1.6 | 8.1.6 |
| Markdown Satteri | 0.4.10 | 0.4.10 | 0.4.10 |
| Markdown Remark | 7.3.10 | 7.4.0 | 7.4.0 |
| Direct KaTeX | 0.19.1 | 0.19.1 | 0.19.1 |

The consumer graphs also contain independently resolved KaTeX `0.16.47`. This strengthens the evidence that repository-wide KaTeX enforcement was absent. The inspected MDX `8.1.6` edges satisfy all three declared peer constraints.

Source: [#175 hosted Build](https://github.com/Skyline-Gazer/Suntory/actions/runs/50025692453/job/154222553587), reconstructed proof bundle SHA-256 `747867a4ee17ab18dfe4ebb18632e0ec011c648989c22cf6ce6ebea40f158599`.

**P-09 qualification:** No prohibited resolver configuration or suppression was found in the scanned candidate inputs. `scripts/lib/consumer-contract.mjs:396–402` inherits the subprocess environment. Complete runtime non-suppression evidence remains coupled to the P-07 capture gap.

### 3. P-18–P-26 disposition

| Predicate | Assessment | Evidence and remaining boundary |
|---|---|---|
| P-18 | **Supported** | Family A exact MDX, Satteri and Starlight pins retained. Astro remains exact `7.4.14`. #154 adds exactly pinned font dependencies without widening the compatibility range. |
| P-19 | **Supported execution** | Actual hosted R7, R8, R9, security, publication, strict DEP-COMPAT and browser regressions passed. |
| P-20 | **Supported** | Existing suites reused. No replacement broad regression framework found. |
| P-21 | **N/A** | Family A remains selected. Historical selection and current declarations agree. |
| P-22 | **Pending Gate** | No observed regression in the reviewed regression set. Active R9 wiring conflict and remaining evidence gaps prevent unconditional closure. |
| P-23 | **Supported within historical scope** | Original DEP-COMPAT implementation changed 15 paths, zero under `src/`. Current #154 changes require their separate approved scope. |
| P-24 | **Supported** | Historical baseline movement and current delivery baseline independently reconciled. |
| P-25 | **Supported** | Original Gate and Review receipt bytes independently hashed, correction verified, historical failures preserved. |
| P-26 | **Supported for measured executions** | Hosted and v1 before/after capacity readings verified. Preserve failed attempts and distinguish sampled minima from continuous peak measurement. |

#### P-19/P-20 regression receipts

| Hosted job | Verified results |
|---|---|
| [Check 154210514974](https://github.com/Skyline-Gazer/Suntory/actions/runs/50025692453/job/154210514974) | Security 27/27, zero skipped |
| [Qualification 154210432223](https://github.com/Skyline-Gazer/Suntory/actions/runs/50025692453/job/154210432223) | I4C/D 22/22, base-path and R7 16/16, R9 boundary 27/27, publication 9/9 |
| [Build 154222553587](https://github.com/Skyline-Gazer/Suntory/actions/runs/50025692453/job/154222553587) | R8 root, packed and comparison assertions, mandatory DEP-COMPAT 24/24, Playwright 71 passed |

Qualification log SHA-256 `8cda8a820e8d16c51ab0be392470401c95f10231ce7b1c34fc539fcdf6a5b5fa`.

Retain the qualification job’s synthetic merge identity `2b2cfe97`, whose tree matches the candidate. P-15 separately executed at the exact candidate head.

#### P-23/P-24 baseline reconciliation

- Phase 1 baseline `7f0c05b1`, tree `e179712a`.
- Actual DEP-COMPAT implementation baseline after PR #147 `e400ae24`, tree `898958db`.
- Accepted historical DEP-COMPAT candidate `0afed8ff`, tree `4d42e55f`, identical to merge `52d75df7`.
- Current #154 baseline `b6eec480`, tree `12a1dcdf`.

Verified `git diff --name-status` output digests:

| Comparison | Paths | SHA-256 |
|---|---:|---|
| `e400ae24..0afed8ff` | 15 | `b2b5fe54e4e9e6d970fb15c8c57b28769207065de914d43b4edb712bb9e442b0` |
| `b6eec480..e2b1a4ae` | 43 | `dbde8267de1b1eed214d206800618d67ba03ec6312874682df9b46ff83492a5a` |

The latter includes five `src/` paths. Preserve their #154 provenance separately from the historical DEP-COMPAT write-scope finding.

### 4. P-25 — original R9 receipts

I located and recomputed the authoritative historical Git blobs independently of the previous `03ed25f0` evidence package.

| Original evidence | Immutable commit | SHA-256 |
|---|---|---|
| R9 Gate receipt | `1c9756b903e2921eea93f52b2899a33d09e4970e` | `a8db5723be0a6efca881eca6bbd91d991c369fefe513861295e1b53d95a365fc` |
| R9 Gate verdict | `1c9756b903e2921eea93f52b2899a33d09e4970e` | `6ac87ea5fa6f85827bd45bebbe41982b81a726acdecb4d05584637fa7fdadc70` |
| R9 independent review | `9de1088076394858b25d186baa4534937cb6c9f3` | `93c18e612df7bc28d9a5eeac71fe26d0c33ff92584fa0955bacdf11267ad7788` |
| External correction manifest | `07af954f24d58f224355a2bdb905ea06fc500b65` | `1941fe551bb87f738fb72f25d9ddfff0dedacbb63f430f2063f7aa92bf269f78` |

Historical paths:

- `receipts/gate-l5-r9-rd2/receipt.json`
- `receipts/gate-l5-r9-rd2/VERDICT.md`
- `receipts/rev-l5-r9-review.json`
- `receipts/admin/r9-receipt-self-digest-correction-2026-12-14-manifest.json`

**Preserve the original self-digest defect.** The Gate receipt’s embedded self-hash is incorrect. The external correction correctly binds both authoritative original blobs. Its own manifest entry contains `PLACEHOLDER`; use the independently recomputed external digest above.

I also recomputed all six earlier December 13 Gate/Review receipt hashes from the retained continuity backup. Preserve round-1 failure and the round-2 O-03 withdrawal under the [historical reconciliation](https://github.com/Skyline-Gazer/Suntory/blob/f1f62c5addc2cab4745e139c440df9b3b1df7c32/docs/audit/wp-l5-pre-alpha-2026-12/reports/r9-readjudication-digest-reconciliation-2026-12-13.md).

The subsequent `03ed25f0` corrected private manifest independently verifies **73/73** entries. Its scope remains separate from original R9 acceptance.

#### P-26 capacity

| Execution | Paired measurements | Minimum observed availability |
|---|---:|---:|
| Hosted P-15 Build | 8 | 90,442,129,408 bytes |
| Hosted Qualification | 36 | 90,220,118,016 bytes |
| Independent npm v1 | 5 plus initial/final | 50,888,104 KiB |

Every hosted pair matched the same operation label. All 12 v1 capacity records contained successful `df -h /` and `df -Pk /` readings. No capacity stop was observed in these executions.

### 5. Control reuse and successor risks

| Evidence | Reuse decision |
|---|---|
| Original R9 receipts, correction and baseline identities | Reusable historical facts |
| Family A selection and unchanged KaTeX classification | Reusable subject to unchanged declarations, selectors and graph relationships |
| [Archived P-07 native semantics](https://github.com/Skyline-Gazer/Suntory/blob/04b9cd939166e621efa763e9a7d703df9f3266cb/docs/audit/wp-simplify-decouple-ci-2026-12/successor-03ed/p07-analysis.json) | Reusable for identical manager versions, literal declaration and resolved version |
| Hosted P-13/P-14 failures | Verified for `e2b1a4ae` |
| Hosted #176–179 | Verified for `e2b1a4ae` only |
| [Historical NC restoration controls](https://github.com/Skyline-Gazer/Suntory/tree/90d731e020d00f1671eb59b703104a051c25d134/docs/audit/wp-simplify-decouple-ci-2026-12/closeout-2/controls) | Reusable methodology. Checker changed materially, so fresh restoration evidence remains necessary |
| Owner-approved npm v1 | Exactly four observations and 32 assertions. No successor or hosted-graph credit |
| Archived pnpm matrix | Strong path-only equivalence evidence. Preserve distinct graph identities and existing authorization boundary |

**Specific successor risks for Singer**

1. **Checker or enforcement changes** invalidate inherited NC and P-14 applicability. Exercise explicit `resolutions`, weakened environment enforcement and individual restoration checks.
2. **Proof producer, reporter, workflow, guard or test-identity changes** require fresh exact-revision P-15 execution and applicable mutation controls. The earlier invalid-proof fixtures establish coverage design only.
3. **Tarball, lockfile, resolver, manager or registry changes** require fresh dependency attribution and graph-bound qualification. Preserve both npm failures and exclude damaged v2.
4. **R9 harness changes** require renewed affected transition and artifact evidence. The current successor already changes the packing-lock digest and strengthens OG assertions relative to `b6eec480`.
5. **CI wiring changes** remain subject to active R9 §3 Outcome 1. The inactive v1.3 amendment cannot supply authority. Euclid should retain this explicit Gate hold.
6. **Capacity evidence** follows each real execution. Historical free-space readings cannot establish future admission or consumption.

### Final recommendation

Archive P-17’s five-duty reconciliation, P-18, P-19 execution, P-20, P-21, historical P-23/P-24, original P-25 and measured P-26 as independently supported findings.

Keep **P-09 runtime completeness, P-07, per-control restoration, P-22 and active R9 wiring disposition open**. Preserve the Owner’s four-cell authorization, historical failures, 12/26 ledger and all lifecycle locks.

Read-only review completed. No replay, repository changes, archive writes, external messages or authorization transfers.
