# node-runtime-compatibility Specification

## Purpose

Give contributors and packed-theme consumers one verifiable Node support policy across development, CI and protected branches.

## Requirements

### Requirement: Node 24 support boundary
The root, packed theme and starter SHALL declare the same minimum derived from dependency requirements and successful qualification, with no upper bound absent demonstrated necessity. Only Node 24 SHALL be officially supported and CI-qualified. Localized setup guidance, build targets and project runtime selections SHALL agree.

#### Scenario: Supported consumer
- **WHEN** the declared minimum and current supported Node 24 are used
- **THEN** the package builds and the existing npm and pnpm packed starter builds succeed at both / and /blog/ with the declared engines preserved

#### Scenario: Drift is detected
- **WHEN** a manifest omits engines, declares a conflicting floor or an unjustified ceiling, or an active guide, workflow or build target contradicts the policy
- **THEN** the required consistency check fails with the offending surface identified

#### Scenario: Retired and future runtime inputs
- **WHEN** the compatibility check evaluates synthetic Node 22, 23 or 25 inputs or a version below the qualified minimum
- **THEN** it rejects below-floor inputs and marks later majors outside official qualification even when engines admit them, without executing unsupported versions

### Requirement: Bounded runtime qualification
The minimum and current Node 24 consumer matrix SHALL run as bounded qualification without adding daily jobs, build passes, installs, matrix legs or required contexts.

#### Scenario: Routine CI remains bounded
- **WHEN** the routine push and PR workload is compared to the baseline
- **THEN** no new runtime or consumer qualification is scheduled and the existing required producers remain unchanged

### Requirement: Prospective packed-theme evidence
After activation the R8.3 runtime predicate SHALL require genuine Node 24 packed-step success separately at the candidate and integrated dev revisions. The existing R8 gate retains adjudication and all unrelated predicates.

#### Scenario: Reusable execution
- **WHEN** retained evidence binds the exact revision, run attempt, runtime, packed inputs, assertions and successful step to each required revision
- **THEN** the verifier accepts applicable observations once and confirms canonical URL and locale isolation violations each fail for the intended reason

#### Scenario: Ineligible execution
- **WHEN** only a green job, a skipped step, ordinary site output, an unrelated SHA, a Node 22 result or incomplete evidence is available
- **THEN** no prospective PASS is issued and historical verdicts remain unchanged

### Requirement: Protected check continuity
Both dev and main SHALL require quality, Astro Check for Node.js 24 and Astro Build for Node.js 24 from the existing trusted integration. Only the two retired Node 22 contexts on main may be removed.

#### Scenario: Authorized reconciliation
- **WHEN** authorized Apply has verified the retained producers, negative control and exact pre-change rules and removed only the approved entries from main ruleset 28763396
- **THEN** live readback confirms dev is unchanged, main differs only by the two removals and all three retained checks report on applicable PRs

#### Scenario: Protection regression
- **WHEN** a required context is absent, skipped, stale, from a different integration or a protection has weakened
- **THEN** verification blocks acceptance even if the remaining jobs succeed

### Requirement: Independent baseline verdict
Before implementation dispatch the Project Owner SHALL designate one independent Gate Owner and a distinct reviewer. Neither SHALL implement the candidate. Only the Gate Owner SHALL issue the single WP verdict using independent review evidence. Missing mandatory evidence SHALL remain UNVERIFIED and demonstrated violations SHALL fail.

#### Scenario: Evidence incomplete
- **WHEN** an activation, required branch readback, independent review or applicable control is missing
- **THEN** the WP remains open under the same gate and confers no downstream approval
