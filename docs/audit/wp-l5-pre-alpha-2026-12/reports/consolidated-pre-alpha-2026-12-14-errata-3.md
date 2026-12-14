# Errata — R8 delta v1.4 revision 2 approved (2026-12-14)

Appended under the archive's append-only policy. Nothing already archived is modified or removed; this
record states Owner approval of the R8 Node-matrix contract amendment and supersedes one section of
errata-2 on that point only.

## What was approved

On 2026-12-14 the Project Owner approved **R8 contract delta v1.4, revision 2**, bound to the digest
of the proposal at `dispatch/wp-l5-r8-contract-delta-v1.4-proposal.md`:

- SHA-256 `055092e7f3238679535bacdbe5d6948e4c38567603fa48574e95af4578cc2ca9`
- 141 lines

That approved text is the effective R8 contract wording for the **Node-matrix execution clause**
(packed-theme mandatory environment and Node 24 scope). It replaces the delta v1.3 §6 acceptance
condition that required packed-theme pass on both Node 22 and Node 24.

## Supersession

The closing section of `consolidated-pre-alpha-2026-12-14-errata-2.md` stated that amendment of the
frozen R8 contract for Node-matrix coverage was still awaiting Project Owner approval. That statement
was accurate when errata-2 was archived. It is superseded on that point only by this record. Errata-2
remains otherwise in force, including its CI step-level evidence and its correction of the
consolidated closeout's Node 24 packed-step statement.

## Effective clause (summary)

As approved in delta v1.4 revision 2:

- **Node 22** is the fixed mandatory execution environment for the packed-theme R8.3 test; the
  condition is discharged only by a step-level `success` on Node 22 at the revision under
  adjudication.
- **Node 24 packed-theme execution** is outside mandatory R8 acceptance scope; a leg on which the
  step is skipped must never be recorded as a pass for that condition.
- **Node 24 Build, Check**, and every other applicable acceptance requirement unchanged; each remains
  adjudicated on its own terms.
- **No compatibility equivalence** between Node versions may be inferred from this clause; the
  reduction in mandatory execution-environment coverage is deliberate and not evidence that Node 22
  and Node 24 provide identical compatibility proof.
- A **skipped mandatory step is never a PASS.**

## Gate and review status

No R8 verdict has been issued under the amended clause. Required re-adjudication under
`GATE-L5-R8` has not run. This record claims **no PASS, no FAIL, and no UNVERIFIED disposition** for
any R8 predicate under delta v1.4 revision 2.