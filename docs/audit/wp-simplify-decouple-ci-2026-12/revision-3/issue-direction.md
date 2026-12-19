## Active direction — rewrite CI orchestration · 2026-12-19

**Rewrite selected. Specification revision pending. Implementation and cutover have not started under this direction.** Keep one WP and one GATE-SIMPLIFY-DECOUPLE-CI. Pause incremental work on #175. Preserve it as draft evidence only. The earlier brief below records the original goals. This direction changes the implementation strategy only. Existing binding requirements remain effective until explicitly amended and activated.

### First dispatch to the existing GC

1. Reconcile live dev, required check names and app identities, the active contracts and [candidate tasks](https://github.com/Skyline-Gazer/Suntory/blob/c3823960f381f29bdc0872d8e7395d9d0e66e93a/openspec/changes/simplify-decouple-ci/tasks.md). Preserve 12/26 and 5.2 OPEN as the historical snapshot. Map each mandatory outcome to its new trigger, assertion, failure signal and evidence. Identify actual conflicts once. No repeat of the old matrix solely to start design.
2. Revise the existing simplify-decouple-ci proposal, specs, design and tasks together. Publish the complete revision to audit-and-analysis per AGENTS.md with immutable links, digests, verified index and independent review. Present one consolidated approval request covering changed obligations, cadence and rollback. No implied Apply, waiver or activation. Keep P-07 OPEN_LIMITATION and GATE-L5-DEP-COMPAT open. Preserve all historical misses and failures.
3. After applicable approval and activation, Singer writes failing routing and reporting tests first, then replaces orchestration on an isolated branch from verified dev. Reuse existing product tests and scripts. Compare observable outcomes and mandatory assertions. Retire old command-level equivalence only where approved. No product changes.

### Acceptance scenarios

| Case | Required observation |
| --- | --- |
| Proven inert docs only | Zero site builds and zero frozen batches. All required checks report. Target <60 s. |
| Routine product | One production build shared with preview and tests, zero frozen batches. Keep type, lint, security, budget, browser #53 and applicable mandatory assertions including P-15. Target <180 s. |
| Package, workflow, policy, mixed or uncertain scope | Run the union of applicable checks. Unknown inputs select full qualification. Missing evidence blocks success. |
| Release candidate | Trusted manual entry in build.yml calls read-only qualification.yml for one verified SHA/tree. Include both managers, both bases, packed consumers, boundary, determinism, performance and all applicable release obligations. No publish or deploy. |
| Failure controls | Prove missing or bypassed mandatory assertions, wrong target, failed dependencies and missing receipts cannot report success. Exercise cancellation recovery and rollback. |

Keep existing workflow entry points and app-bound contexts on PRs and pushes to dev/main. Preserve independent Biome and audit checks. No duplicate required producers, workflow-level path skips, privileged PR events, secrets or new services. Node 24 and reviewed full action pins. Verify cache hit and cold behavior and absence of Node 20 warnings. Report comparable hosted timings, queue, cache, sample size and execution counts separately. Preserve docs 87 s and routine 189 s as historical MISS.

Compare old and new paths in isolation before switching. Verify real push results after separately authorized integration. Keep old implementation recoverable until acceptance. Record the exact rollback revision. Sync #154, PR, Project #19, OpenSpec and continuity at material milestones.

**Execution authority** — Codex GC coordinates only. Singer implements, Kierkegaard independently reviews, Euclid alone issues the Gate verdict. All non-GC agents at every depth must use cursor/composer-2.5 via magpie with verified runtime identity. No Astra, inheritance fallback, substitution or paid expansion. Report unavailable routing. No merge, live CI switch, Ruleset change, release, deployment or Stage-2 unlock authorized here.

