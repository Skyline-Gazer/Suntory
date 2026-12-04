# Review Closure Gate — qualification candidate

Status: SHADOW ONLY. No Ruleset activation, merge authority, or production status publisher is supplied by this PR.

## Requirement and threat model

Routine PRs target dev; a release PR to main must originate from dev in the same repository. CodeRabbit, Sourcery and Devin must review the exact current head. Green, skipped, neutral, pending, stale or spoofed checks alone are not sufficient. Every inline thread must be resolved; a thread originated by a required bot must have that bot as the recorded resolver and the bot must submit a positive current-head review. Mass resolve/dismiss commands are blocked, not treated as approval. Unrecognized standalone bot comments and unclassified review bodies block rather than being guessed away. No author-provided waiver is accepted. Formal approval with unknown freeform text also blocks: non-inline findings require explicit classification.

Observed identities (GitHub API, PR #48): CodeRabbit user 136622811 / app 347564, Sourcery user 58596630 / app 48477, Devin user 158243242; Devin legacy status has no verified app ID. Devin's exact observed no-issues review template is recognized, not arbitrary text containing positive words. The conservative CodeRabbit and Sourcery adapters require an empty formal approval (Sourcery also recognizes the exact minimal formal approval observed on PR #45); real-world informational summaries, guides and nonempty approvals are deliberately blocked pending source-specific evidence qualification. This may block ordinary PRs; it is a known limitation, not a completed production gate.

## Implementation

- .github/review-closure/gate.mjs evaluates normalized evidence without side effects.
- .github/review-closure/observe.mjs reads REST checks/statuses/reviews/comments plus GraphQL thread resolution, rejects incomplete pagination/mismatches, and compares two observations.
- .github/review-closure/gate.test.mjs and fixtures.json encode acceptance cases. No new dependencies.
- .github/workflows/review-closure-qualification.yml runs isolated tests without passing the repository token to candidate scripts. The separate review-closure-observation.yml checks out protected dev only, with PR-target/comment/manual events, and must be qualified after trusted deployment. A successful observation job means report generation, not authorization or closure. No status contexts reserved by the Disabled rulesets are published.

## Production qualification remains open

1. Observe positive and negative real PR examples from each bot; qualify exact review body/summary schemas and legitimate informational-only messages, including edits, deleted findings and re-review. Verify CodeRabbit main-target support (PR #48/#51 skipped on non-default branch; Dependabot PR #26/#30 skipped for bot authors), Sourcery capped re-reviews and Devin identity/closure. Do not send mass resolve/dismiss commands. Owner exceptions must be separately authorized, not synthetic bot approval.
2. Historical PR #45 readback shows eight Sourcery-resolved threads with matching resolver login but the connector omits numeric IDs; this is not full identity qualification. Verify original bot resolution attribution in raw GraphQL (null/unknown must block) and current-head re-review, with independent Reviewer evidence. Require explicit Owner merge authority under issue #15; no automation grants it.
3. Production publisher must execute trusted protected code (not candidate PR code), use dedicated app identity or equivalent non-spoofable authority, bind exact PR/head/base and reject reuse across PRs. Exercise comment edits/deletions, review dismissal, reopened threads, check changes, retargets and base changes; events can be missed, and asynchronous status publication has a stale-success window. Recheck at merge authority and do not claim native Rulesets provide atomic per-comment authorization. GitHub accepts skipped/neutral required checks: dedicated publisher must not emit those conclusions. Source-binding solely to the shared GitHub Actions app is not sufficient against a malicious same-app workflow. Do not activate the three Disabled rulesets until positive and negative integration evidence plus Owner authorization.
4. Keep R2 and frozen refs unchanged; existing CI and Owner authorization continue. No automatic merge, bot comment resolution, status publication or settings mutation in this candidate.

References: [GitHub status checks](https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks), [GitHub event triggers](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows), [GitHub GraphQL pull requests](https://docs.github.com/en/graphql/reference/pulls), [Sourcery re-reviews](https://docs.sourcery.ai/reviews/anatomy-of-a-review/), [PR #48](https://github.com/Skyline-Gazer/Suntory/pull/48).

## Review round 1 correction

- Exact bare CodeRabbit resolve vs merge-conflict command; unknown bot review/comment fails closed (including unclassified non-review bots); check-suite pending/missing/newer state blocks; exact minimal Sourcery approval recognized.
- Removed token-bearing observer from candidate PR workflow. Trusted shadow observer uses protected dev and does not publish merge statuses. No candidate code or candidate-controlled script arguments passed except a numeric PR identifier. It remains advisory; events for review/thread/check/status require a trusted dispatcher and bounded invalidation, not a naive self-trigger loop. Snapshot stability is not an atomic freshness guarantee.
- Real baseline evaluator `17e7b2e1a603f8e3b748284b79622339f22ff222`: 7/33 expectation failures with the expanded deck. Candidate in isolated JavaScript evaluation: 33/33 passed. Original merge base lacks closure capability; original TDD sequence was not independently run before implementation and cannot be retroactively claimed. New regression tests explicitly exercise the actual prior evaluator, not an always-pass substitute.
