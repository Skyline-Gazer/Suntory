# CLAUDE.md

Guidance for Claude Code. `AGENTS.md` is the full agent entry point (read order by task type); `docs/` holds the per-topic authority documents. This file is a quick sheet: commands, architecture digest, hard constraints.

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Dev server at `localhost:4321` |
| `pnpm build` | Production build (see `docs/deployment.md` for the chain) |
| `pnpm preview` | Preview production build |
| `pnpm check` | `astro check` diagnostics |
| `pnpm type-check` | `tsc --noEmit --isolatedDeclarations` over `src/` + `scripts/` |
| `pnpm exec biome ci ./src` | Read-only lint/format check (never use `pnpm lint`/`format` for review — they write) |
| `pnpm new-post <filename>` / `pnpm new-dynamic` (`new-d`) | Scaffold content |
| `pnpm lqips` | Regenerate `src/constants/lqips.json` |
| `pnpm github-cards` | Regenerate `src/constants/github-card-data.json` |
| `pnpm test:code-groups` | Playwright suite, port 4336 (first run: `pnpm exec playwright install chromium`) |

pnpm is enforced (`preinstall`); Node.js ≥ 22.23.4.

## Architecture digest

- **Astro 7 static + Svelte 5 islands.** `.astro` for static layout/content; `.svelte` for interactive UI (search, settings, pagination), hydrated with `client:load` / `client:visible` / `client:only` as needed.
- **Swup** provides SPA-like transitions between multiple container targets; persistent-shell logic must hook Swup lifecycle events. Details: `docs/architecture.md`.
- **Configuration-driven.** Every feature toggle lives in `src/config/*Config.ts`, typed by the mirror file in `src/types/`, exported via the `@/config` barrel. Details: `docs/configuration.md`.
- **Layouts.** `src/layouts/Layout.astro` is the HTML shell (head, theme init, analytics, Swup hooks); `MainGridLayout.astro` adds the grid, sidebar(s), navbar, wallpaper, footer.
- **Content collections** in `src/content.config.ts`: `posts`, `spec`, `dynamic`, `projects`. Authoring rules: `docs/content-guide.md`.
- **Markdown pipeline**: 15 个本地自定义插件（`src/plugins/`）+ npm 插件（Mermaid, PlantUML, KaTeX, GitHub cards, reading time, wiki links, …）。Order and author syntax: `docs/markdown-pipeline.md`.
- **Generated constants** (committed, never hand-edit): `src/constants/lqips.json`, `src/constants/github-card-data.json`, `src/constants/icons-data.json` (no generator script at this baseline).
- **Path aliases** (`tsconfig.json`): `@components/*`, `@assets/*`, `@constants/*`, `@utils/*`, `@i18n/*`, `@layouts/*` → `./src/<dir>/*`; `@/*` → `./src/*`.

## Hard constraints

- Scroll-linked work in `src/utils/` is rAF-throttled and must stay cheap on mobile — do not regress it. Full rules: `docs/conventions.md` §Scroll performance.
- Encrypted posts are client-side AES-256-GCM (`src/utils/crypto-utils.ts`); never weaken the crypto or move decryption server-side.
- All user-visible copy goes through `src/i18n/` (7 locales, parity required).
- No secrets in config files; platform envs only.
- Docs must match the code: a change that alters documented behavior updates the matching `docs/` file in the same PR (`docs/README.md` maintenance rules).
- Baseline facts (what this product is, what is pruned/disabled): `README.md` §定位.
