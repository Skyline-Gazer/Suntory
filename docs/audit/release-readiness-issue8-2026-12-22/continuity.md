# Continuity checkpoint · Issue #8

## Candidate

- Commit: `39ced4b3af1af27aa109247f7dc4dfaa123d383a`
- Tree: `6e04a27f1f4b6a80f1970699d6d728fd6313a737`
- Base: `dev@36cf3a64d47bc18cc317d6a419fae52f784e88e4`
- Draft PR: #193, unmerged

## Disposition

`FAIL / HOLD`. No further repair or repeated qualification of this frozen candidate is authorized. A fresh immutable candidate and complete hosted qualification are required.

## Role binding

- GC: Codex, coordination and evidence management only.
- Implementer: Singer / `magpie / cursor/composer-2.5`.
- Independent Reviewer: fresh isolated session / `magpie / cursor/composer-2.5`.
- Sole Gate Owner: Euclid / `magpie / cursor/composer-2.5`.

The same model does not collapse role isolation. No fallback to Astra, GPT, Claude or another model is allowed. GC may perform Git coordination for Composer-authored changes, but may not replace implementation or independent signatures.

## Preserved limitations

- P-07: `OPEN_LIMITATION`.
- `GATE-L5-DEP-COMPAT`: OPEN, with no P-01 through P-26 PASS claim.
- Issue #6 historical source exposure: unresolved and explicit.
- Hosted R9/P-15, late compatibility matrix, subpath and packed R8 predicates: UNVERIFIED for this candidate.
- Historical failures and UNVERIFIED observations remain preserved.

## Next step

Nominate a fresh immutable release candidate only after the hosted qualification defect is corrected by Composer. Run the complete exact-candidate qualification, obtain independent QA, and let Euclid issue the sole Gate verdict. Stop before any separately authorized merge, publication, deployment or lifecycle transition.
