# Routine-product performance deviation assessment

Recorded by Codex GC on 2026-12-18 for #154. This is an evidence assessment, not
an independent Gate verdict or an Owner waiver.

## Measured result

- Fixture PR: #183
- Head: `af4a6504e9dde59a080c0c4f19091e4d1c2475e1`
- Run: `50253426841`
- Workflow triggers were the candidate implementation plus measurement-only base
  branch filters at `af2a2df8a2eebcc2365f945ac6d87e84190a8be0`.
- Classification: `routine`
- Required-path elapsed time: **189 seconds**
- Unchanged objective: **under 180 seconds**
- Disposition: **`PERFORMANCE_MISS`**, 9 seconds over the objective

The timing boundary is workflow creation to the final required successful update.
It includes queue and startup. It is one matched observation, not a percentile.

## Work counts and attribution

- `scope`: 13 s; `audit / audit`: 6 s.
- `Astro Check`: 35 s, including 6 s for its independent frozen dependency
  install and 9 s for Astro Check.
- `Astro Build`: 135 s, the critical path. Significant steps were:
  - frozen dependency install: 5 s;
  - Astro cache restore/save: 3 s and 2 s;
  - one production build: 16.522 s;
  - routine Chromium install: 8 s;
  - Playwright inventory and statement validation: 1 s;
  - one Playwright execution: 73 s for 65/65 routine cases.
- The routine frozen package batch and the qualifying two-build comparison were
  skipped as designed. P-15 remained `NOT_APPLICABLE` while its required
  preflight/capture/finalize path remained present.

## Duplicate install and fixed overhead

Check and Build each installed the frozen dependency graph (11 combined observed
job-seconds). The jobs ran in parallel and in isolated workspaces. Check still
requires its mandatory link, safety, security, workflow-guard, Astro Check and
type-check work. Build requires the dependencies for the production build,
browser tests and cache/fingerprint machinery.

The critical-path excess is dominated by mandatory work rather than one removable
step: production build 16.522 s, Chromium installation 8 s and the single
65-case browser pass 73 s. Queue, checkout, setup, cache and dependency steps
account for the remaining critical-path time.

## Optimization cost and risk

Removing a browser project, reducing 65 routine cases, deleting the browser pass,
skipping the production build, or sharing an unverified build output would
weaken #53 coverage or existing mandatory checks. A Chromium cache might save
some of the 8-second install, but it would need cold/hit/stale and permission
controls and does not alter the 73-second Playwright execution. Cache tuning or
other workflow redesign is outside the current minimal-fix scope and cannot
guarantee the target.

Singer, the sole Composer 2.5 implementer, assessed the remaining gap and
reported `NO_SAFE_MINIMAL_FIX` under the active contracts and hard stops.

## Contract and disposition

The OpenSpec requires the matched measurement and cause to be retained and treats
the 180-second routine target as an optimization objective. It prohibits
automatic correctness failure or removal of checks solely to meet the target.
The active contract contains no authority for GC or the Gate to alter the target
or waive mandatory coverage.

This assessment therefore records `PERFORMANCE_MISS` without claiming the target
was met. The independent Gate Owner must decide whether the recorded objective
miss is a non-blocking observation for Task 5.2 under the active contract. Any
cache or workflow optimization remains a separate future change.
