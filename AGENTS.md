# Suntory Repository guidelines

## Work from a contract

Use the GitHub Issue or explicit request as the contract. Identify the scope, exclusions, constraints, observable acceptance criteria and how to verify them. Record material decisions in the existing Issue or pull request (PR). Routine changes need no separate tracking documents.

If a matching OpenSpec change exists under `openspec/changes/<id>/`, read its proposal, specifications, design and tasks as available. Keep applicable tasks aligned with verified progress. If absent, proceed from the agreed requirements without creating scaffolding.

For OpenSpec changes requiring Owner approval, publish the complete proposed change (proposal, specification deltas, design and tasks) and subsequent revisions to the existing `audit-and-analysis` branch before requesting approval. Preserve native file structure within the archived snapshot and follow the [archive policy](https://github.com/Skyline-Gazer/Suntory/blob/audit-and-analysis/docs/_meta/ARCHIVE-POLICY.md), including index and manifest verification. Provide immutable commit SHA and paths, SHA-256 digests of approval-bound files, and independent review and gate evidence at the applicable boundaries. Do not rely on local-only files or summaries as sole review evidence. Keep approved bytes and prior revisions reachable; material changes require renewed approval. Never merge the evidence branch into product history or use it as a build input; deliver accepted OpenSpec specifications and archives through the normal product PR process. Exclude secrets and private data.

Respect approved contracts and amendments within their scope. Check relevant activation records such as `docs/contract-activation-*.md` for what is in force. Preserve existing behavior unless an approved requirement changes it. Resolve material conflicts with the project owner or authorized delegate before proceeding on the affected part.

## Use current repository sources

- Read the [documentation index](docs/README.md) and [conventions](docs/conventions.md), then consult the relevant topic and [task recipes](.agents/skills/README.md). Check documented behavior against the implementation.
- Use [package.json](package.json) for runtime requirements, package manager, scripts and public exports. Consult [workflows](.github/workflows/), [contributor guidance](CONTRIBUTING.md) and effective repository protections for delivery requirements and PR targets.
- Prefer the smallest complete change using existing tools. Keep configuration and types aligned, maintain translation parity and preserve consumer compatibility. Update affected documentation in the same PR.
- Protect unrelated work. Coordinate overlapping edits before concurrent work and confirm ownership before taking over an interrupted task.
- CodeGraph is optional. When available, initialize a worktree-local index on demand. Never commit generated indexes or block development or acceptance on their absence.

## Verify and deliver

Follow [quality requirements](rules/quality.md) and [safety boundaries](rules/safety.md). Use the Superpowers practices `test-driven-development` for behavior changes and `verification-before-completion` for all work. Apply the same practices when the skills are unavailable.

Before a formally dispatched assignment or product PR, verify workspace identity with the [binding verifier](scripts/verify-workspace-binding.mjs) and apply any required readiness checks. Stop affected operations on missing or inconsistent binding evidence.

Review the diff, use Conventional Commits and keep each PR focused. Link the Issue and applicable OpenSpec change, explain how each criterion was checked and disclose remaining gaps. Preserve independent review and required checks. Keep audit archives separate from product history and preserve original evidence.
