# Native enforcement options for #154

Read-only snapshot for Skyline-Gazer/Suntory. No settings writes or integration controls attempted.

The public repository has admin permission and active org admin membership. The org plan is Free. The org rules endpoint returned 404 with an admin:org scope diagnostic. This is not evidence of an empty list. The Actions token defaults to read and cannot approve reviews. The effective branch rules attach quality, Astro Check for Node.js 24 and Astro Build for Node.js 24 to app 15368 on both branches. Current branch rulesets 28984153 and 28763396 have empty bypass lists in a subsequent admin read after the preliminary assessment. The classic dev branch protection endpoint returned 404. The rulesets are active.

1. Keep current execution and protections. Recommended until both controls are proved. No change to main or the three contexts. This leaves 1.4 open.
2. Separately authorize changing only dev strict_required_status_checks_policy from false to true in rule 28984153, retaining its three app-bound checks. Main already has this setting. Validate base advancement on an authorized disposable PR and confirm the prior successful tuple cannot merge. Revert this single field if the trial fails under corresponding rollback approval. Strict freshness alone cannot prevent same-app check substitution.
3. A native organization required workflow sourced from a trusted protected ref could bind policy independently. GitHub's feature metadata restricts this to GHEC and GHES 3.12 or newer. Unavailable on this Free organization regardless of token scope. No paid option pursued. Code-owner reviews alone cannot establish machine identity for the exact workflow and assertion inventory. No alternate trust model approved.

Source https://github.com/github/docs/blob/82d51b356855e5e20268c269a728f3d9cf9533d1/data/features/repo-rules-required-workflows.yml

Before any reduced execution, independently verify base-only advance, guard removal and replacement by the same Actions app, cancellation and stale-attempt failure at integration. A passing candidate poll cannot substitute for enforcement. No final gate verdict.
