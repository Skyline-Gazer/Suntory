# McClintock · GATE-SIMPLIFY-DECOUPLE-CI · scoped decision after independent QA

## Final prospective P-15 status

**Prospective P-15 activation prerequisites are satisfied at the scoped receipt level.** No technical blocker remains for a P-15-only prospective activation, provided the Owner accepts the disclosed `PASS_WITH_LIMITATIONS` scope and records the exact evidence tuple. No activation or acceptance is issued here.

### Verified implementation tuple

- Active base remains DEP-COMPAT v3 `d271e92d…` with activation record `975c311e…`.
- Proposed amendment remains `372f9866…`. The activation proposal is a pending request and has no effect.
- Candidate is `9504182b9da48af1dc2c553d15bc5cde9aef4677`, tree `1a26702669da7ea427a3d9c11d9a1e0131318104`, parent `03ed25f0…`.
- Exact five-file diff hashes are:
  - workflow `1c9959a8…`
  - verifier `680e6db5…`
  - verifier tests `78176394…`
  - reporter `6cd7e86c…`
  - compatibility test `77222d75…`
- Positive receipt is run `49956288143`, job `153980169047`, with proof `1b058c1b…` and bundle `1618907d…`.
- Hosted negative controls fail with their intended diagnostics. The additional 16 same-boundary receipt mutations are independently verified, all 16 reject with expected codes, and the original proof is revalidated after each. Evidence is `receipt-controls.json` at `ebb2d48484148d242951618df672e22eaf977a66ad4c47e808e8704f43636511`.
- Independent QA `qa-positive.json` at `a11e1204519a453bde86bacce84e5c3abbafb273fb269f2f8dafef38619e5a82` reports 37 of 37 machine checks passing and `PASS_WITH_LIMITATIONS`. `qa-negative.json` at `c09c70b5…` passes.
- Final binding `02ea5944…` and `final-binding.log` at `bcd14159…` confirm execution readiness and clean candidate `9504182b`. The earlier 03ed-head binding gap is resolved.
- The proof binds fresh npm graph `9b815fc0…` with lock `6cd69b2c…` and pnpm graph `ed049560…` with lock `ed3a0b01…`. No prior eight-cell graph credit is used.

### Trusted-base policy and diff

The actual five-file diff stays within the approved prospective §5 scope. It modifies the existing workflow and adds only directly necessary proof, reporter and test files. It adds no product change, dependency change, protection change, workflow, build, browser run or duplicate compatibility execution.

The original candidate-controlled trust limitation remains. The workflow and verifier cannot guarantee integrity against coordinated policy replacement. The reviewed bytes, trusted-base policy and activation record remain the trust anchor.

`equivalence.json` still contains an inaccurate “unchanged manager graphs” statement. It must be excluded from the activation tuple. `graph-comparison.json`, `qa-positive.json` and the fresh graph digests are authoritative for scope.

### Hard pre-activation boundary

Only these items remain before activation:

1. A separate explicit Owner decision on `activation-proposal.md`.
2. An activation record binding the complete tuple, including the five files, three hosted controls, 16 receipt controls, fresh graphs, QA positive and negative records, `graph-comparison.json`, final binding and its verifier log.
3. Explicit acceptance that positive QA is `PASS_WITH_LIMITATIONS`. Some original hash preimages are not retained, so those individual hashes cannot be recomputed from static evidence. If the Owner requires unconditional recomputability, those preimages become a hard blocker.

### Not P-15 activation blockers

Broader Task 5.2 remains **OPEN** and the historical and active P-15 finding for `03ed25f0` remains **FAIL CLOSED**. There is no fresh eight-cell matrix on the new graphs, no integrated-revision evidence, no cutover, no State-2 credit and no verified #154 performance goal. Those constrain broader DEP-COMPAT acceptance, integration and cutover rather than the P-15-only prospective activation.
