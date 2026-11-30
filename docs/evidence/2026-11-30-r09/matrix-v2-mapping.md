# R9 — Matrix v2 Feature ID mapping

Baseline: Matrix v2 at `docs/evidence/2026-11-29-g3-cross-audit/v2/E-feature-inventory.csv` (82 rows), product `Skyline-Gazer/Suntory@9df2a1a`.

Legend: **R9 owns** — the R9 consumer contract must deliver it; **R9 consumes** — R9 routes users to it and depends on its contract; **NEW** — no Matrix v2 Feature ID exists yet; a new consumer-contract row is proposed.

| R9 capability | Matrix v2 Feature ID | Current state | Evidence basis | R9 disposition | Cross-R |
|---|---|---|---|---|---|
| Clean init (starter/template) | F-01, F-07, F-08, F-10, F-74, F-77 | MATCH | site/lang/font/content/build/config | **NEW** (starter repo) + R9 owns the documented path | R1, R2, R3 |
| Package install (npm/pnpm) | — | — | — | **NEW** (proposed R9-1 consumer install contract) | R11 |
| Theme upgrade / rollback | F-73 升级与迁移指引 | **DOC_ONLY** | upgrade/migration documented, no implementation | **NEW** (R9-2 upgrade/rollback contract); F-73 docs become consumer docs | R3 |
| Package content safety (no overwrite) | F-73, F-34, F-50 | DOC_ONLY / MATCH | upgrade docs; encryption features | **NEW** (R9-3 user-data contract) | R11 |
| Config authoring + validation | F-01, F-77, F-10 | MATCH | siteConfig, config barrel, content schema | **R9 consumes** (R3 owns format/schema; R4 owns diagnostics) | R3, R4 |
| Config versioning/migration | F-77, F-73 | MATCH / DOC_ONLY | config types; upgrade docs | **NEW** (schema version + migration table) | R3 |
| First post authoring | F-10, F-30, F-31, F-45 | MATCH | content schema, list layout, pagination, post route | **R9 owns the documented flow** | R1, R5 |
| Draft lifecycle | F-10, F-73 | MATCH / DOC_ONLY | frontmatter `draft`; upgrade docs | **R9 owns the documented semantics** (Astro has no native flag) | R1, R7, R8 |
| Translated bundle flow | F-07, F-45 | MATCH | `lang` config/post route | **R9 owns the documented flow**; layout is R2's decision | R2 |
| Media in articles | F-33, F-64, F-36 | MISMATCH | cover/imageOptimization/OG | **R9 consumes** | R1, R6 |
| Search (Pagefind) | F-13 | MATCH | navBarSearchConfig | **R9 consumes** (retain) | R2 (CJK) |
| Archive / taxonomy pages | F-46, F-47 | MISSING_FROM_DOCS | archive/categories/tags/series | **R9 consumes** (docs must exist) | R5 |
| Comments / analytics / music / pio / gallery | F-44, F-71, F-63, F-61/F-62, F-50 | MATCH / MISMATCH | optional features | **R9 consumes** (opt-in, zero-burden when off) | R1, R11 |
| Feeds / sitemap / llms.txt / meta API | F-67, F-68, F-69, F-82 | MATCH / MISSING_FROM_DOCS | rss/atom/sitemap/llms/allPostMeta | **R9 consumes** (R7/R8 own the contract) | R7, R8 |
| Deployment (platform-agnostic) | F-72 部署与平台适配 | MATCH | vercel/wrangler/deploy.yml | **R9 owns** the platform matrix + base-path requirement | R6 |
| CI / build toolchain | F-74, F-75 | MATCH / MISSING_FROM_DOCS | build scripts; workflows | **R9 consumes** (frozen-lockfile CI is the consumer-relevant part) | R6 |
| Tests | F-76 | MISSING_FROM_DOCS | 2 Playwright specs | **R9 consumes** | R10 |
| License / attribution | F-80 | MISSING_FROM_DOCS | MIT + Firefly attribution | **R9 owns** the consumer-facing notice (LICENSE + README) | R11 |
| Docs ↔ product sync | F-81 | MISSING_FROM_DOCS | doc-link check | **R9 consumes** (consumer docs must be checkable) | R3, R4 |
| Error recovery / diagnostics | — | — | — | **NEW** (proposed R9-4 troubleshooting contract with exact messages) | R4 |
| Package hygiene (`files`, peers, no install scripts) | — | — | — | **NEW** (proposed R9-5 packaging-contract row) | R11 |

## Explicit gaps R9 must close

1. **F-73 is DOC_ONLY** — upgrade/migration guidance exists as words, not as a package contract. R9 proposes the contract; #5 implements it.
2. **No Feature ID covers packaging** (`files`, `peerDependencies`, install scripts, `engines`). R9-5 proposes the row for #5/R11.
3. **No Feature ID covers consumer error recovery.** R9-4 proposes the row; the evidence catalog in this bundle is the seed.
4. **F-72's `base` behavior is not consumer-ready** (hard-coded `/`). R9 requires the contract; #5 implements.
5. **F-81's consumer docs** must be checked with the existing `check:links` mechanism once the docs repo is split (R9 consumes).
