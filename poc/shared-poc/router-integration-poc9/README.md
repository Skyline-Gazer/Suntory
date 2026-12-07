# W6B CSS-Only Cross-Document View Transitions Overlay (`0.0.0-poc.9` / `0.0.0-poc.10`)

Implements Owner L4 ruling **`ICR-OD-10 = D`** (`GH #15#issuecomment-7468573713`) and **`Performance_Budget = B`** (mandatory `0 B` router JS, `<= 1.0 KB` gzip router CSS delta) atop frozen `poc.7` without modifying `poc/shared-poc/theme/**` or `poc.[1-8].tgz`:

- `overrides/package.json` — bumps version to `0.0.0-poc.9` (preserving `private: true`, no `publishConfig`, zero lifecycle scripts, zero new runtime dependencies).
- `overrides/src/views/Base.astro` — embeds CSS `@view-transition { navigation: auto; }` and `@media (prefers-reduced-motion: reduce) { @view-transition { navigation: none; } }` directly inside `Base.astro` `<style is:global>`, ensuring 100% parity across `astro dev` and `astro build`, subpath (`config.base`) safety, progressive Pure MPA fallback, and `0 B` client router JS.
- `overrides-poc10/package.json` — bumps version to `0.0.0-poc.10` for the C2 upgrade-test overlay (`build-qpkg-poc10.sh`).
