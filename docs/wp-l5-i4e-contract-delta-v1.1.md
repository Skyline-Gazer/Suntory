# WP-L5-I4E contract delta v1.1 — scope allowlist correction

- **Supersedes:** `docs/wp-l5-i4e-contract.md` v1.0 (§5 "Scope allowlist"), and only that section.
- **Does not supersede:** §0–§4, §6–§11. Every acceptance criterion, constraint, fail-closed
  condition and authorisation boundary in v1.0 remains in force unchanged.
- **Prepared by:** GC, 2026-12-14. **Reason:** a drafting omission by GC, not a scope change.

## What was wrong

v1.0 §5 permitted writes to `src/lib/attachment-containment.ts`,
`src/integration/attachment-publisher.ts` and the test files listed. It did not account for the fact
that `planBundleAttachments` gains a required parameter, which forces every existing caller to be
updated. `scripts/content-publication-consistency.test.mjs` is such a caller.

v1.0 §6 A7 already requires `test:content-publication` to pass. A caller that does not compile cannot
pass. The allowlist therefore excluded the minimum means of satisfying a criterion the contract had
already frozen.

## Correction

Add to the §5 allowlist:

| Path | Why |
|---|---|
| `scripts/content-publication-consistency.test.mjs` | call site of `planBundleAttachments`; mechanical argument addition only |

The permitted change in that file is limited to supplying the argument the new signature requires.
Any change to what that suite asserts, to its fixtures, or to its expectations is outside this
allowlist and fails the Gate.

## Revalidation of affected conditions

- §6 A7 (`test:content-publication` passes): unaffected, and now satisfiable.
- §6 A1/A2 (real-publisher regression test; masking removed): unaffected.
- §9 fail-closed "a file outside the allowlist changed": now judged against v1.0 §5 **as corrected
  by this delta**.
- No acceptance criterion, constraint or boundary changes. The work authorised is identical.

## Judging basis

An evaluator must be given **both** files, with digests:

- `docs/wp-l5-i4e-contract.md` v1.0 — sha256 `6e349b8adddceaf3571251b9690e254426416a75847dc53695bc0796f7cbbe2e`
- `docs/wp-l5-i4e-contract-delta-v1.1.md` — this file; its digest is recorded in the gate spec.

The contract alone is not the basis; the contract plus this delta is.
