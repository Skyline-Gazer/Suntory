# suntory-theme (Disposable Shared PoC Candidate)

> **Status**: Disposable Shared PoC candidate (`0.0.0-poc.7` / `0.0.0-poc.8` upgrade overlay). Not a product release and not publishable to npm (`"private": true`, no `publishConfig`).

## Overview

`suntory-theme` is the Astro 7 integration candidate for Suntory's Round-2 Shared PoC qualification (`B2-W2-CANDIDATE-INTEGRATE`). It integrates all five accepted W1 deliverables on the disposable `poc/r2-candidate-poc7` lineage:

1. **Config, Diagnostics & RH-33 Server Boundary (`B2-W1-CONFIG-DIAG-SEC`)**: strict YAML validation, redacted diagnostics, disabled dev-private preview default, and Vite client-import rejection of `suntory-theme/config`.
2. **Taxonomy, Identity & Legacy Guard (`B2-W1-TAX-ID-LEGACY`)**: E-R2-002 v1.1 explicit frontmatter `id` + RFC 8141 `urn:post:<id>:<locale>` feed URNs, locale-aware tag slug collision checks, and fail-closed legacy/encrypted content guards.
3. **Page-Bundle Attachment Containment (`B2-W1-ATTACH-CONTAIN`)**: lexical + `realpath` dual containment validation and atomic attachment publication for eligible leaf bundles, with zero-byte leakage for private/draft/protected bundles.
4. **Surfaces, Feeds & Index Exports (`B2-W1-SURFACES-FEEDS-INDEX`)**: default and locale routes including `/index-export.json`, `/[locale]/index-export.json`, Markdown mirror directive stripping, and related-post ranking.
5. **Multilingual/CJK Pagefind Search Hook (`B2-W1-PAGEFIND`)**: opt-in post-build Pagefind indexing with zero extra burden when disabled.

## Package Exports

- `suntory-theme` — default Astro integration `suntoryTheme({ configFile?, attachments?, pagefind? })`
- `suntory-theme/attachments` — `validateAttachments`, `publishAttachments`, `cleanupStaleAttachments`
- `suntory-theme/collections` — Astro content collection schemas
- `suntory-theme/config` — server-only YAML loader & public projection (blocked in client bundles by RH-33)
- `suntory-theme/dates` — deterministic instant parsing & formatting
- `suntory-theme/identity` — E-R2-002 identity & feed URN helpers
- `suntory-theme/publication` — surface eligibility & index-export helpers
- `suntory-theme/search-pagefind` — opt-in Pagefind post-build hook
- `suntory-theme/server-boundary` — RH-33 Vite client-import guard plugin
- `suntory-theme/taxonomy` — taxonomy term lookup & normalization

## Packaging Contract

- `"private": true` with no `publishConfig` (`SEC-R11-12`).
- Explicit `files` allowlist (`index.js`, `index.d.ts`, `src`, `bin`, `README.md`) with zero npm lifecycle scripts (`G-P11-40`).
