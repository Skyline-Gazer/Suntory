# GATE-SIMPLIFY-DECOUPLE-CI interim closeout assessment

**Role.** Incumbent accountable independent Gate Owner for `GATE-SIMPLIFY-DECOUPLE-CI` under `WP-SIMPLIFY-DECOUPLE-CI`.

**Routing.** `group/free-deepseek` exclusively. No routing failure occurred.

**Authority limit.** This is an interim read-only closeout assessment. It grants no activation, integration, cutover, release, deployment, main promotion, protection change, or lifecycle advancement authority.

## Overall disposition

**FAIL CLOSED for activation and final acceptance.**

Prerequisite readiness is partial. Task 5.3 is independently evidenced complete, and the strict npm and pnpm install and graph checkpoints pass. Mandatory closeout remains blocked by DEP-COMPAT P-06, the failed pnpm packed-consumer build, the incomplete pnpm base and locale build matrix, and activation-dependent predicates that cannot be credited before authorized activation.

State-2 is not achieved. No lifecycle advancement is granted. Final acceptance is not granted.

## Per-predicate dispositions

| Predicate | Verdict | Independent basis |
|---|---|---|
| Historical I4E recovery of primary capture and probe identities and provenance | **PASS** | Exact originals are recovered and rehashed. The primary capture is `23811e478e51380d4721eafb971a710d737b39e224e6271662d93f0a3730dcd7`. The primary probe is `46f7f5b1226e5e103d75d1f2e4b53e38df2ad22bc58e59f1bb503e5f67e2c700`. This is provenance and identity recovery only. No historical Gate PASS is inherited. |
| Historical I4E record classification | **PASS** | The original contractor receipt `170e389923544f12cbe6bf6340f0b3d6e3c08b5a6490583060c0707264b23b6f` is authenticated as the round-1 receipt. It remains stale as current qualification evidence and cannot qualify the final candidate. The missing or inaccessible round-3 Gate receipt and verdict remain missing or inaccessible. No replacement was reconstructed. |
| Task 5.3 current-candidate qualification | **PASS** | Fresh evidence at candidate `300b08f147da1848eef3e969a14713360a092f17`, tree `cbc117c6250d320cbdde3a002b1afd57be467c36`, covers I4E, both bases, non-English default, nested paths, containment, collisions, real enumeration, genuine packing, packed consumer behavior, and all nine required suites. The suites report 45 of 45 tests passing with no skips. The recovered primary identities close the historical §1/A3 identity gap. No Task 5.3 predicate remains open. |
| Task 5.2 strict npm and pnpm install and graph checkpoint | **PASS** | npm strict install and graph inspection exit 0. pnpm strict install and official-registry graph inspection exit 0 with zero invalid, missing, extraneous, or overridden records. No policy-suppression flag was used in the successful strict commands. |
| DEP-COMPAT P-06 | **UNVERIFIED** | The npm graph retains exactly six root `extraneous` records with zero invalid, missing, peerMissing, or overridden records. They are optional bundled npm hoisting residue on the theme chain `suntory-theme@6.17.0 -> @tailwindcss/vite@4.3.5 -> @tailwindcss/oxide@4.3.5 -> optional @tailwindcss/oxide-wasm32-wasi@4.3.5`. Active DEP-COMPAT v3 has no waiver or conditional-acceptance route for P-06. The prospective v3.2 proposal is proposal-only and is not approved or active. |
| Task 5.2 complete parity matrix | **FAIL** | The required manager and base parity matrix is incomplete. The fresh pnpm packed-consumer build at `/` with default locale `zh-cn` exits 1. The remaining pnpm `/blog/` and base and locale cells were not completed. Task 5.2 cannot be marked complete. |
| Owner condition of no genuine dependency or runtime failure | **FAIL** | The pnpm packed-consumer MDX build exits 1 while rendering `/og/en-bundle.png`. `@takumi-rs/core` cannot load the native Linux binding and the WASM fallback is absent. The installed native package directory and symlink exist, so the observed build failure is a genuine runtime failure. No causal link to the six npm records is established. |
| Prospective activation-dependent predicates for R8.5, R8.3, R9 v1.3, and DEP-COMPAT v3.1 | **UNVERIFIED** | These predicates depend on authorized activation and fresh evidence at the activated scope and integrated revision. They cannot be credited now. |

### Task 5.3 tracking statement

Task 5.3 is independently evidenced complete at the exact candidate identity. OpenSpec tracking may mark task 5.3 complete. This permission does not alter historical records, inherit a historical Gate PASS, or authorize any other task or lifecycle transition. No tracking file was edited by this assessment.

## Verified evidence basis

All supplied `SHA256SUMS` manifests verified without mismatch for the recovery, reconciliation, Godel, and Averroes review bundles.

