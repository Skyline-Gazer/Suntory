# WP-L5-R12 contract delta v1.1 — write-scope additions (2026-12-13)

Amends `docs/wp-l5-r12-contract.md` (frozen, `99897572…`). Additive only; no historical
contract or acceptance byte is rewritten.

## 1. Why

The frozen §3 write scope allowed the amendment document, one conformance test with its CI
wiring, and `src/**` predicate corrections. It did not foresee three instruments the
conformance outcomes require:

- **Outcome 3** requires a `noindex` post to appear in `/series/`, which needs a series
  membership on a fixture.
- **Outcome 6** requires `draft` + `noindex` and `unlisted` + `noindex` fixtures, which did
  not exist.
- **Outcome 7** requires the conformance spec to run, which needs registration in the
  Playwright test list.

This is a dispatch defect in the frozen scope, not a Contractor excursion.

## 2. Amendment

Add to §3 "Allowed":

- `playwright.config.ts` — one line registering `NoindexAmendmentConformance.spec.ts`.
- `src/content/posts/wp10-fixture-noindex.md` — one added `series:` membership so the
  `/series/` surface is assertable.
- `src/content/posts/wp12-fixture-draft-noindex.md` and
  `src/content/posts/wp12-fixture-unlisted-noindex.md` — new coexistence fixtures.

All four are instrument-only. No product predicate, configuration value or published
behavior may change through them. `playwright.config.ts` may not lose or reorder any existing
entry.

## 3. Unchanged

§3 "Forbidden" stands unchanged: no historical contract, receipt or acceptance file; no
dependency, version or lockfile change; no legacy `private` or encryption behavior; no second
visibility implementation.

## 4. Acceptance effect

The Gate evaluates the candidate against the frozen contract **plus** this delta. The two
one-line edits and the two new fixtures are in scope from this delta onward, and the Gate must
still verify that neither existing spec behavior nor any published surface changed as a side
effect.
