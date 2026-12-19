## Purpose

Give contributors fast feedback while keeping each applicable product, security, package and release obligation independently verifiable.

## ADDED Requirements

### Requirement: Conservative applicability and protected reporting
Every PR to and push on dev or main SHALL report quality, Astro Check for Node.js 24 and Astro Build for Node.js 24 from the existing app-bound producer under independently reviewed policy. Classification SHALL cover all changed paths, including both sides of moves. Obligations combine by union. Only a proven exclusion MAY be reported as NOT APPLICABLE with scope and reason, separately from executed PASS.

#### Scenario: Documentation alone
- **WHEN** a complete comparison contains only eligible repository prose
- **THEN** documentation validation, quality, applicable security and provenance controls run, with zero site builds, browser runs or package qualification and no missing required context

#### Scenario: Proven prose and PlantUML coverage
- **WHEN** trusted comparison proves repository-only narrative edits, inert new documentation or existing archived narrative outside active dependencies
- **THEN** require all six PlantUML source assertions in Check and report the built F-40 assertion NOT APPLICABLE without a site. Product and qualifying paths SHALL also require F-40 once against their existing Build.

#### Scenario: Unproven paragraph context
- **WHEN** the old or new blob, protected base, prose context or exclusion inventory is unverified, or an archive moves files
- **THEN** require full qualification. A filename or candidate declaration SHALL NOT establish exclusion.

#### Scenario: Ambiguous or mixed inputs
- **WHEN** documentation accompanies a deleted package input, a rename crosses classes, or comparison data is incomplete
- **THEN** the broader applicable checks run, unknown scope requires full coverage, and unverifiable revision identity or an unsuccessful classifier blocks acceptance

#### Scenario: Broken evidence
- **WHEN** a mandatory producer, assertion or result is missing, skipped, empty, cancelled, stale, flaky, from the wrong app, attempt, tree or revision, or incorrectly excluded
- **THEN** mandatory checks reject detected failures and independent review SHALL block progression on any gap even when reported checks are green

### Requirement: Reusable product feedback
Routine product changes SHALL execute one production build, zero frozen WP qualification batches, and one browser suite with each applicable case executed once against that build. All applicable security, visibility, accessibility, disabled-feature and publication controls SHALL remain binding.

#### Scenario: Existing browser coverage
- **WHEN** a routine change reaches product validation
- **THEN** the reviewed inventory including all R12 and R8 cases runs exactly once, and machine-readable results identify the tested build, cases, results and failure evidence

#### Scenario: Incorrect output or ineffective coverage
- **WHEN** a private surface leaks, an eligible positive control disappears, or the browser report omits a project or duplicates a case
- **THEN** product acceptance fails even if the runner exits successfully

### Requirement: Independent qualification
Package-affecting changes SHALL require applicable package qualification before integration and on the integrated revision where required. Release candidates SHALL require complete independent qualification of the immutable candidate. On-demand qualification SHALL be possible without publication.

#### Scenario: Package candidate
- **WHEN** a change affects the distributed theme, starter, dependencies, packaging or qualification logic
- **THEN** mandatory package checks block on absent or failed evidence, including a missing test entry point or wrong installed artifact

#### Scenario: Release candidate
- **WHEN** a release candidate is selected regardless of path classification
- **THEN** full qualification covers supported consumer environments, transitions, strict peers, publication, subpaths, determinism, performance and all applicable release predicates without authorizing a release

### Requirement: Supported and reproducible inputs
CI SHALL use Node 24, retain cache correctness on hits and misses, and produce zero Node 20 action runtime warnings without overrides. Product inputs SHALL remain unchanged.

#### Scenario: Cache and action runtime
- **WHEN** cold, restored and stale caches are exercised
- **THEN** mandatory executions remain identical, invalid data cannot yield false success, and metadata and real logs confirm supported action runtimes

### Requirement: Comparable feedback measurements
The change SHALL report matched elapsed time and work counts. Targets under 60 seconds for documentation and under 180 seconds for routine product changes SHALL be optimization objectives.