| Evidence | SHA-256 |
|---|---|
| `/tmp/s154-i4e-recovery-curie/report.md` | `eb9793645ab9cc3f1b297ab3e7ed58ef40798e5ef91b5cfcc9b98e201a8f1ad3` |
| `/tmp/s154-i4e-recovery-lagrange/report.md` | `fe0c54e69c6f05c6aa898d95df33de42698cb0c6b7778851efad472e16b3a05d` |
| `/tmp/s154-dep-p06-gibbs/report.md` | `bf2d4ccc1cfd4759387e50ea053a792939c76c732957d3271eb0543a08717008` |
| `/tmp/s154-dep-p06-godel/report.md` | `e77d7708adbf357ff1928d38591d2e52a717d27c82e3b0ddb184e2c895828e88` |
| `/tmp/s154-closeout-review/review.md` | `1795334cfd30f922955ae1cdac0487f5202f5e7c6ec9a11838a0762a45785800` |
| `/tmp/s154-dep-p06-gibbs/wp-l5-dep-compat-contract-delta-v3.2-proposal.md` | `d38f13743e523c18ef54d09e2cb280c55e30498dafeba7f1df902af1aa1b1171` |
| `/tmp/s154-dep-p06-godel/evidence/builds/pnpm/zh-default-root/build.stderr` | `485091f7e4d8cfd20bf3c686b02848a6dbf10e01a3db37a94deb1c037d31ef38` |

The candidate archive observed in the evidence is `candidate-300b08f1.tar`, SHA-256 `98cd68cd9ab1bbe6dd6ba64e12ab1bf205b317f861346e30d9f94fabc85f942d`. It matches candidate commit `300b08f147da1848eef3e969a14713360a092f17` and tree `cbc117c6250d320cbdde3a002b1afd57be467c36`.

## Consolidated Owner decision package

### Exact prospective activation package

The following identities were verified directly from Git objects. This package is prospective. Possession of these exact digests does not activate any byte and does not authorize a tuple.

| Item | Exact identity or SHA-256 |
|---|---|
| Candidate commit | `300b08f147da1848eef3e969a14713360a092f17` |
| Candidate tree | `cbc117c6250d320cbdde3a002b1afd57be467c36` |
| Candidate archive | `98cd68cd9ab1bbe6dd6ba64e12ab1bf205b317f861346e30d9f94fabc85f942d` |
| Approved prospective archive commit | `43ff878452cde0899900c26301d3fb353c1b0477` |
| Approved prospective archive tree | `e75fb329f08dc028c1bfdf14c43384632dd4fe00` |
| Active DEP-COMPAT contract `docs/wp-l5-dep-compat-contract-v3.md` | `d271e92dc37a809d29a1e1d573079ffc06e1f745dade307b04f98dadf028ba64` |
| Active DEP-COMPAT activation `docs/contract-activation-dep-compat-2026-12-14.md` | `975c311e98ae75d6488d009589b6f4eb0ed3b6b1aa0c70cc17ec877b5d539fb8` |
| Prospective DEP-COMPAT v3.1 delta | `33c2afee0d6000352faa8b31553e69d0375d6a6a03955a3916d6f5ade9725782` |
| Prospective R8 v1.6 delta | `e052da32d5f4353ce708bf5fadf4fb6f05a5cae2956e35d7c1e7d1f41a6bb5e4` |
| Prospective R9 v1.3 delta | `9dec5309660603800c0b36033c7ddff04e93cc4f05e548ddd78718a5ac03cde9` |
| Prospective amendments manifest | `5f03613880aa28bfb3408520459c221f07e704a7303169bf1a84a4b81ab7bb39` |
| Prospective native manifest | `26ed221167a55fb24a222cd50fc9d000c2e9c351d98cde66129c237ce2cbe789` |

All contract and OpenSpec paths below are relative to `docs/audit/wp-simplify-decouple-ci-2026-12/apply-3/` at commit `43ff878452cde0899900c26301d3fb353c1b0477`.

| Prospective contract path | SHA-256 |
|---|---|
| `docs/wp-l5-dep-compat-contract-delta-v3.1.md` | `33c2afee0d6000352faa8b31553e69d0375d6a6a03955a3916d6f5ade9725782` |
| `docs/wp-l5-r8-contract-delta-v1.6.md` | `e052da32d5f4353ce708bf5fadf4fb6f05a5cae2956e35d7c1e7d1f41a6bb5e4` |
| `docs/wp-l5-r9-contract-delta-v1.3.md` | `9dec5309660603800c0b36033c7ddff04e93cc4f05e548ddd78718a5ac03cde9` |

| Six-file OpenSpec manifest path | SHA-256 |
|---|---|
| `openspec/changes/simplify-decouple-ci/.openspec.yaml` | `5c00dcd8a89b3f105c0b1c4fc480ea45c421f18c75618b11d1458ea2b5d6a939` |
| `openspec/changes/simplify-decouple-ci/design.md` | `d7b03d806629e5ab4ebf233eafea46647ce77c8d38672f6380e01dcc35b3c324` |
| `openspec/changes/simplify-decouple-ci/proposal.md` | `c881c327f498d46da8cf3063ccf3f1a4d0719697fd789e3905ef5df823d406d0` |
| `openspec/changes/simplify-decouple-ci/specs/ci-qualification/spec.md` | `6fc364b3d726a3041a976fd7393ae801b72e7baff705da644233cde2e2216cdf` |
| `openspec/changes/simplify-decouple-ci/specs/node-runtime-compatibility/spec.md` | `161d24fa4b1cf05953990df47f7a0c700b56d23ecb42d3ca62ee1982ec6908fc` |
| `openspec/changes/simplify-decouple-ci/tasks.md` | `0d0a7e866cef9a5a5f052a32d069497d44f5154de775a06440014df792069672` |

