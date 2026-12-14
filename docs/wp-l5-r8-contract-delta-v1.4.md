# R8 amendment proposal — delta v1.4 (Node-version execution clause)

- **Status:** PROPOSED — awaiting Project Owner approval. Not in force.
- **Revision:** 2. Revision 1 was the 111-line file with sha256 `4f740b5d…`. This revision supersedes
  it: revision 1 defined the required Node version by reference to the workflow's matrix condition and
  omitted the negative-control preservation the Owner requires, so it did not satisfy the approval
  conditions and is not activated. The Owner's instruction was to return a revised proposal and its
  complete digest for explicit approval before activation.
- **Target path in the repository:** `docs/wp-l5-r8-contract-delta-v1.4.md`
- **Supersedes:** `docs/wp-l5-r8-contract-delta-v1.3.md` §6 "Acceptance condition", and only the
  clause naming the Node version.
- **Prepared by:** GC, 2026-12-14. **Authority:** Owner directive §A.4 ("If the effective contract
  cannot be satisfied without normative clarification, prepare a minimal amendment and obtain
  explicit Project Owner approval"), and the Owner's R8 decision of 2026-12-14.
- **Binding identity:** the digest of this file as approved. Altered text is a new proposal.

## 1. Existing normative predicate (delta v1.3 §6, verbatim)

> With the corrected assertion, the packed-theme R8.3 test passes at the candidate **and** at
> the candidate merged onto `dev` `2b0b1cb5`, on Node 22 and Node 24. All other R8 outcomes
> remain as accepted in round 2. The defect must be demonstrated RED first: the corrected
> assertion run against the uncorrected candidate must fail for the same reason it now
> passes (wrong-surface selection), and pass once corrected.

## 2. Why it cannot be satisfied as written

The packed-theme step is configured to run on one Node version only:

`.github/workflows/build.yml`:

```yaml
      - name: Test multilingual feeds and sitemap from the packed theme
        if: matrix.node == 22
        run: bash scripts/r8-packed-test.sh
```

On the Node 24 leg the step is therefore **skipped**, and a skipped step never executes the
assertion. The predicate requires a pass "on Node 22 and Node 24"; no revision of the product can
satisfy it while the workflow gates the step to Node 22.

Authoritative step-level evidence, read from the Actions API (`.../actions/runs/<id>/jobs`,
`steps[].conclusion`), not from job conclusions:

| Run | Revision | Node 22 packed step | Node 24 packed step |
|---|---|---|---|
| `49074198271` | `2b0b1cb5e` (dev, R8 integration) | `failure` | `skipped` |
| `49076753868` | `c8c1c2170` (dev, corrected assertion) | `success` | `skipped` |
| `49138965444` | `352e4388e` (current dev) | `success` | `skipped` |

The job conclusion on the Node 24 leg is `success` in all three runs, because the job succeeded
without that step. Reading the job conclusion as proof that Node 24 passed the packed test is the
error the directive records, and it is the error the consolidated report made.

## 3. Proposed replacement (delta v1.4 §6)

> With the corrected assertion, the packed-theme R8.3 test passes at the corrected candidate and at
> the corrected candidate integrated onto `dev`.
>
> **Node 22 is the designated mandatory execution environment for this test.** The condition is
> discharged only by a step-level `success` conclusion on a Node 22 run at the revision being
> adjudicated. The required version is fixed by this clause; it is not the version whichever CI
> matrix leg happens to run, and it does not change if the workflow's gating changes — such a change
> would require an amendment to this clause.
>
> **Node 24 packed-theme execution is outside the mandatory R8 acceptance scope.** A Node 24 leg
> neither satisfies nor fails this condition. A leg on which the step is skipped must never be
> recorded as a pass for it.
>
> This is a deliberate reduction in mandatory execution-environment coverage. It is not a finding
> that Node 22 and Node 24 provide identical compatibility evidence, and no equivalence may be
> inferred from it.
>
> **Existing Node 24 Build, Check and every other applicable acceptance requirement are unchanged**
> and continue to be adjudicated on their own terms.
>
> All other R8 outcomes remain as accepted in round 2.
>
> RED is required, and is the reproduction of the historical incorrect surface-selection assertion:
> the corrected assertion run against the uncorrected candidate must fail for the same reason it now
> passes (wrong-surface selection), and pass once corrected. That historical failure is a defect in
> the test's surface selection, not a product defect, and must not be presented as one.
>
> The correction does not weaken the controls. The existing negative controls for canonical-URL
> correctness and for locale isolation must still be present, must still exercise the violation each
> one names, and must still fail when that violation is introduced. A control that passes without
> exercising its violation does not satisfy this clause.

## 4. Technical justification

The substantive obligation the clause was reaching for is that the corrected assertion is genuinely
executed and genuinely passes at the revisions under adjudication. That is established by step-level
`success` at the corrected integration revision and at the current integrated revision.

The defect being corrected is in the contract's wording, not in the product: the clause names a
version on which the workflow does not run the step. Changing the workflow so the clause becomes true
would be a product/CI change outside this workstream's authorised scope, and would be changing the
product to satisfy an incorrect contract sentence — the mirror image of §A.2's "Do not modify product
behaviour solely to satisfy an incorrect test assertion".

Why Node 22 rather than Node 24 is designated: it is the leg that has actually executed the step at
every revision with surviving evidence, and the Owner has designated it explicitly. This proposal
does not assert that the two versions are interchangeable, and the clause says so, because the
difference in coverage is real and is being accepted deliberately rather than argued away.

## 5. Affected acceptance predicates

| Predicate | Effect |
|---|---|
| R8.3 packed-theme execution (delta v1.3 §6) | Node 22 fixed as the mandatory environment; step-level conclusion required |
| "Node 24 passed the packed test" | Withdrawn as a predicate; recorded as an inaccurate statement |
| Node 24 packed-theme execution | Outside mandatory R8 acceptance scope |
| Node 24 Build, Check and other applicable requirements | Unchanged |
| R8.3 assertion correctness (surface selection by canonical locale) | Unaffected |
| Negative controls (canonical URL, locale isolation) | Unaffected, and explicitly required to remain meaningful |
| R7 4.3 root/default-locale llms surfaces | Unaffected |
| Feeds, sitemap, translation requirements | Unaffected |
| Candidate and integration revision requirements | Unaffected |
| "No unrelated mandatory assertion removed or weakened" | Unaffected — no assertion is removed |

## 6. Required targeted verification after approval

1. Re-adjudicate R8.3 under `GATE-L5-R8` at the **corrected integration revision** `c8c1c2170`,
   requiring a step-level Node 22 `success` from run `49076753868`.
2. Re-adjudicate at the **current integrated revision** `352e4388e`, requiring a step-level Node 22
   `success` from run `49138965444`.
3. Record the historical failure at `2b0b1cb5e` (run `49074198271`) as the RED reproduction of the
   incorrect assertion, explicitly not as a product defect.
4. Confirm at each adjudicated revision that the canonical-URL and locale-isolation negative controls
   are present, exercise the violation they name, and fail when it is introduced; record the
   command, the exit status and the observed failure.
5. If any revision lacks surviving step-level evidence, execute a targeted replay against that exact
   revision with a genuine packed consumer build, and label it a **newly executed historical-revision
   replay**, never a recovered historical execution.
6. Any predicate that remains without evidence stays `UNVERIFIED`. A skipped mandatory step is never
   `PASS`.
7. Correct the Node 24 statement in the archive through an append-only errata.

## 7. What approval binds

Approval binds **this file's digest**. A subsequently altered clause is a new proposal and needs its
own approval. Approval of the direction is not approval of changed text.
