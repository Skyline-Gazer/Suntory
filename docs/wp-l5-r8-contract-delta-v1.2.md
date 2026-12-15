# WP-L5-R8 contract delta v1.2 — corrections after round-1 FAIL (2026-12-13)

Applies to `docs/wp-l5-r8-contract.md` sha256 `f9c5fb16…` and delta v1.1 sha256 `8c0a521f…`.
Round-1 gate `FAIL` at `3ed45694d` and `REV-L5-R8` `SUPPORTED` classified one candidate defect and three
dispatch defects. This delta corrects the dispatch instrument; the product requirements are unchanged.

## 1. §4 write scope — add the delta documents

Add to the allowed list: `docs/wp-l5-r8-contract-delta-v1.1.md` and `docs/wp-l5-r8-contract-delta-v1.2.md`.
The omission was GC's; the Contractor was required to commit them by the dispatch spec.

## 2. §4 `.github/workflows/build.yml` — additive only

Permitted: **adding** test-invocation steps or lines. Forbidden: replacing, rewriting or removing any existing
step, line or recorded metric.

Specifically, the round-1 candidate replaced the existing `clock_leaks` metric:

```sh
clock_leaks=$(grep -l "lastBuildDate" dist/rss.xml 2>/dev/null | wc -l)
```

with `R8_COMPARE=… node --test …` plus `diff -q …`. That changes the meaning of `clockLeakCount` in
`budget-manifest.json`, which the performance baseline records. Restore the original line verbatim. Any
byte-determinism assertion must live in the R8 test scripts, invoked from an **added** step, and must not alter
existing telemetry.

## 3. §5 TDD — RED only where behaviour changes

- RED required for O-01, O-02, O-03, O-05, O-06 (the base's behaviour is wrong and must fail the assertion).
- O-04 and O-07 are coverage outcomes: the base already emits correct URNs and already keeps draft/unlisted off
  the listing pages, and `private` already fails the build. For these, deliver a **baseline-gap demonstration**
  instead of a failing test: show that on the base the assertion does not exist (test file absent) or the CI
  invocation is absent, with the exact command and its output. Manufacturing a failing test for already-correct
  behaviour is prohibited.

## 4. Reporting — enumerate the paths

The Contractor report must list every changed path explicitly, one per line, so the gate can compare literally.
A count is not a list.

## 5. Round-2 shape

Same branch `feat/wp-l5-r8-multilingual-publishing`; add commits, do not rewrite history. The new head is a new
candidate and requires a fresh gate; the round-1 gate receipt and this FAIL remain on record and are not
superseded as evidence.

— GC, 2026-12-13