#### Scenario: Slow correct run
- **WHEN** a matched run exceeds its target
- **THEN** the measurement and cause are retained, with no automatic correctness failure or removal of checks to meet the target

### Requirement: Trusted policy and integration freshness
Preserve PR requirements, dev non-strict, main strict and all three app-15368 contexts. Independent review SHALL compare policy, workflow, guards and actual results against the reviewed base, authorized changes and complete expected inventory. Each integration SHALL require separate explicit Owner authorization for the reviewed tuple. Rehearse controls before cutover. Residual races and same-app substitutions remain possible.

#### Scenario: Authorized integration
- **WHEN** a reviewed PR is ready for integration
- **THEN** serialize qualifying integrations with overlapping bases or evidence through reconciliation. Immediately before merging recheck live base/head, tested merge SHA, parents and tree, policy, review closure, authorization and latest applicable evidence including attempts and exclusions. Refuse any mismatch or gap.

#### Scenario: Previously green result
- **WHEN** only the base advances or a candidate removes its own guard and reports green
- **THEN** refuse integration, reconcile policy and evidence, renew independent review and obtain fresh Owner authorization

#### Scenario: Drift after the final read
- **WHEN** an authorized merge completes
- **THEN** independently verify the actual push SHA, parents, tree, reviewed policy, required CI and combined applicable evidence. Stop acceptance and dependent integrations on drift or missing proof until reconciled. Never substitute a tested merge for integrated evidence.

#### Scenario: Comparison history
- **WHEN** a push introduces and reverts package changes or the tested merge adds paths absent from the PR diff
- **THEN** the union of complete parent-edge and endpoint comparisons retains the additional obligations

#### Scenario: Unsafe shortcut
- **WHEN** a regular blob is absent outside the proven inert new documentation exception, mode changes, history is truncated or the path is unknown
- **THEN** run full coverage on an authenticated target and block on untrusted identity or failed classification

### Requirement: Publication and distribution parity
After prospective R8.5 activation only ordinary proven body prose MAY change full feed payload with one build and mandatory publication assertions. Qualifying changes and RCs SHALL retain independent XML determinism assertions and unchanged clock telemetry. Qualification SHALL preserve DEP-COMPAT P-01 through P-26 by evidence type, all five activation duties and applicable R9, I4C, I4D, I4E, ML1, R12 and security outcomes.

#### Scenario: Full feed prose
- **WHEN** only visible body paragraphs of existing unshipped demo articles change with proven unchanged structure and publication inputs
- **THEN** assert intended page and feed text, identity, visibility, canonical and locale positives and negatives on one output and report comparison as NOT APPLICABLE

#### Scenario: Behavioral change
- **WHEN** feed generation, clock, date, routing, visibility, locale or determinism inputs change or full RC is selected
- **THEN** compare consecutive equivalent clean builds, require separate XML assertions and reject injected wall-clock drift even with unchanged telemetry

#### Scenario: False parity
- **WHEN** a surface lacks its eligible counterpart, a mandatory scanner or browser case is missing, a publisher helper replaces a real build, packed assertions skip or an override lacks graph evidence
- **THEN** block acceptance and retain stronger coverage until parity and rollback are demonstrated

### Requirement: Rewrite isolation and recovery
The replacement SHALL preserve all three app 15368 contexts on PRs and pushes to dev and main, independent audit and Biome, read-only permissions and recoverable baseline wiring.

#### Scenario: Trusted manual release qualification
- **WHEN** build.yml receives a trusted manual RC request
- **THEN** only the verified SHA and tree may enter read-only qualification.yml by workflow_call without secrets, publish or deploy

#### Scenario: Cancelled or bypassed execution
- **WHEN** a required dependency fails, is cancelled, targets the wrong tree or omits an assertion or receipt
- **THEN** block success, require fresh complete evidence and demonstrate isolated restoration from the pinned baseline before switching

#### Scenario: Inert docs work count
- **WHEN** the complete comparison proves inert documentation alone
- **THEN** report all required contexts with zero site builds and frozen batches and no Build dependency installation
