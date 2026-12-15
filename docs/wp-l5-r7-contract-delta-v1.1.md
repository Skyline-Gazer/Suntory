# WP-L5-R7 contract delta v1.1 — write scope only (2026-12-13)

Applies to `WP-L5-R7` contract `docs/wp-l5-r7-contract.md` sha256
`aeaeb10750cc9ea63f8a59f3170ef335589292855727dc5d80e287628a5ba68a`.

## What changes

Nothing in §2 (requirement clauses), §4 (required outcomes), §6 (TDD and evidence), §7 (prohibitions) or §8
(gate criteria). The acceptance basis is unchanged.

§5 (write scope) is extended, because Astro's file-based routing is the only mechanism that can register the
locale-scoped endpoints required by §4 outcome 3, and the original list named only the existing root
entrypoints:

**Added to the allowed write scope:**

- create `src/pages/[locale]/llms.txt.ts`
- create `src/pages/[locale]/llms-full.txt.ts`
- `scripts/build-theme-package.mjs` — only the entries needed for the two new route paths to be present in the
  packed tarball, and only if the packed manifest actually requires listing them. The Contractor must report
  the exact diff and prove §4 outcome 6 from the tarball. No other change to that script.

**Verified, so no further scope is needed:** `src/integration/index.ts:306-331` globs
`src/pages/**/*.{astro,ts}` and injects a route per file, so new route files register without editing the
integration module.

**Still forbidden:** `package.json`, `pnpm-lock.yaml`, `astro.config.mjs`, `src/content.config.ts`, the feeds,
`scripts/perf-budget-gate.mjs`, `Layout.astro`, any Playwright spec, `docs/ROADMAP.md`, `main`,
`audit-and-analysis`, any other repository.

## Why this is a dispatch-instrument correction, not a scope change

The frozen product requirement — locale-scoped `llms.txt`/`llms-full.txt` — is unchanged and was already in
scope. The omission was in the file list GC wrote, not in the deliverable. This delta is recorded append-only,
committed with the candidate, and shown to `GATE-L5-R7`; it does not alter any acceptance predicate, so it does
not require a new Owner decision. If the Contractor finds that satisfying §4 needs anything beyond the list
above, it stops and reports instead of widening scope again.

— GC, 2026-12-13
