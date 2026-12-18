# Documentation-path performance deviation assessment

Recorded by Codex GC on 2026-12-18 for #154. This is an evidence assessment, not
an independent Gate verdict or an Owner waiver.

## Measured result

- Fixture PR: #182
- Head: `7feacaad53d55982c003fbeae7d4fa1d693b8578`
- Run: `50253468098`
- Workflow triggers were the candidate implementation plus measurement-only base
  branch filters at `af2a2df8a2eebcc2365f945ac6d87e84190a8be0`.
- Classification: `docs`
- Required-path elapsed time: **87 seconds**
- Unchanged objective: **under 60 seconds**
- Disposition: **`PERFORMANCE_MISS`**, 27 seconds over the objective

The timing boundary is workflow creation to the final required successful update.
It includes queue and startup. It is one matched observation, not a percentile.
Job durations are reported by GitHub Actions in whole seconds.

## Work counts and attribution

- `scope`: 11 s; `audit / audit`: 9 s.
- `Astro Check`: 31 s. It installed the frozen graph (8 s), ran the mandatory link,
  safety, security and workflow-guard suites, and explicitly skipped Astro
  Check/type-check as documentation-inapplicable.
- `Astro Build`: 31 s. It installed the frozen graph (7 s), ran mandatory P-15
  preflight, capture and finalize with classification `NOT_APPLICABLE`, and made
  zero production builds and zero browser runs.
- Check and Build each ran an independent `pnpm install --frozen-lockfile`.
  No dependency-install artifact was shared between jobs. The two install steps
  account for 15 observed job-seconds, although their jobs overlap.
- Mandatory Check work includes documentation-link validation, the link-checker
  test, security regressions, PlantUML/local-font checks, quarantine/schema/
  attachment safety, and CI performance/dep-compat guard tests.

## Necessity of the two frozen installs

Check needs the frozen dependency graph for its mandatory scripts and tests. Build
needs the frozen dependency graph because the active P-15 proof requires an
installed pnpm graph, its normalized digest, the installed lock metadata and the
capture/finalize chain even when product assertions are `NOT_APPLICABLE`.

GitHub Actions jobs run in isolated workspaces. Sharing `node_modules` between
Check and Build would require a new trusted cache or artifact design, with cache
trust, cold/restore/stale controls and proof that P-15 graph binding cannot be
poisoned or bypassed. Removing either install, merging the jobs, or skipping
P-15 capture would weaken existing mandatory evidence and is not a safe minimal
fix within the approved scope.

## Optimization cost and risk

A dependency-cache design might reduce restore time, but cache hit behavior is
not guaranteed, cache save/restore adds its own work, and the trusted-P15 graph
integrity and stale-cache controls would need a separate reviewed change.
Deleting the dual install or shared-workflow job boundaries does not remove the
required work and may weaken required-check separation and evidence. No such
redesign is authorized by the current #154 scope.

## Contract and disposition

The OpenSpec requires comparable elapsed time, work counts and causes to be
reported. It states that the 60-second documentation target is an optimization
objective and that a slow but correct run must preserve its measurement and
cause without removing checks to meet the target.

Accordingly, this assessment records `PERFORMANCE_MISS` without claiming the
target was met and without treating correctness as failed solely from elapsed
time. It does not modify the target or issue a waiver. The independent Gate
Owner must decide whether the recorded objective miss is a non-blocking
observation for Task 5.2 under the active contract. Any cache/shared-install
optimization remains a separate future change.
