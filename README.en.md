<div align="center">

# Suntory

An Astro 7 blog product baseline based on [Firefly](https://github.com/CuteLeaf/Firefly).

</div>

## Positioning

Suntory is the single product baseline of this repository: Firefly 6.17.0 (upstream `master` @ `5de25c40`) is the source of code truth, plus two baseline-correction commits that form the "corrected Firefly product baseline":

1. `968208c` — GitHub Pages deploy workflow restricted to the upstream repository;
2. `1f57a0d` — unlicensed third-party model/audio assets pruned (`public/pio/models`, `public/assets/music`).

Stack: Astro 7 + Svelte 5 + Tailwind CSS 4 + TypeScript 6; Biome for formatting and linting; pnpm 12.23.0 (pinned via `packageManager`), Node.js ≥ 22.23.4 (pinned via `engines`).

## Features

Inherited from Firefly, described as-is at the current baseline — no unimplemented trims or additions:

**Core**
- Astro 7 + Tailwind CSS 4 static site with Svelte 5 interactive components (search, settings panel, pagination) and Swup page transitions;
- Pagefind client-side full-text search (`pagefind.yml` controls exclusions);
- Internationalization (zh_CN / zh_TW / en / ja / ru / ko / es, `src/i18n/`);
- Four content collections: `posts`, `spec` (about/guestbook), `dynamic` (microblog), `projects` — defined in `src/content.config.ts`.

**Personalization**
- Wallpaper modes: banner / fullscreen / overlay / none (home text, typewriter, waves, gradient);
- Post list layouts: list / grid / masonry with configurable cover position and meta;
- Composable sidebar widgets (profile, announcement, music, categories, tags, calendar heatmap, …);
- Comment systems: Twikoo / Waline / Artalk / Giscus / Disqus (`commentConfig.type`);
- Analytics: Google Analytics, Microsoft Clarity, Umami, 51la;
- Music player (Meting API / local audio), Live2D / Spine mascots (pruned from dist when disabled);
- Draft previews, unlisted posts and indexing controls, galleries, friends, booknav, external data pages (bilibili / MAL / VNDB / Bangumi);
- Font management (Google / fontsource / bunny / fontshare / local, build-time subsetting), footer HTML injection, 360° theme hue.

## Quick start

```bash
pnpm install          # preinstall enforces pnpm; use the official npm registry
pnpm dev              # dev server at localhost:4321
pnpm build            # production build (data generation → astro build → pruning → font subsets → minify → Pagefind)
pnpm preview          # preview the production build
```

Content and daily commands:

| Command | Purpose |
| --- | --- |
| `pnpm new-post <filename>` | Scaffold a blog post (timestamped slug, pinyin transliteration) |
| `pnpm new-dynamic` (`new-d`) | Scaffold a microblog (dynamic) entry |
| `pnpm lqips` | Regenerate `src/constants/lqips.json` (image gradient placeholders) |
| `pnpm github-cards` | Regenerate `src/constants/github-card-data.json` |
| `pnpm check` / `pnpm type-check` | Astro diagnostics / TypeScript check (covers `scripts/`) |
| `pnpm lint` / `pnpm format` | Biome check / format (writes files; scope `./src ./scripts`) |
| `pnpm test:code-groups` | Playwright browser tests (code groups, port 4336) |

## Documentation

| Document | Content |
| --- | --- |
| [`AGENTS.md`](AGENTS.md) | AI agent entry point: which doc to read per task type |
| [`CLAUDE.md`](CLAUDE.md) | Claude Code quick reference (commands + architecture + constraints) |
| [`docs/README.md`](docs/README.md) | Engineering documentation index and maintenance rules |
| [`docs/architecture.md`](docs/architecture.md) | Layering, Swup, i18n, generated constants |
| [`docs/content-guide.md`](docs/content-guide.md) | Frontmatter of the four collections and authoring workflow |
| [`docs/configuration.md`](docs/configuration.md) | The `src/config/` system |
| [`docs/markdown-pipeline.md`](docs/markdown-pipeline.md) | Markdown/MDX pipeline and author syntax |
| [`docs/features.md`](docs/features.md) | Feature map (entry files + config + disabled behavior) |
| [`docs/deployment.md`](docs/deployment.md) | Build pipeline and deployment targets |
| [`docs/conventions.md`](docs/conventions.md) | Code style, naming, type alignment, commit rules |
| [`docs/ci.md`](docs/ci.md) | CI workflow matrix and current trigger state |
| [`rules/quality.md`](rules/quality.md) | Quality gates and validation matrix |
| [`rules/safety.md`](rules/safety.md) | Safety red lines and destructive-operation boundaries |
| [`docs/code-groups.md`](docs/code-groups.md) | Code-group syntax deep dive (inherited upstream doc, still accurate) |

Upstream user documentation (theme setup, tutorials) lives in the Firefly docs repository; this repository's `docs/` maintains engineering facts only.

## Deployment

- **Vercel** (default, `vercel.json`)
- **Cloudflare Workers** (`wrangler.jsonc`, set the `CF_WORKERS` env var)
- **GitHub Pages** (`deploy.yml`, upstream-repository gated — see `docs/deployment.md`)

## License & credits

- [Fuwari](https://github.com/saicaca/fuwari) (MIT © saicaca) → [Firefly](https://github.com/CuteLeaf/Firefly) (MIT © CuteLeaf) → Suntory.
- This repository stays MIT-licensed; `README.md` is the Chinese edition, and `docs/README.ja.md`, `docs/README.ko.md`, `docs/README.zh-TW.md` are inherited upstream product-intro translations.
