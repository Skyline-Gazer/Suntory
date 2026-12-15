# Simplify and decouple CI

## Why

The [#159 candidate](https://github.com/Skyline-Gazer/Suntory/actions/runs/49490844347/job/152357009074) and [integrated dev](https://github.com/Skyline-Gazer/Suntory/actions/runs/49494968888/job/152370571723) spent 86.4% and 87.1% of Build in frozen package checks. Even [#162](https://github.com/Skyline-Gazer/Suntory/pull/162), a single AGENTS.md edit, took 19m48s in Build.

## What Changes

- Keep the three protected producers on dev and main. Use conservative Git diffs and native Actions conditions to distinguish documentation, routine product and qualifying changes. Report inapplicability explicitly.
- Target under 60 seconds for documentation and under 180 seconds for routine product feedback. Measure the whole required path and preserve correctness when targets are missed.
- Build the routine site once, share its output, run every existing browser case once and delete duplicate assertions, rebuilds and routine frozen batches.
- Require applicable package checks on package changes and independent complete qualification of release candidates. Preserve security, negative controls and separate R8 evidence at each applicable candidate and integration.
- Propose prospective amendments before changing mandatory execution. Retire Node 20 action runtimes at reviewed full pins and qualify reproducible font inputs.

## Capabilities

### New Capabilities

- `ci-qualification` — change classification, evidence, product feedback, package and release qualification, and reproducible CI inputs.

### Modified Capabilities

- `node-runtime-compatibility` — scope prospective packed-theme evidence to applicable revisions after activation. Keep the Node 24 floor, bounded matrix and protected producers.

## Impact

[Issue #154](https://github.com/Skyline-Gazer/Suntory/issues/154) owns one WP and one acceptance gate. [#53](https://github.com/Skyline-Gazer/Suntory/issues/53) shares the existing browser suite and evidence. Affects Actions, test entry points, font inputs, CI guidance and the prospective contracts in the design. No required-context or ruleset change is planned. No orchestration framework, new journeys, agentic browser experiments, #158 governance work, deployment, publication or lifecycle decision.

The accepted capability is available locally and pending delivery in [#163](https://github.com/Skyline-Gazer/Suntory/pull/163). Reconcile its exact contents before Apply. This proposal activates no amendment.
