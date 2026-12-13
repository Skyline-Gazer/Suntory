# WP-L5-R9 contract delta v1.2 — distinctness proof where the prior is a subset (2026-12-13)

Amends `docs/wp-l5-r9-contract.md` (`c09e5e81…`) as already amended by delta v1.1
(`66d255a0…`). Additive only.

## 1. The clause that does not fit the artifacts

Delta v1.1 §3 item 3 requires "at least one product file present only in the next artifact
**and one only in the prior**". The Contractor reports that the packed inventories contain no
path present only in the prior artifact: the prior baseline `d90c0e97` is a strict subset of
the integrated product, because R7, R8, R8 round 3 and R12 only added files or changed
existing ones.

Under the literal clause the round could not proceed, and delta v1.1 told the Contractor to
stop and report rather than work around it. It reported instead of stopping; the deviation is
recorded here rather than left implicit.

## 2. Amendment

Replace delta v1.1 §3 item 3 with:

> Prove the two artifacts have genuinely different product contents, not merely different
> archive metadata. At least one product path must exist only in the next artifact, asserted
> from the packed contents. For the prior artifact, if no path exists only in it, distinctness
> may instead be proven by a file present in **both** artifacts whose **packed bytes differ**:
> record both SHA-256 values, cite the differing bytes or lines, and assert both from the
> packed contents. The proof must rest on product content, never on archive timestamps, gzip
> headers, file ordering or other metadata.

## 3. Unchanged

Every other item of delta v1.1 §3 stands, including the three negative controls, the
requirement that package-manager exit zero is not proof of installation, and the rule that
neither artifact may be modified during the test.

## 4. Acceptance effect

The Gate evaluates the candidate against the frozen contract plus deltas v1.1 and v1.2. It
must verify that the distinctness proof actually shows different product bytes, and it must
treat "different archive metadata only" as a FAIL of item 3.
