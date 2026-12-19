# Rewrite CI orchestration · #154 revision 3

## Why

The [#159 candidate](https://github.com/Skyline-Gazer/Suntory/actions/runs/49490844347/job/152357009074) and [integrated dev](https://github.com/Skyline-Gazer/Suntory/actions/runs/49494968888/job/152370571723) spent 86.4% and 87.1% of Build in frozen package checks. Even [#162](https://github.com/Skyline-Gazer/Suntory/pull/162), a single AGENTS.md edit, took 19m48s in Build.

## What Changes

- Replace orchestration directly on an isolated branch from verified dev. Keep #175 as draft evidence. Reuse product scripts and tests unchanged. Prove outcomes instead of duplicating commands only where explicitly approved and activated.

- Keep the three protected producers on dev and main. Use conservative Git diffs and native Actions conditions to distinguish documentation, routine product and qualifying changes. Report inapplicability explicitly.
- Target under 60 seconds for documentation and under 180 seconds for routine product feedback. Measure the whole required path and preserve correctness when targets are missed.
- Build the routine site once, share its output, run each applicable browser case once and delete duplicate assertions, rebuilds and routine frozen batches.
- Require applicable package checks on package changes and independent complete qualification of release candidates. Preserve security, negative controls and separate R8 evidence at each applicable candidate and integration.
- Propose prospective amendments before changing mandatory execution. Retire Node 20 action runtimes at reviewed full pins and measure existing font dependencies without changing product inputs.

## Capabilities

### New Capabilities

- `ci-qualification` — change classification, evidence, product feedback, package and release qualification, and reproducible CI inputs.

### Modified Capabilities

- `node-runtime-compatibility` — scope prospective packed-theme evidence to applicable revisions after activation. Keep the Node 24 floor, bounded matrix and protected producers.

## Impact

[Issue #154](https://github.com/Skyline-Gazer/Suntory/issues/154) owns one WP and one acceptance gate. [#53](https://github.com/Skyline-Gazer/Suntory/issues/53) shares the existing browser suite and evidence. Affects Actions, test entry points, CI guidance and the prospective contracts in the design. No required-context or ruleset change is planned. No orchestration framework, new journeys, agentic browser experiments, #158 governance work, deployment, publication or lifecycle decision.

Revision 3 uses dev b6eec48002f4f186b0afa840c81d1a737a90c020 including #163 and #164. Preserve revision 1 at c85992d3c5769a13de42dd68e141be72974fad22. Publish approval bytes and independent review before requesting approval. No amendment is active through this proposal.

Propose one-build publication checks for ordinary demo prose even when feed text changes. Retain full determinism checks for behavioral inputs and RCs. Preserve DEP-COMPAT P-01–P-26 and all activation duties by evidence type. Separate parity, candidate enforcement, authorized integration and actual push proof.

**Owner direction for GitHub Free.** Preserve PR requirements, dev non-strict, main strict and the three existing app-bound checks. Require independent review, explicit Owner authorization, immediate pre-merge evidence checks, serialization where needed and verification of the actual integration. Base movement and workflow substitution remain possible. These controls cannot guarantee atomic freshness or platform-authenticated workflow identity. Stop on drift or missing evidence. Revised wording requires separate exact-byte approval and activation before cutover.

## Decision requested

Approve the exact revision as a design only, including the cadence and replacement boundaries in design.md, the two spec deltas and the restoration plan. Preserve historical failures and the 12/26 snapshot at c3823960f381f29bdc0872d8e7395d9d0e66e93a with 5.2 open. No Apply, activation, waiver, merge, switch, Ruleset edit, release, deployment, Stage-2 unlock or additional paid use follows from design approval.
