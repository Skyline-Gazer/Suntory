# Independent Reviewer closeout inputs for #154

Reviewer: Kierkegaard
Model binding: `cursor/composer-2.5`
Session: `01a28861-75c1-7990-b0bf-7373bea51f02`
Role separation: read-only review; no implementation or Gate verdict.

## Activation-record review

Verdict on `c3823960f381f29bdc0872d8e7395d9d0e66e93a`, tree
`07bfa020e585cd38e7d05002a8e9f17fe4a4e084`: **PASS**.

- The approved v1.3 bytes are unchanged at SHA-256
  `9dec5309660603800c0b36033c7ddff04e93cc4f05e548ddd78718a5ac03cde9`.
- Active v1.2 bytes are preserved at SHA-256
  `232bba2168bf7efc4ed0bd26964cc773b83385e1c0d8804f9acc888b4c28995a`.
- The activation record has SHA-256
  `260c329d96e9fc0fce96d071ec8c64e3d2be922a3c8425b3c03f9d4aaa90c75d`.
- Layer A makes v1.3 the prospective adjudication rule without retroactive credit.
- Layer B preserves candidate acceptance through independent QA and Euclid's sole
  `GATE-SIMPLIFY-DECOUPLE-CI` verdict.
- Layer C preserves separate Owner integration authorization, parity, rehearsal and rollback
  before cutover or deletion of the stronger guarded invocation.
- No intrinsic circular dependency remains.
- Historical `GATE-L5-R9` authority and receipts remain preserved.
- The only changed product-tree files are `docs/README.md` and
  `docs/contract-activation-r9-v1.3-2026-12-18.md`.

## Documentation performance deviation

Observed on fixture PR #182, head `7feacaad53d55982c003fbeae7d4fa1d693b8578`,
run `50253468098`: **87 seconds** against the unchanged 60-second optimization objective,
a **27-second MISS**.

- Comparability: same workflow generation and docs classification, zero production builds and
  zero browser runs. Sample size is one; job seconds are rounded; Check and Build overlap.
- Attribution: approximately 15 seconds from two independent frozen `pnpm install` executions,
  approximately 20 seconds of fixed scope/audit work, and approximately 18 seconds of mandatory
  Check work. The duplicate install is hidden partly by parallel execution but is real.
- Check and Build each install independently in the current design. P-15 capture/finalize remains
  mandatory on Build even when product assertions are annotated NOT APPLICABLE.
- Recommended disposition: **PERFORMANCE_MISS**, with correctness not failed by latency alone.
  The OpenSpec makes 60 seconds an optimization objective and explicitly forbids removing checks
  merely to hit it.
- Minimum Owner decision: acknowledge the documented MISS while keeping 60 seconds unchanged. Any
  trusted shared-install/cache design is a separate future change with its own review and tests.

## Routine product performance deviation

Observed on fixture PR #183, head `af4a6504e9dde59a080c0c4f19091e4d1c2475e1`,
run `50253426841`: **189 seconds** against the unchanged 180-second optimization objective,
a **9-second MISS**.

- Comparability: same workflow generation and routine classification, with the qualifying batch and
  two-build comparison skipped. Sample size is one.
- Attribution: Build took 135 seconds. It included a 16-second production build, an 8-second
  Chromium install, and a 73-second Playwright pass of 65/65 routine cases. Check ran in parallel.
  Both Check and Build independently installed the frozen graph.
- Recommended disposition: **PERFORMANCE_MISS**. No check, browser case, assertion or P-15
  safeguard should be removed to recover nine seconds.
- Minimum Owner decision: acknowledge the documented MISS while keeping 180 seconds unchanged.

## P-07 peer semantics

The raw `@tailwindcss/typography@0.5.20` range is
`>=3.0.0 || >=4.0.0 || insiders`.

- The full range is not Node-semver parseable because `insiders` is not a semver token.
- The stable arms `>=3.0.0` and `>=4.0.0` parse independently and both accept resolved
  `tailwindcss@4.3.5`.
- Actual npm and pnpm resolution uses `tailwindcss@4.3.5`, and strict consumer execution succeeds.
- The gap is completeness of a machine-checkable full-range proof, not demonstrated runtime or
  installation incompatibility.
- Active DEP-COMPAT revision 3 makes P-07 mandatory and provides no waiver or
  `PASS_WITH_LIMITATIONS` route for this predicate.
- The sanitized allowlisted install-environment file mitigates the earlier missing-environment
  concern for the recorded variables. It does not resolve the `insiders` token and does not cure
  P-07.

Independent classification: **OPEN_LIMITATION**. The stable-arm and runtime evidence can support
an explicit limitation, but no one may edit upstream metadata, delete the token, suppress it or
claim a raw-range PASS. Whether this limitation can close #154 without further contract policy is
for the sole Gate Owner and, if required, the Owner to decide.

## Overall posture

These are independent recommendations for Task 5.2 closeout. They do not issue a WP verdict or
waive any mandatory predicate. Task 5.2 remains on HOLD pending Gate adjudication and supporting
candidate-bound evidence.
