## Purpose

Give contributors fast feedback while keeping each applicable product, security, package and release obligation independently verifiable.

## ADDED Requirements

### Requirement: Conservative applicability and protected reporting
Every PR to and push on dev or main SHALL report quality, Astro Check for Node.js 24 and Astro Build for Node.js 24 from the existing trusted producer. Classification SHALL cover all changed paths, including both sides of moves. Obligations combine by union. Only a proven exclusion MAY be reported as NOT APPLICABLE with scope and reason, separately from executed PASS.

#### Scenario: Documentation alone
- **WHEN** a complete comparison contains only eligible repository prose
- **THEN** documentation validation, quality, applicable security and provenance controls run, with zero site builds, browser runs or package qualification and no missing required context

#### Scenario: Ambiguous or mixed inputs
- **WHEN** documentation accompanies a deleted package input, a rename crosses classes, or comparison data is incomplete
- **THEN** the broader applicable checks run, unknown scope requires full coverage, and unverifiable revision identity or an unsuccessful classifier blocks acceptance

#### Scenario: Broken evidence
- **WHEN** a mandatory producer, assertion or result is missing, skipped, empty, cancelled, stale, flaky, from the wrong app, attempt, tree or revision, or incorrectly excluded
- **THEN** a required check blocks progression even when other jobs are green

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
CI SHALL use Node 24, retain cache correctness on hits and misses, and produce zero Node 20 action runtime warnings without overrides. Font migration SHALL require licensed, size-reviewed, visually consistent inputs and offline builds after dependency installation.

#### Scenario: Cache and action runtime
- **WHEN** cold, restored and stale caches are exercised
- **THEN** mandatory executions remain identical, invalid data cannot yield false success, and metadata and real logs confirm supported action runtimes

#### Scenario: Offline fonts
- **WHEN** post-install network access is denied
- **THEN** the root and packed starter render the intended fonts without remote retrieval, and missing font inputs fail validation instead of silently substituting fallback fonts

### Requirement: Comparable feedback measurements
The change SHALL report matched elapsed time and work counts. Targets under 60 seconds for documentation and under 180 seconds for routine product changes SHALL be optimization objectives.

#### Scenario: Slow correct run
- **WHEN** a matched run exceeds its target
- **THEN** the measurement and cause are retained, with no automatic correctness failure or removal of checks to meet the target