The prospective v3.2 proposal is outside this activation package and is not active. Any Owner approval of v3.2 would require immutable approved bytes and exact digests before it could enter a new tuple.

The integration tuple is also not fixed or authorized. After activation prerequisites close, the integration tuple must separately capture the PR, destination tip `B`, head `H`, tested merge `M` and reviewed tree, reviewed policy digests, required contexts and app, latest run attempts and evidence, independent review closure, and explicit Owner authorization.

### Remaining blockers and genuine Owner decisions

1. **Resolve DEP-COMPAT P-06 attribution.** The Owner must determine whether the six exact npm optional-bundled hoisting records are non-theme diagnostics under active §2.3 and §2.5, or theme-attributable and therefore prohibited by active P-06. The Contractor cannot make this Owner attribution determination.
2. **Choose the P-06 route if theme-attributable.** The Owner may approve or reject the exact prospective v3.2 bytes and, if approved, authorize a separate activation record. No conditional acceptance is available under active v3. The proposal is not approved by this assessment.
3. **Reconcile contract composition.** Any approved v3.2 route must state how it composes with prospective v3.1 and preserve P-01 through P-26 and all five P-17 activation duties.
4. **Resolve the pnpm runtime failure and complete parity evidence.** A successful pnpm packed-consumer MDX build and the missing pnpm base and default-locale matrix are required. If remediation changes candidate bytes, the affected predicates require fresh candidate-bound qualification and a new tuple.
5. **Withhold activation authorization until blockers close.** No activation tuple or integration tuple is authorized by this assessment.

### Required cutover sequence after blockers close

1. Record exact-byte Owner approval and separate activation records for each authorized delta. Existing terms remain governing until those records exist.
2. Reconcile protections, trusted policy, reviewed baseline, current refs, and the approved inventory. Preserve existing PR, dev, and main protections and all three app-15368 contexts.
3. Rehearse rollback and negative controls before activation, including base-only advance, same-app guard deletion, cancellation, overlapping integrations, and post-read drift. Require independent refusal on every mismatch.
4. Activate only the exact approved deltas. Do not activate v3.2 unless separately approved and recorded.
5. Obtain independent review closure and separate explicit Owner authorization for the exact integration tuple. Serialize qualifying integrations sharing a base or evidence dependency from final recheck through actual push reconciliation.
6. Immediately before merge, re-read and match the live PR, destination tip `B`, head `H`, tested merge `M`, ordered parents and tree, policy digests, required contexts and app, latest complete attempts and results, independent review closure, and authorization. Use exact `H` and a merge commit with ordered parents `B,H` and the reviewed tree. Do not substitute squash or rebase.
7. Independently verify the actual integrated commit `I`, push event, SHA, tree, parents, policy, required CI, and applicable evidence. Union candidate and push scope. Recover cancellations only by rerunning the original immutable event tuple. Never credit a missing revision.
8. Remove duplicate enforcement only after replacement evidence is complete and independently verified. Any drift stops progression and requires reconciliation or rollback.

### Post-activation predicates

Before any final acceptance, fresh evidence must establish the activated R8.5 and R8.3 scope, R9 v1.3 integration and removal behavior, DEP-COMPAT v3.1 integration and P-15 behavior, the candidate and push scope union on the actual integrated revision, unchanged protections and three contexts, absence of cancelled, skipped, or absent mandatory outputs, and all applicable candidate-bound evidence at the integrated commit. Any unmet predicate requires fail-closed refusal.

### Rollback procedure

1. Stop progression immediately on scope, trust, result, context, policy, or runtime drift.
2. Restore stronger prior checks through reviewed revert and retain Node 24 and independent failure behavior.
3. If activated wording conflicts with prior wiring, block until a superseding amendment is approved and recorded.
4. Revert font, notice, and lock changes together. Isolate cache changes with clean misses or supported pins.
5. Never revert `#163` through CI.
6. Preserve every receipt and activation record. Requalify only affected predicates after restoration.

## Gate identity and lifecycle boundary

This assessment creates no new Gate or review identity. `GATE-SIMPLIFY-DECOUPLE-CI`, `GATE-L5-DEP-COMPAT`, `GATE-L5-R8`, `GATE-L5-R9`, `REV-L5-DEP-COMPAT`, and all historical records retain their existing identities and jurisdictions.

The verified evidence establishes partial prerequisite readiness. It does not establish final acceptance, State-2 status, platform atomicity, or authority for activation, integration, cutover, release, deployment, main promotion, or lifecycle advancement.
