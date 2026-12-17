# Independent contract review · Averroes · #154

**Verdict: PASS for the exact prospective amendment bytes only.** No activation, implementation credit, P-15 closure or Gate Owner verdict follows.

### Exact-byte bindings

| Artifact | SHA-256 |
|---|---|
| `p15-03ed/p15-delta.md` | `372f986617253a4d4990a468e152c3edbbf80dad828950feb36d6d760f3c4eab` |
| `r9/docs/wp-l5-dep-compat-contract-v3.md` | `d271e92dc37a809d29a1e1d573079ffc06e1f745dade307b04f98dadf028ba64` |
| `apply-3/docs/wp-l5-dep-compat-contract-delta-v3.1.md` | `33c2afee0d6000352faa8b31553e69d0375d6a6a03955a3916d6f5ade9725782` |
| `r9/.github/workflows/build.yml` | `00849d6d2a72a0938121ba8f4114e24b4add9adad016acb5b4aa334a8ab45062` |
| `successor-03ed/review/gate-owner.md` | `a3901917a0ad0e21be001f4f71eaa8ed787efeba83e993fbd8ac65322d049c1a` |

### Clauses and consistency

- `p15-delta.md:3,5-9` retains v3 §5.3’s guarded `run_package_tests` invocation while adding independent expected-applicability classification, execution proof outside the producer path, reviewed mandatory assertions, and fail-closed rejection of missing, skipped, invalid, replayed or mismatched evidence. This closes the prior “job success or shell source equals execution” gap.
- `p15-delta.md:11-15` adds Outcome 5 §5.4 controls for invocation removal, guard removal, bypass, and wrong tree, graph, artifact and attempt, with restoration and independent re-verification. It binds evidence to the repository, run, attempt, producer, environment, exact packed inputs, commit/tree and merge identity.
- `p15-delta.md:17-21` stays within the bounded existing-CI scope, preserves P-01–P-26 including P-17 and P-23, and conditions v3.1 substitution on separate activation while carrying these requirements through it. It matches Gate Owner Option 1 and introduces no weakening.
- Current `build.yml:162-223` still contains only the guarded invocation. It has no independent verifier or machine-readable proof enforcement, so active P-15 remains **FAIL**, positive execution remains **UNVERIFIED**, and Task 5.2 remains open.

### Remaining gaps and limits

No material contract-text defect was found. Before activation, the bounded implementation must define and review the proof schema, canonical mandatory assertion identities, and the existing-CI mechanism that distinguishes exact-candidate proof from merged-revision evidence without duplicating builds or browser runs. The delta correctly acknowledges that a candidate-controlled workflow cannot guarantee integrity against coordinated policy replacement, so trusted-base review and blocking on unverified policy remain necessary.

Independent QA reviewed the exact bytes read-only. No tests, edits, implementation, remote actions, subdelegation or activation occurred, and no routing failure was encountered.
