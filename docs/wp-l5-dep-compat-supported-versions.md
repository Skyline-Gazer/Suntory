# WP-L5-DEP-COMPAT — supported dependency versions (Family A)

Implementation family **A** keeps the Astro `7.4.14` baseline and removes the in-manifest peer contradiction by exact-pinning the MDX integration and declaring Markdown Satteri as a runtime dependency.

## Exact pins (peer-bearing, corrected)

| Declaration | Section | Version | Notes |
|---|---|---|---|
| `@astrojs/mdx` | `dependencies` | `8.1.6` | Admits only this version. Registry peers: `astro ^7.2.10`, `@astrojs/markdown-satteri ^0.4.0`, `@astrojs/markdown-remark ^7.3.0` (optional). Satisfied by the theme's `astro` peer `7.4.14`, runtime `@astrojs/markdown-satteri` `0.4.10`, and `@astrojs/markdown-remark` `^7.3.10` resolution. |
| `@astrojs/markdown-satteri` | `dependencies` | `0.4.10` | Defence in depth: explicit provider in the packed tarball. No peers on this release. |
| `@astrojs/starlight` | `dependencies` | `0.41.7` | Satisfies `expressive-code-language-badge`’s optional Starlight peer at the repository-resolved version so pnpm cannot auto-select Starlight `0.43.x` (which pulls `@astrojs/mdx@8.2.0` and breaks strict peer checks against Astro `7.4.14`). |
| `astro` | `peerDependencies` | `7.4.14` | Unchanged exact shipped peer. |
| `@astrojs/svelte` | `peerDependencies` | `9.1.6` | Unchanged exact shipped peer. |

The prior caret on `@astrojs/mdx` (`^8.1.6`) also admitted `8.2.0`, which requires `astro ^7.5.0` and `@astrojs/markdown-satteri ^0.5.0` and contradicted the theme's own pins. That is the defect this WP closes.

## Retained open ranges (outside the corrected peer set)

All other `dependencies`, `devDependencies` and optional `peerDependencies` entries that remain caret or patch ranges are **outside the astro / mdx / markdown-satteri peer set** identified in Phase 1 against the `7f0c05b1` lockfile, unless a future range member introduces an applicable peer — in which case the declaration must be exact-pinned or covered by a §3.1(ii) invariant before acceptance.

See `dispatch/wp-l5-dep-compat-phase1-family-selection.md` for the full Phase 1 manifest proposal and inventory.

## Pre-existing override (not modified by this WP)

| Location | Entry | Participation in astro / mdx / satteri peers |
|---|---|---|
| `pnpm-workspace.yaml` (out of §5 write scope) | `overrides: katex: "^0.19.1"` | Not applicable to the three named packages; affects KaTeX for `rehype-katex`. |
| `pnpm-lock.yaml:184–185` | mirrors the workspace override | Same classification; lockfile override scan rejects only astro/mdx/satteri keys. |

Compatibility for this WP must not rely on that override; Phase 2 consumer evidence must show peer cleanliness with strict enforcement independent of repository-only workspace settings.

## Verification

- Static audit: `scripts/check-dep-peer-compat.mjs` and `pnpm test:wp-l5-dep-compat` (unit/RED/GREEN and negative controls).
- Frozen install alignment: `devbox-install install` after lockfile importer edits (Stage B).
- Packed strict consumers: `scripts/lib/dep-compat-consumer.mjs` with `--strict-peer-deps` / `--strict-peer-dependencies` (Stage B / CI).