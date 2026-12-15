# Design

## Context

[Source at d9b4e68f](https://github.com/Skyline-Gazer/Suntory/tree/d9b4e68feb5d5e6146c04d0e2a8281c40f033a20) declares Node `>=24.0.0`, allows later majors and omits starter engines. Both [bundler targets](https://github.com/Skyline-Gazer/Suntory/blob/d9b4e68f/scripts/build-theme-package.mjs#L35-L70) already use node24. The Build and Check matrices, asset provenance and deployment setup already select 24. No deployment is needed. See [proposal](proposal.md) and the [delta](specs/node-runtime-compatibility/spec.md).

## Goals / Non-Goals

Align only the runtime dimension of #21. Leave dependency pins, schema, optional init, starter tooling, read-only diagnostic CLI obligation and existing package boundaries intact. No new runner, install hook, execution matrix, evidence registry or retrospective audit. CI simplification is required for Pre-Alpha and belongs to the next WP.

## Decisions

### Official support and engine minimum

Node 24 is the sole officially supported and CI-qualified major. Use `>=F` in all three manifests, substituting the evidenced Node 24 minimum for F. A future major may satisfy engines while remaining unqualified. No ceiling is justified by current evidence. Any later restriction needs a demonstrated incompatibility and separate review.

Intersect the applicable Node requirements of pinned pnpm 12.23.0, the npm toolchain, Astro 7.4.14, resolved build and runtime dependencies and required Node APIs with stable 24.x. Distinguish required paths from irrelevant optional platforms. Start at the earliest release satisfying all constraints. Verify exact tools and packed builds there and on current 24.x. If the minimum fails, isolate the cause and justify each exclusion before moving higher. Leave the minimum UNVERIFIED if the lower boundary cannot be established. Neither the current manifest nor a successful 24.22.3 run establishes it alone.

Reuse exact evidence first. Run missing matrix cells once per applicable candidate in isolated qualification, coalescing identical versions. Keep drift checks in that bounded verification. Add no routine steps or workflow dependencies. Compare daily job graphs, commands, runtime selections and check names to the pinned baseline. Existing heavy work remains assigned to the successor.

Check explicit operational sections and localized setup examples. Preserve historical citations, archived reports, upstream Firefly description in `src/content/projects/firefly.md` and third-party engine metadata. A blanket replacement would falsify provenance.

### Proposed prospective contract text

The [activation](https://github.com/Skyline-Gazer/Suntory/blob/d9b4e68f/docs/contract-activation-2026-12-14.md) governs despite embedded proposal headers. Append a versioned delta to [R8 v1.4 §§3, 5–6](https://github.com/Skyline-Gazer/Suntory/blob/d9b4e68f/docs/wp-l5-r8-contract-delta-v1.4.md#L54-L141) and record activation by digest through the existing mechanism. The Owner approved the following approach in principle. It becomes effective only upon prospective activation.

> From activation, Node 24 is the sole mandatory R8.3 packed-theme runtime. Require step-level success for “Test multilingual feeds and sitemap from the packed theme” on Node 24 at the exact corrected candidate and its integrated dev revision, separately. Require a genuine packed consumer, the corrected assertions and meaningful canonical-URL and locale-isolation negative controls. A matrix change, job success, skip or another runtime supplies no substitute. Preserve all other outcomes, mandatory checks and independent GATE-L5-R8 authority.

The runtime row in §5 follows that clause. §6 named historical runs, RED and [errata](https://github.com/Skyline-Gazer/Suntory/blob/ba53c0f67c9d1dc5ad707479d4783e9d91503cb9/docs/audit/wp-l5-pre-alpha-2026-12/reports/consolidated-pre-alpha-2026-12-14-errata-4.md) retain their original meaning. No Node 22 replay or retroactive PASS. Missing historical observations stay unverified. Use §6 controls prospectively at each new revision. Preserve [R9 v1.2](https://github.com/Skyline-Gazer/Suntory/blob/d9b4e68f/docs/wp-l5-r9-contract-delta-v1.2.md), [DEP-COMPAT v3](https://github.com/Skyline-Gazer/Suntory/blob/d9b4e68f/docs/wp-l5-dep-compat-contract-v3.md#L367-L392) and I4E obligations. No additional active mandatory Node 22 clause surfaced in tracked contracts. Escalate any conflicting external authority before activation.

### Evidence and accountability

One `WP-ALIGN-NODE24-BASELINE`, one `GATE-ALIGN-NODE24-BASELINE`. The Project Owner designates one named independent Gate Owner before dispatch. That person alone signs the WP verdict, separate from the implementer and ruleset operator. Designate a distinct independent reviewer before implementation dispatch to verify raw observations and dispositions. Neither evaluator may implement the candidate. Review is evidence for this gate. Disagreement blocks PASS. Rework returns to the same gate. Existing gate Owners retain their own verdicts.

Reuse an observation only after matching repository, event, SHA/tree (including tested PR merge SHA), attempt, runtime, packed inputs, command, test identity, result and contract scope. Record applicability and gaps in the existing #21/PR discussion when authorized. Retrieve retained logs first. If absent, target only missing prospective controls. Separate candidate and integration receipts. An authorized merge is a dependency for integration evidence, never implied by this proposal. Pre-merge results remain provisional.

[Job 152264666979](https://github.com/Skyline-Gazer/Suntory/actions/runs/49463061313/job/152264666979) shows v24.22.3 at 04:26:41 UTC and packed R8.3 success at 04:27:32 on d9b4e68f. The 04:27:18 root test is a distinct observation. This supports feasibility and that exact execution only. It supplies neither future SHA, minimum-version proof nor both injected failures.

### Protection transition

Read effective [dev](https://api.github.com/repos/Skyline-Gazer/Suntory/rules/branches/dev) and [main](https://api.github.com/repos/Skyline-Gazer/Suntory/rules/branches/main) rules and full rulesets immediately before any authorized operation. On 2026-12-15 dev 28984153 already required exactly `quality`, `Astro Check for Node.js 24`, `Astro Build for Node.js 24` (integration 15368). Main 28763396 adds only `Astro Check for Node.js 22` and `Astro Build for Node.js 22` to that list.

Prove retained producers on applicable PRs and fail-closed behavior with an authorized negative qualification before removal. The Owner conditionally approved removal of exactly those two main entries. Execute only during authorized Apply after confirming prerequisites and administrative access. Immediately read back both full rulesets and effective branch rules. Compare normalized before/after rules including app bindings, strictness, review/thread settings, deletion, non-fast-forward, bypass, enforcement and targeting. Ignore only server-generated revision metadata. Abort on unexpected drift. No dev write or bypass. A proposed diff alone cannot prove live reconciliation.

## Mandatory successor — simplify-decouple-ci

[#154](https://github.com/Skyline-Gazer/Suntory/issues/154) coordinated with [#53](https://github.com/Skyline-Gazer/Suntory/issues/53) follows immediately. [#157](https://github.com/Skyline-Gazer/Suntory/pull/157) closed unmerged. These measurements and comparison criteria inform its own gate and do not authorize restructuring here.

| Actions sample, UTC 2026-12-15 | Check | Required Build | Frozen step within Build |
| --- | ---: | ---: | ---: |
| [dev push d9b4e68f](https://api.github.com/repos/Skyline-Gazer/Suntory/actions/runs/49463061313/jobs) | 38s | 1,527s | 1,345s (88.1%) |
| [PR #156 e5c5eac4](https://github.com/Skyline-Gazer/Suntory/actions/runs/49459424299) | 39s | 903s | 771s (85.4%) |

Job start to completion excludes queue time. Parallel Check and Build durations are not additive. On dev the initial production build took 19s, packed R8 11s, Chromium install 21s, Playwright 69s (60 tests), R12 subset 8s (6), separate R8 browser 8s (5), final R8 compare 18s. The frozen step ran 04:29:18–04:51:43. Its R9 boundary and dependency tests reported about 190s and 52s internally. Buffered output and wall time differ substantially. Attribute no unexplained delay to an individual suite without further timing.

[Workflow lines 158–322](https://github.com/Skyline-Gazer/Suntory/blob/d9b4e68f/.github/workflows/build.yml#L158-L322) expose five explicit site builds (initial root, /blog/, two telemetry roots, final comparison root), plus fixture builds in [base-path tests](https://github.com/Skyline-Gazer/Suntory/blob/d9b4e68f/scripts/base-path.test.mjs) and clean consumers. Fifteen frozen test invocations use a file-presence guard that checks the diff only when a test file is absent. The default [Playwright selection](https://github.com/Skyline-Gazer/Suntory/blob/d9b4e68f/playwright.config.ts) already includes R12. Retain explicit outcome evidence when removing duplicate execution. The demo budget is telemetry. R8 determinism requires distinct builds and R9 transitions require fresh builds.

Successor comparison criteria:

- Compare matched routine PRs and pushes separately using the same runner class, cache state, event and change type. Report sample counts, median Build wall time, time to last required result, queue and runner seconds before/after. Require lower median routine Build and required feedback times against matched baselines. The two samples are reference observations, not a percentile or fixed SLA.
- Reduce five explicit site builds to one reusable production build on ordinary daily changes, zero routine frozen-suite batches and zero repeated identical browser cases. Compare actual command counts. Preserve stable required contexts on docs-only changes. Unknown impact must select the safe broader checks.
- Use native Actions jobs, conditions and artifacts bound to SHA, toolchain, base, inputs and digest. Keep daily security, type, lint and bounded product feedback. Route affected changes to relevant checks. Require independent product/package qualification and release validation for every candidate regardless of daily selection. Missing, stale, skipped, zero-test or unqualified flaky results must block acceptance.
- Map R8 packed and determinism, R12 outcomes, R9 clean installs and transitions, DEP-COMPAT strict peers, I4/ML1, asset and security predicates to retained evidence before moving them. Obtain any required contract amendments first. Demonstrate known-good and deliberately broken changes. Report candidate costs separately so moving work cannot masquerade as savings. No custom orchestration framework.

## Risks / Trade-offs

- Stale protections or a renamed producer can stall promotion. Preserve context strings and require live readback.
- Broad range claims can exceed measured support. Hold on a failed floor and retain the failing evidence.
- An archived PASS may concern different inputs. Keep it scoped and mark unmatched claims UNVERIFIED.

## Migration Plan

Qualify the range, activate the bounded amendment, align declarations and prove candidate behavior. Perform the approved main-only transition within authorized Apply after its prerequisites pass. On regression halt promotion, preserve evidence, revert only affected changes through review and restore accidentally changed protections from the authorized snapshot. If recovery would require retired checks or runtime, keep promotion blocked for Owner resolution. Supersede activated amendments prospectively. Never rewrite historical bytes or restart Node 22.

## Open Questions

Who will serve as the independent Gate Owner and separate reviewer? Both appointments are required before implementation dispatch. The exact floor is a qualification result. Ruleset execution awaits authorized Apply and verified prerequisites.
