# R9 amendment proposal — delta v1.2 (artifact distinctness alternative)

- **Status:** PROPOSED — awaiting Project Owner approval. Not in force.
- **Revision:** 2. Revision 1 was the 121-line file with sha256 `7efb71f4…`. This revision supersedes
  it: revision 1 required only the prior-only path set to be measured and logged, while the Owner
  requires both sets recorded, and it did not state that the next-only file must be verified
  independently of the harness's own packing call. The Owner's instruction was to return a revised
  proposal and its complete digest for explicit approval before activation.
- **Target path in the repository:** `docs/wp-l5-r9-contract-delta-v1.2.md`
- **Supersedes:** `docs/wp-l5-r9-contract-delta-v1.1.md` §3 item 3, and only that item.
- **Prepared by:** GC, 2026-12-14. **Authority:** Owner directive §B.3 ("Prepare one minimal additive
  contract amendment permitting an alternative where a genuine prior-only product path does not
  exist").
- **Binding identity:** the digest of this file as approved. Altered text is a new proposal.

## 1. Existing normative predicate (delta v1.1 §3 item 3, verbatim)

> 3. Prove the two artifacts have **genuinely different product contents**, not merely different
>    archive metadata: identify at least one product file present only in the next artifact and one
>    only in the prior, and assert them from the packed contents.

## 2. Confirmed nonconformance

`provePackedArtifactDistinctness` in `scripts/lib/consumer-contract.mjs` (lines 300–338) computes
`onlyPrior` and, when it is empty, substitutes a shared-file content comparison instead:

```js
let priorIntegrity = null;
if (onlyPrior.length > 0) {
    priorIntegrity = { kind: "path-only-prior", path: onlyPrior[0] };
} else {
    const row = priorRecord.inventory.files.find((f) => f.path === R9_PRIOR_INTEGRITY_PRODUCT_PATH);
    const nextRow = nextRecord.inventory.files.find((f) => f.path === R9_PRIOR_INTEGRITY_PRODUCT_PATH);
    if (!row || !nextRow || row.sha256 === nextRow.sha256) { throw … }
    priorIntegrity = { kind: "prior-content-marker", path: row.path, priorSha256: row.sha256, nextSha256: nextRow.sha256 };
}
```

Final CI logs record the fallback actually taken: `priorIntegrity.kind = prior-content-marker`,
`priorIntegrity.path = dist/integration/index.js`.

That is meaningful product-content difference, and it is stronger evidence than archive metadata.
It is not the literal frozen predicate, which requires a **path** present only in the prior artifact.
The unconditional PASS recorded for this predicate is therefore not accepted, exactly as the directive
states.

The underlying situation is ordinary and not a product defect: an additive release adds files and
changes existing ones, so the prior artifact usually has **no** path the next artifact lacks. The
predicate as written is satisfiable only by a release that also *removes* a product file — which
would mean removing product files to satisfy a contract, and §B.3 forbids precisely that.

## 3. Proposed replacement (delta v1.2 §3 item 3)

> 3. Prove the two artifacts have **genuinely different product contents**, not merely different
>    archive metadata. Exactly one of the following must hold, and which one must be recorded with
>    the evidence that decided it:
>
>    **(a) Path distinctness — preferred.** At least one product file is present only in the next
>    artifact and at least one only in the prior, both asserted from the packed contents.
>
>    **(b) Content distinctness — permitted only when the prior artifact genuinely contains no
>    product path absent from the next.** At least one product file is present only in the next
>    artifact, **and** at least one shared product file has a different content fingerprint between
>    the prior and the next artifact. The fingerprints must be computed from the corresponding
>    packed artifacts themselves.
>
>    To take (b) the harness must measure and log **both** product-path sets — the prior-only set,
>    including that it is empty, and the next-only set — so the choice is auditable rather than
>    silent. The next-only file the clause relies on must be verified independently of the harness's
>    own packing call: it is confirmed present in the next packed artifact by a path that does not
>    go through the same code that produced the comparison. Taking (b) when (a) is available is a
>    failure.
>
>    Under either alternative the fingerprint must be **product-relevant**: part of what the theme
>    ships to a consumer, not packaging metadata. Differences attributable solely to archive
>    metadata, timestamps, incidental packaging metadata, or nondeterministic or unrelated
>    generation must be excluded, and the harness must say how it excluded them.
>
>    Under (b), the shared-file fingerprint may not be the sole evidence that the correct artifact
>    was installed: item 8's per-transition verification of installed identity and distinguishing
>    contents remains mandatory.

Items 1, 2, 4–11 of delta v1.1 §3 are unchanged.

## 4. Technical justification

The obligation the clause protects is that the test cannot pass by comparing an artifact with
itself — the round-2 defect, where both packing calls shared one directory. Both alternatives
exclude that: (a) directly, (b) by requiring a next-only path *and* a divergent shared file, so a
self-comparison fails both limbs.

(b) is strictly weaker than (a) in one respect — a shared file could in principle differ for a
non-product reason — which is why it carries three extra conditions: the prior-only set must be
measured and logged, the difference must be shown product-relevant, and the installed-identity check
may not rely on it alone.

The alternative to amending is to remove a product file from the next artifact so that (a) holds.
That is manufacturing a release shape to satisfy a contract sentence, and §B.3 forbids it. For the
same reason this amendment forbids manufacturing the condition by any other means: no product file
may be removed, no package version manipulated, and no unrelated product behaviour modified in order
to make path distinctness or content distinctness true. If neither alternative holds honestly, the
predicate is `UNVERIFIED` and the Gate says so.

## 5. Affected acceptance predicates

| Predicate | Effect |
|---|---|
| Delta v1.1 §3 item 3 (artifact distinctness) | Replaced by the two-alternative form |
| Delta v1.1 §3 items 1, 2, 4–11 | Unchanged |
| §6 "the two artifacts proven distinct and unmodified" | Satisfied by either alternative plus item 4 |
| §6 RED requirement (round-2 aliasing) | Unchanged |
| Negative controls (aliasing, installed identity, user-data) | Unchanged, and still mandatory |

## 6. Required targeted verification after approval

1. Re-verify the distinctness predicate at the **round-3 candidate** `1220f70cd` and at the
   **current integrated revision** `352e4388e`, under the amended predicate.
2. Record which alternative applies at each, with **both** measured product-path sets (prior-only,
   including that it is empty, and next-only), the shared divergent file, its two fingerprints, and
   the command that produced them.
3. Confirm the fingerprint is product-relevant and that archive metadata, timestamps and
   nondeterministic generation were excluded, naming the method.
4. Confirm items 4–11 still hold at the same revisions, including installed artifact identity
   verified independently at each transition — installation, upgrade and rollback — with fresh builds
   after each, and the npm and pnpm execution paths and protected user-file integrity checks
   preserved.
5. Re-run the RED for the round-2 aliasing deficiency, or recover it, and label it historical
   reproduction versus newly executed replay.
6. Dispose of the outstanding in-scope review findings, each with a recorded disposition.
7. Anything that cannot be evidenced remains `UNVERIFIED`; do not issue unconditional PASS while a
   mandatory predicate is FAIL or UNVERIFIED. A successful fingerprint comparison alone does not
   establish installed artifact identity.

## 7. What this proposal does not do

- It does not validate the existing fallback retrospectively. The fallback as implemented must still
  be re-verified against the amended predicate, including the logging requirement it does not
  currently satisfy.
- It does not authorise any product change, version change or file removal.
- It does not close `GATE-L5-R9`. Re-adjudication is a separate step under the existing gate.
