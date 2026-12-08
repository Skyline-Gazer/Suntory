# First-Stage Coding Work Packages — Suntory (`origin/dev` Target)

> **Status**: **`FROZEN (PLAN_FREEZE) — WAVE 1A CODING RELEASED`** (Owner Forward Release Authorization `2026-12-07`; `OD-REM-01..07` approved per SPEC §(c); `GATE-OWNER-OVERALL-POC-ACCEPTANCE` & `GATE-AUTH-L5` satisfied).
> **Pinned Final Shared PoC Candidate (`BLK-01=A` off `921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`, zero graft)**: Source `683cbbcf3e72bf9db7cbfbae3e6c0006c1219c0e`; `poc.9.tgz` (`896ed2d009e50f25c33ca9bdc7b755914387d0804d1331c17ac9912d93fd8410`, `49,225 B`); `poc.10.tgz` (`ae88f8e804b39ca39f93473d1bfc8d49623f26ce7f7fbaeaf54da92d66c1288e`, `49,383 B`).
> **Gate State**: W7 (`PR #95` @ `b1fc9b1e`) and Track A `poc.10` security closure (`PR #96` @ `d7e71698`) are merged and accepted; `Overall Shared PoC Acceptance`, `SPEC_FREEZE` (`Gate B`), `PLAN_FREEZE`, and Wave 1A Coding Release (`L5-WP-01, 02, 03, 04, 06`) are authorized (`L5-WP-05` held for Issue `#6` compliant replacement assets). All product PRs target `Skyline-Gazer/Suntory` `dev` (`4b9519372c18311b7a09ed38feff980aeff5d714`) under existing merge authorization rules.
> **Decomposition Law (`AGENTS.md` §2)**: Every **concurrent (non-ordered)** pair across all 13 packages (`L5-WP-01..L5-WP-10`, `L5-WP-11A`, `L5-WP-11B`, `L5-WP-11C`) — including all 6 Wave 1A packages (`L5-WP-01..06`) and concurrent Stage-2 units (`L5-WP-11A` || `L5-WP-11B`) — has **100% pairwise disjoint writable paths** (programmatically verified: `0` missing existing paths, `13/13` acyclic, `24` concurrent pairs, `0` write-scope overlaps). Every shared hub file touched across later waves is serialized by an **explicit acyclic DAG dependency edge** so `pnpm astro check`, `biome ci`, and `pnpm build` pass on every single PR without merge conflicts.

---

## Package Matrix & Parallelism Topology (13 Packages)

| WP ID | Track / Wave | Status | Concern | Dependencies (Acyclic DAG) |
| --- | --- | --- | --- | --- |
| `L5-WP-01` | Security & Tooling | `CONFIRMED` | Retained escaping, YAML quoting, `.env.*` ignore, OG/font containment (`SEC-R11-*`) | `None` (**Wave 1A Parallel**) |
| `L5-WP-02` | Optional Feature | `CONFIRMED` | `F-40` PlantUML default-OFF + external rendering server ban (`TRIM-TODO-01`) | `None` (**Wave 1A Parallel**) |
| `L5-WP-03` | Optional Configs | `CONFIRMED` | Standalone optional configs default OFF + demo credential/URL scrubbing | `None` (**Wave 1A Parallel**) |
| `L5-WP-04` | Base & Discovery | `CONFIRMED` | `#17` `astro.config.mjs` `base` parametrization, `Layout.astro` feed discovery links, `rss.xml`/`atom.xml`/`feed-utils`, `OD-08` `robots.txt` `/_astro/` fix, pagefind root | `None` (**Wave 1A Parallel**) |
| `L5-WP-05` | Asset Provenance (`#6`) | `CONFIRMED_GATE` | Replace unresolved wallpaper/avatar demo assets + candidate-tree CI provenance audit (needs Owner `#6` sign-off) | `None` (**Wave 1A Parallel, after `#6` pick**) |
| `L5-WP-06` | CI / E2E (`#53`) | `CONFIRMED` | Reuse `CodeGroupManager.spec.ts` + add CoreJourneys, Accessibility & baseline-supported DisabledBurden harness | `None` (**Wave 1A Parallel**) |
| `L5-WP-07` | Product Trim 1 (`#3`) | `CONFIRMED` | `F-50` Gallery removal + fail-closed consumer `public/gallery/**` build guard + `sharp`/`Fancybox` (`F-65`) protection | `L5-WP-04`, `L5-WP-05` (**Wave 1B Step 1**) |
| `L5-WP-08` | Product Trim 2 (`#3`) | `CONFIRMED` | `F-48` + `F-70` Memos/Dynamic & API removal + `marked`/`sanitize-html` split | `L5-WP-07` (**Wave 1B Step 2**) |
| `L5-WP-09` | Product Trim 3 (`#3`) | `CONFIRMED` | `F-60..63` Sakura/Live2D/Spine/Music removal + remaining shell optional defaults + disabled route 404s (`booknav`/`sponsor`/`vndb`) + full `DisabledBurden` E2E activation | `L5-WP-01`, `L5-WP-02`, `L5-WP-03`, `L5-WP-06`, `L5-WP-08` (**Wave 1B Step 3**) |
| `L5-WP-10` | Product Trim 4 (`#3`) | `CONFIRMED` | `F-34` Article encryption removal + symlink-safe `realpath` quarantine + canonical `draft`/`private`/`noindex`/`unlisted` predicate + `PublicationSurfaces` E2E | `L5-WP-09` (**Wave 1B Step 4**) |
| `L5-WP-11A` | Stage-2 Identity & Content | **`PROVISIONAL_L5_GATE`** | Content/Feed Identity (`E-R2-002 v1.1` explicit `id` + per-locale decoded uniqueness), Leaf Page Bundle Attachment Containment (`ICR-OD-05=A`), & Publication/Feed/Index-Export alignment (`llms-full.txt`, static taxonomies) | `L5-WP-10` (**Wave 2A Parallel** with `11B`) |
| `L5-WP-11B` | Stage-2 Router & A11y | **`PROVISIONAL_L5_GATE`** | CSS `@view-transition` Router Cutover (`ICR-OD-10=D`, `0 B` router JS, `<= 1.0 KB` gz router CSS delta), Swup Retirement, & `RH-28` 3 Hard L5 A11y Landmarks (`skip-to-main`, `<nav aria-label>`, `<footer>`) + Stage-2 `Accessibility.spec.ts` | `L5-WP-10` (**Wave 2A Parallel** with `11A`) |
| `L5-WP-11C` | Stage-2 Perf & Cache Gate | **`PROVISIONAL_L5_GATE`** | Product Performance Baseline & Methodology (`Performance_Budget=B`, L5 `<= 30 s` scale-300 & `<= 35 KB` gz critical CSS telemetry, no extra pre-dev PoC) + `ICR-OD-08=C` Content-Hash Pre-Check & Dual Astro CI Cache Wiring | `L5-WP-11A`, `L5-WP-11B` (**Wave 2B Convergence Gate**) |

---

## `L5-WP-01` — Security Escaping, YAML Quoting, `.env.*` Ignore & Path Containment (`CONFIRMED`)

- **Stable ID**: `L5-WP-01`
- **Exact `dev` Source Paths**:
  - `scripts/new-post.js`
  - `.gitignore`
  - `src/utils/toc-shared.ts`
  - `src/components/widget/Calendar.astro`
  - `src/utils/schema-utils.ts`
  - `src/pages/about.astro`
  - `src/pages/og/[...slug].ts`
  - `scripts/subset-fonts.ts`
  - `scripts/security-regressions.test.mjs`
- **Single-Writer Scope**: Exclusive writer on all 9 files during Wave 1A. Defines `serializeJsonLd()` in `src/utils/schema-utils.ts` (escaping `<`, `\u2028`, `\u2029`) and wires `about.astro`; does NOT touch `Layout.astro` or `posts/[...slug].astro` yet (consumed cleanly by `L5-WP-09` and `L5-WP-10`).
- **Dependencies**: None (branches directly from `origin/dev`).
- **Interface Boundaries**: Exports `serializeJsonLd(data: unknown): string` from `src/utils/schema-utils.ts` (`Layout.astro` and `posts/[...slug].astro` adopt it in `WP-09`/`WP-10`); `toc-shared.ts` preserves `computeTocItems()` / `renderTocItemHTML()` signatures while HTML-escaping text, `href`, and `headingId`; `subset-fonts.ts` honors `BASE_URL` env/config prefix while keeping relative asset containment via `scripts/lib/safe-path.ts`.
- **Exclusions**: Do NOT modify `astro.config.mjs`, `package.json`, `Layout.astro`, `posts/[...slug].astro`, `src/config/*`, or `F-34/48/50/60..63` feature files.
- **TDD RED → GREEN Test Cases**:
  1. **RED→GREEN (`SEC-R11-04` YAML quoting in `new-post.js`)**: `node --import tsx --test` invokes `new-post.js` with `title` containing `": \ninjected: true"` or `# comment`; **RED** baseline emits raw unquoted frontmatter key corruption (`title: ${args[0]}`); **GREEN** quotes/escapes YAML scalar safely (`JSON.stringify` or YAML-safe scalar) and parses identically via `gray-matter`.
  2. **RED→GREEN (`SEC-R11-05a` JSON-LD `</script>` breakout)**: Unit test passes `{ name: "</script><script>alert(1)</script>" }` into `serializeJsonLd()` and renders `/about/`; **RED** raw `JSON.stringify` contains literal `</script>`; **GREEN** emits `\u003c/script\u003e` and parses back cleanly.
  3. **RED→GREEN (`SEC-R11-05b` Calendar `innerHTML`)**: Test `Calendar.astro` helper with `<img src=x onerror=1>` title; **RED** template injects unescaped `${post.title}`; **GREEN** escapes or constructs DOM nodes with `textContent` and `encodeURIComponent` href segment.
  4. **RED→GREEN (`SEC-R11-05c` TOC escaping)**: `renderTocItemHTML({ headingId: 'a" onclick="x', href: '#a', text: '<b>x</b>', ... })`; **RED** outputs raw `<b>x</b>` and unescaped `headingId`; **GREEN** escapes text/attrs (`&lt;b&gt;x&lt;/b&gt;`).
  5. **RED→GREEN (`SEC-R11-08e` `.gitignore`)**: Verify `git check-ignore` on synthetic `.env.local`, `.env.staging`, `.env.mal.local`, while keeping `!.env.example` tracked; **RED** `.gitignore` only lists `.env` and `.env.production`; **GREEN** adds `.env.*` + `!.env.example`.
  6. **RED→GREEN (`SEC-R11-10a/10b` OG & font containment)**: Test `og/[...slug].ts` `loadImageAsArrayBuffer("../../package.json")` and `subset-fonts.ts` symlinked font outside workspace; **RED** `og/[...slug].ts` reads `./src/../../package.json` or follows symlink escape; **GREEN** rejects via `resolveWithinRoot` / `resolveWorkspacePath` and returns transparent PNG fallback.
- **Negative Controls**: Symlink outside `src/`/`public/`, URL-encoded `..%2f` in `new-post.js` (`resolveWithinRoot` still blocks), `javascript:` in TOC hrefs rejected, non-public `import.meta.env` test in `security-regressions.test.mjs` remains strict PASS.
- **CI Checks**: `pnpm astro check`, `pnpm type-check`, `pnpm exec biome ci ./src ./scripts`, `pnpm test:security`, `pnpm build`, `pnpm check:links`.
- **Independent QA Criteria**: Non-author reviewer runs `pnpm test:security` on clean worktree and inspects generated HTML of `/about/` + OG fallback logs.
- **Expected PR Deliverable**: Single PR `fix(security): harden YAML quoting, rendering escaping, .gitignore and OG/font path containment`.

---

## `L5-WP-02` — PlantUML Default-OFF & External Service Ban (`CONFIRMED`)

- **Stable ID**: `L5-WP-02` (`F-40`, `TRIM-TODO-01`)
- **Exact `dev` Source Paths**:
  - `src/config/plantumlConfig.ts`
  - `src/types/plantumlConfig.ts`
  - `src/plugins/remark-plantuml.js`
  - `src/plugins/rehype-plantuml.mjs`
  - `src/plugins/plantuml-encoder.js`
  - `src/plugins/plantuml-render-script.js`
  - `src/plugins/plantuml-theme-switch.js`
  - `src/content/posts/markdown-plantuml.md`
  - *(new)* `scripts/plantuml-boundary.test.mjs`
- **Single-Writer Scope**: Exclusive writer on PlantUML config, types, remark/rehype plugins, encoder/runtime scripts, and PlantUML sample post.
- **Dependencies**: None (`origin/dev`). (Note: `TRIM-TODO-01` evaluates future local renderer cost separately; this WP enforces the approved default-OFF + no-external-service invariant now.)
- **Interface Boundaries**: `plantumlConfig` retains exported symbol name imported by `astro.config.mjs` (`import { plantumlConfig } from "./src/config"`); `remarkPlantuml` & `rehypePlantuml` preserve exact plugin signatures expected by `astro.config.mjs`.
- **Exclusions**: Do NOT modify `astro.config.mjs`, `src/config/index.ts`, or `rehype-mermaid.mjs`.
- **TDD RED → GREEN Test Cases**:
  1. **RED→GREEN (Default OFF)**: Test built output of `/posts/markdown-plantuml/`; **RED** `plantumlConfig.enable` is `true` in `origin/dev`, injecting `plantuml-diagram-container` `<img src="https://www.plantuml.com/plantuml/svg/...">`; **GREEN** sets `plantumlConfig.enable = false` and clears `server: ""`, causing ```plantuml``` blocks to render cleanly via Expressive Code with **zero** `.plantuml-container` DOM and **zero** `plantuml.com` URLs in `dist/`.
  2. **RED→GREEN (External service forbidden)**: Even if a test sets `plantumlConfig = { enable: true, server: "https://www.plantuml.com/plantuml" }` (any `http(s):` remote server), `remarkPlantuml` MUST fail closed (throw explicit config validation error `PLANTUML_EXTERNAL_SERVICE_FORBIDDEN`, refusing to embed external image URLs).
- **Negative Controls**: Mermaid (`F-39`) and KaTeX (`F-41`) posts continue rendering normally; Expressive Code still highlights ```plantuml``` blocks when `enable: false`; zero `plantuml-theme-switch.js` inline `<script>` emitted in disabled builds.
- **CI Checks**: `pnpm astro check`, `pnpm type-check`, `pnpm exec biome ci ./src ./scripts`, `node --import tsx --test scripts/plantuml-boundary.test.mjs`, `pnpm build`, Playwright grep asserting zero `plantuml.com` strings in `dist/`.
- **Independent QA Criteria**: Independent reviewer confirms `dist/` contains zero `https://www.plantuml.com` references and confirms ```plantuml``` still renders legible highlighted source on `/posts/markdown-tutorial/` and `/posts/markdown-plantuml/`.
- **Expected PR Deliverable**: Single PR `fix(markdown): disable PlantUML by default and forbid external PlantUML rendering service` + paired `#9` Firefly-Docs note for `plantuml.md` (`DOCS-01`).

---

## `L5-WP-03` — Standalone Optional Config Zero-Burden & Demo Scrub (`CONFIRMED`)

- **Stable ID**: `L5-WP-03` (`F-17`, `F-25`, `F-33`, `F-44`, `F-49`, `F-52`, `F-59`, `F-71`)
- **Exact `dev` Source Paths**:
  - `src/config/announcementConfig.ts`
  - `src/config/backgroundWallpaper.ts`
  - `src/config/booknavConfig.ts`
  - `src/config/sponsorConfig.ts`
  - `src/config/commentConfig.ts`
  - `src/config/analyticsConfig.ts`
  - `src/config/friendsConfig.ts`
  - `src/config/coverImageConfig.ts`
  - *(new)* `scripts/config-defaults.test.mjs`
- **Single-Writer Scope**: Exclusive writer on these 8 standalone `src/config/` modules (`siteConfig.ts` & `sidebarConfig.ts` stay untouched for Wave 1B `WP-09`).
- **Dependencies**: None (`origin/dev`).
- **Interface Boundaries**: Preserves all TypeScript export types (`AnnouncementConfig`, `BackgroundWallpaperConfig`, `BooknavPageConfig`, `BooknavGroup[]`, `SponsorConfig`, `CommentConfig`, `AnalyticsConfig`, `FriendsPageConfig`, `CoverImageConfig`) consumed by `src/config/index.ts`, pages, and layouts.
- **Exclusions**: Do NOT modify `src/config/siteConfig.ts`, `src/config/sidebarConfig.ts`, `src/config/dynamicConfig.ts`, `src/config/galleryConfig.ts`, `src/config/musicConfig.ts`, `src/config/pioConfig.ts`, `src/config/effectsConfig.ts`, `src/layouts/*.astro`, or `src/pages/**`.
- **TDD RED → GREEN Test Cases**:
  1. **RED→GREEN (Default OFF & Zero External Demo URLs)**: Assert default config values in `backgroundWallpaper` (`playerEnable: false`, `waves.enable: { desktop: false, mobile: false }`, `gradient.enable: { desktop: false, mobile: false }`, `carousel.enable: false`, `homeText.typewriter.enable: false`, `src.playerUrl: ""`), `sponsorConfig` (`showButtonInPost: false`, `showSponsorsList: false`, `sponsors: []`), `analyticsConfig` (`googleAnalyticsId: ""`, `microsoftClarityId: ""`, `umamiAnalytics.websiteId: ""`, `la51Analytics.Id: ""`), `booknavPageConfig.favicon.enabled: false`; **RED** baseline fails on `waves`/`gradient`/`typewriter`/`playerEnable`/`showButtonInPost`/`favicon.enabled` being `true` + external demo links (`bed.twoleaf.cn`, `weavatar.com`); **GREEN** flips defaults OFF and removes upstream personal demo entries while keeping TypeScript compilation intact.
- **Negative Controls**: Existing `F-23` static wallpaper (`mode: "banner"` / `"fullscreen"` / `"overlay"` / `"none"`) still resolves valid local background configuration; `commentConfig.type` stays `"none"` with zero DOM/network regression.
- **CI Checks**: `pnpm astro check`, `pnpm type-check`, `pnpm exec biome ci ./src ./scripts`, `node --import tsx --test scripts/config-defaults.test.mjs`, `pnpm build`.
- **Independent QA Criteria**: Reviewer inspects `dist/index.html` and verifies zero `bed.twoleaf.cn`, `weavatar.com`, analytics script tags, or wave canvas markup in default build.
- **Expected PR Deliverable**: Single PR `chore(config): enforce zero-extra-burden defaults and scrub demo endpoints in standalone configs` + paired `#9` Firefly-Docs note (`B3`, `DOCS-01`).

---

## `L5-WP-04` — Base-Path URI Parametrization, Subpath Feeds & `robots.txt` Discovery Hygiene (`CONFIRMED`)

- **Stable ID**: `L5-WP-04` (`#17`, `OD-08`, `F-67`, `F-68`)
- **Exact `dev` Source Paths**:
  - `astro.config.mjs` *(parameterize `base: process.env.BASE_URL || "/"` at line 142 so subpath builds work independently in `WP-04`)*
  - `src/layouts/Layout.astro` *(parameterize RSS/Atom `<link rel="alternate">` discovery hrefs at lines 502 & 509 with `BASE_URL`)*
  - `src/pages/robots.txt.ts`
  - `src/utils/url-utils.ts`
  - `src/pages/rss.astro`
  - `src/pages/atom.astro`
  - `src/pages/rss.xml.ts`
  - `src/pages/atom.xml.ts`
  - `src/utils/feed-utils.ts`
  - `scripts/run-pagefind.ts`
  - `scripts/site-root.ts`
  - *(new)* `scripts/base-path.test.mjs`
- **Single-Writer Scope**: Exclusive writer in Wave 1A on `astro.config.mjs` (`base` option only), `Layout.astro` (RSS/Atom discovery links only), URL joining, `robots.txt.ts`, RSS/Atom HTML helper pages AND actual `rss.xml.ts`/`atom.xml.ts`/`feed-utils.ts` endpoints, `site-root.ts`, and Pagefind postbuild script. All subsequent Wave 1B edits to `astro.config.mjs`, `Layout.astro`, or `feed-utils.ts` (`WP-07`, `WP-09`, `WP-10`) are serialized via explicit DAG dependencies on `WP-04`.
- **Dependencies**: None (`origin/dev`).
- **Interface Boundaries**: Preserves exported APIs in `src/utils/url-utils.ts` (`url`, `getPostUrlBySlug`, `getTagUrl`, `getCategoryUrl`, `getCanonicalUrl`, `removeFileExtension`, `isArticleDetailPage`), `src/utils/feed-utils.ts` (`renderFeedEntries`, `buildAtomFeed`), and `scripts/site-root.ts` (`resolveSiteRoot`). Leaves `astro.config.mjs` integrations (`hideEncryptedFromSitemap`, gallery/dynamic filters) and `Layout.astro` feature mounts untouched for Wave 1B.
- **Exclusions**: Do NOT remove `F-34/48/50/60..63` features in `astro.config.mjs` or `Layout.astro`; do NOT modify `src/pages/llms.txt.ts` or `src/config/*`.
- **TDD RED → GREEN Test Cases**:
  1. **RED→GREEN (`OD-08` & `#17` generated `robots.txt` under root & subpath builds)**: Run actual Astro build with default `BASE_URL="/"` AND `BASE_URL="/blog/" pnpm build`; **RED** baseline hardcodes `base: "/"` (`astro.config.mjs:142`), emits `Disallow: /_astro/`, and omits `/blog/` in `Sitemap:` and `Disallow:` directives; **GREEN** builds with `base: "/blog/"`, removes `Disallow: /_astro/`, and emits `/blog/`-prefixed `Sitemap:` and `Disallow:` lines in generated `dist/robots.txt`.
  2. **RED→GREEN (`#17` subpath `rss.xml`, `atom.xml`, and `Layout.astro` discovery links)**: Inspect generated `dist/rss.xml`, `dist/atom.xml`, and `dist/index.html` from `BASE_URL="/blog/" pnpm build`; **RED** baseline emits root-relative post links, `atom.xml` `selfLink` without `/blog/`, and `<link rel="alternate" href="${Astro.site}rss.xml">` / `atom.xml` without `/blog/`; **GREEN** emits `/blog/`-prefixed feed item URLs, Atom self/alternate links, and `<link rel="alternate">` discovery URLs in `dist/index.html`.
  3. **RED→GREEN (`#17` `url()`, `rss.astro`/`atom.astro`, `site-root.ts`, `run-pagefind.ts`)**: Run unit tests with `BASE_URL="/sub/"` vs `"/"`; **RED** `rss.astro`/`atom.astro` copy URLs or `site-root.ts` root detection fail or duplicate slashes under non-root base; **GREEN** resolves clean `joinUrl` + base-aware paths.
- **Negative Controls**: Canonical URLs for `/archive/` and `/search/` still strip `?tag=`/`?category=`/`?q=`; `isArticleDetailPage("/sub/projects/")` still returns `false` while `isArticleDetailPage("/sub/projects/demo/")` returns `true`; external `http(s)://` URLs pass through `url()` untouched; `sanitize-html` in `feed-utils.ts` remains intact (`SD-02`).
- **CI Checks**: `pnpm astro check`, `pnpm type-check`, `pnpm exec biome ci ./src ./scripts`, `node --import tsx --test scripts/base-path.test.mjs`, `pnpm build`, `BASE_URL=/blog/ pnpm build`.
- **Independent QA Criteria**: Reviewer inspects generated `dist/robots.txt`, `dist/rss.xml`, `dist/atom.xml`, and `dist/index.html` from `BASE_URL=/blog/ pnpm build` confirming zero `/_astro/` disallow and 100% `/blog/`-prefixed feed & discovery URLs.
- **Expected PR Deliverable**: Single PR `fix(seo): parameterize Astro base, subpath feeds/discovery links, and remove /_astro/ robots block` + paired `#9` Firefly-Docs note (`DOCS-04`).

---

## `L5-WP-05` — `#6` Unresolved Asset Replacement & Candidate-Tree Provenance Audit (`CONFIRMED_GATE`)

- **Stable ID**: `L5-WP-05` (`#6`, `P2-NEW-OD-03`)
- **Exact `dev` Source Paths**:
  - `src/assets/images/DesktopWallpaper/d1.avif`..`d6.avif`
  - `src/assets/images/MobileWallpaper/m1.avif`..`m6.avif`
  - `src/assets/images/avatar.avif`
  - `docs/asset-provenance.md`
  - `src/constants/lqips.json` *(updated via `pnpm lqips`)*
  - *(new)* `scripts/check-asset-provenance.mjs`
  - *(new)* `.github/workflows/asset-provenance.yml` *(wires `node scripts/check-asset-provenance.mjs` into CI on PRs/pushes without touching `.github/workflows/build.yml` owned by `L5-WP-06`)*
- **Single-Writer Scope**: Exclusive writer in Wave 1A on retained visual default assets, `docs/asset-provenance.md` (wallpaper/avatar entries), `src/constants/lqips.json`, and the candidate-tree provenance audit script. Gallery (`F-50`) and sakura (`F-60`) provenance updates are serialized downstream in `L5-WP-07` and `L5-WP-09` (both depend on `WP-05` via DAG).
- **Dependencies**: None (`origin/dev`) in the code DAG; **gated on Owner `#6` asset selection** (CC0/MIT/self-authored neutral assets).
- **Interface Boundaries**: Preserves filenames/paths referenced by `src/config/backgroundWallpaper.ts`, `src/config/profileConfig.ts`, and `src/pages/og/[...slug].ts` (updating hashes/LQIPs atomically in `src/constants/lqips.json` via `pnpm lqips`). `scripts/check-asset-provenance.mjs` exposes a zero-dependency Node CLI (`node scripts/check-asset-provenance.mjs`) suitable for CI gating.
- **Exclusions**: Do NOT touch `sakura.png` (`F-60`, owned by `WP-09`) or `public/gallery/**` (`F-50`, owned by `WP-07`); do NOT rewrite git history.
- **TDD RED → GREEN Test Cases**:
  1. **RED→GREEN (Checked-out candidate-tree provenance audit)**: `node scripts/check-asset-provenance.mjs` enumerates all files in the **checked-out candidate tree** (`public/` and `src/assets/`, via filesystem walk / `git ls-files` + untracked detection — NEVER `git ls-tree origin/HEAD`) and validates every file against `docs/asset-provenance.md`; **RED** fails while `DesktopWallpaper/d1..d6.avif`, `MobileWallpaper/m1..m6.avif`, or `avatar.avif` remain under `保留但许可未核实` or when a synthetic untracked/PR-added binary asset is dropped into `public/` without a provenance entry; **GREEN** passes once every retained asset in the checked-out candidate tree maps to a verified MIT/OFL-1.1/BSD-3/CC0/self-authored entry (noting `gallery/` and `sakura.png` are marked pending removal in `WP-07`/`WP-09`, and strict zero-unverified mode locks after `WP-09`).
- **Negative Controls**: Adding a synthetic unrecorded `.png` in `public/` or `src/assets/` fails `node scripts/check-asset-provenance.mjs` non-zero; zero 404/broken `ImageMetadata` imports at build time; `src/assets/images/logo/*` and `public/favicon/*` remain valid.
- **CI Checks**: `pnpm lqips`, `node scripts/check-asset-provenance.mjs` *(mandatory required check)*, `pnpm astro check`, `pnpm check:links`, `pnpm build`.
- **Independent QA Criteria**: Reviewer runs `node scripts/check-asset-provenance.mjs` on the checked-out PR tree, verifies SHA-256 and license evidence in `docs/asset-provenance.md` for every non-code binary file in `public/` and `src/assets/`, and confirms adding a dummy binary fails the check.
- **Expected PR Deliverable**: Single PR `chore(assets): replace unverified demo wallpapers/avatar and add candidate-tree provenance CI audit` + paired `#9` Docs screenshot check (`DOCS-02`).

---

## `L5-WP-06` — `#53` Core Product E2E, A11y & Baseline Disabled-Burden Harness (`CONFIRMED`)

- **Stable ID**: `L5-WP-06` (`#53`, `F-76`)
- **Exact `dev` Source Paths**:
  - `playwright.config.ts`
  - `src/components/features/CodeGroupManager.spec.ts`
  - `.github/workflows/build.yml`
  - *(new)* `src/components/features/CoreJourneys.spec.ts`
  - *(new)* `src/components/features/Accessibility.spec.ts`
  - *(new)* `src/components/features/DisabledBurden.spec.ts`
- **Single-Writer Scope**: Exclusive writer in Wave 1A on Playwright config, `.github/workflows/build.yml`, `CodeGroupManager.spec.ts`, and new E2E specs. **Explicitly leaves `EncryptedSurfaces.spec.ts` untouched** until `L5-WP-10` migrates it to `PublicationSurfaces.spec.ts`.
- **Dependencies**: None (`origin/dev`). Wave 1A assertions are strictly scoped to **behaviors already supported on `origin/dev`** so `L5-WP-06` passes 100% green in CI before `WP-02/03/07/08/09` merge; full post-trim & default-OFF zero-burden assertions are activated in `L5-WP-09` (which explicitly depends on `WP-02`, `WP-03`, `WP-06`, `WP-08`), and hard L5 `RH-28` `skip-to-main` / `<nav aria-label>` landmark assertions in `Accessibility.spec.ts` activate in `L5-WP-11B` when those DOM landmarks land.
- **Interface Boundaries**: Preserves single `pnpm build` -> `pnpm preview` reuse in CI; extracts small `navigateInApp(page, href)` helper so Stage-2 cutover (`L5-WP-11B`) to `ICR-OD-10 = D` Hybrid MPA + CSS `@view-transition` swaps cleanly without rewriting every journey spec; `DisabledBurden.spec.ts` exports reusable network/storage assertion helpers consumed by `L5-WP-09`, and `Accessibility.spec.ts` exports baseline a11y helpers extended by `L5-WP-11B`.
- **Exclusions**: Do NOT modify `src/components/features/EncryptedSurfaces.spec.ts`, `.github/workflows/deploy.yml`, or product `src/` components; do NOT assert removal of Sakura/Live2D/Spine/Music or `WP-02/03/09` default-OFF switches in Wave 1A (deferred to `L5-WP-09`) or `skip-to-main` / `<nav aria-label>` landmarks not yet present on `origin/dev` (deferred to `L5-WP-11B`).
- **TDD RED → GREEN Test Cases**:
  1. **RED→GREEN (CI test execution gap)**: Check `.github/workflows/build.yml` & `package.json` `test:code-groups`; **RED** baseline lacks core journey, baseline disabled-burden harness, and accessibility suites; **GREEN** passes all 7 `CodeGroupManager.spec.ts` assertions + `CoreJourneys.spec.ts` (home -> pagination -> post -> archive -> categories -> tags -> about -> 404 + Pagefind search) + `Accessibility.spec.ts` (light/dark, `390x844` mobile & desktop baseline-supported keyboard focus, contrast, `prefers-reduced-motion`, and existing `<footer>` landmark, awaiting `--hue`/`--primary` theme initialization & `onload-animation` stability).
  2. **RED→GREEN (`DisabledBurden` baseline harness & negative detector)**: On `origin/dev`, assert baseline-disabled surfaces (`F-44` comment `type: "none"` and `F-71` empty analytics IDs) produce **0 third-party comment/analytics HTTP requests**; temporarily intercept/inject a mock external analytics request during test dry-run -> **RED** fails with request count > 0; clean baseline build -> **GREEN** passes with count == 0.
- **Negative Controls**: Existing all-8 `CodeGroupManager.spec.ts` checks stay green with zero relaxed timeouts or weaker assertions; `pnpm exec biome ci ./src ./scripts` stays 0 warnings.
- **CI Checks**: `pnpm exec biome ci ./src ./scripts`, `pnpm astro check`, `pnpm build`, `pnpm exec playwright test`.
- **Independent QA Criteria**: Non-author reviewer inspects CI run logs proving a single production build on `origin/dev` ran all Wave 1A E2E specs cleanly without skips, plus zero mocked Pagefind hits.
- **Expected PR Deliverable**: Single PR `test(ci): expand #53 Playwright E2E, a11y and baseline disabled-burden harness reusing single build`.

---

## `L5-WP-07` — Trim Batch 1: Gallery Removal, Fail-Closed Consumer Guard & `sharp`/`Fancybox` Protection (`CONFIRMED`)

- **Stable ID**: `L5-WP-07` (`F-50`, `SD-03`, `SD-05`, `F-65`, `SEC-R11-13/15`, `P2-NEW-OD-02`)
- **Exact `dev` Source Paths**:
  - **Delete**: `src/pages/gallery/index.astro`, `src/pages/gallery/[album].astro`, `src/components/pages/gallery/AlbumCard.astro`, `src/components/pages/gallery/PhotoCard.astro`, `src/config/galleryConfig.ts`, `src/types/galleryConfig.ts`, `src/utils/gallery-utils.ts`, `src/styles/pages/gallery-album.css`, `public/gallery/**` (`firefly-2026/*`, `encrypted-test/*`)
  - **Create**: `scripts/lib/legacy-gallery-guard.ts` *(fail-closed Astro `astro:build:start` / `astro:config:setup` guard detecting any consumer `public/gallery/**` files before Astro copies `public/` into `dist/`)*, `scripts/legacy-gallery-guard.test.mjs`
  - **Edit**: `astro.config.mjs` (drop `galleryConfig` import/album filter + `/gallery/` sitemap rule; wire `legacyGalleryGuard()` integration), `src/config/index.ts`, `src/types/config.ts`, `src/types/siteConfig.ts`, `src/config/siteConfig.ts` (`pages.gallery` removal), `src/config/navBarConfig.ts`, `src/pages/llms.txt.ts`, `src/utils/navbar-i18n.ts`, `src/i18n/i18nKey.ts`, `src/i18n/languages/{en,es,ja,ko,ru,zh_CN,zh_TW}.ts`, `src/components/features/EncryptedSurfaces.spec.ts` (remove `/gallery/${PROTECTED_ALBUM}/` and `/gallery/firefly-2026/` expectations and instead assert `GET /gallery/` and `/gallery/encrypted-test/` return `404`), `src/constants/lqips.json` (via `pnpm lqips`), `docs/asset-provenance.md` (move `public/gallery/firefly-2026/*` to Removed section)
- **Single-Writer Scope**: Exclusive writer on Wave 1B Step 1 (`astro.config.mjs`, `siteConfig.ts`, `navBarConfig.ts`, `llms.txt.ts`, `lqips.json`, `docs/asset-provenance.md`, `i18n/*`).
- **Dependencies**: `L5-WP-04` (`astro.config.mjs` `base` parametrization) and `L5-WP-05` (`src/constants/lqips.json` & `docs/asset-provenance.md` provenance audit).
- **Interface Boundaries**: Retains `FancyboxManager.astro` + `@fancyapps/ui` (`F-65 KEEP`) and `sharp`/`astro:assets` (`SD-03`); keeps `EncryptedSurfaces.spec.ts` post-encryption tests green until `WP-10`.
- **Exclusions**: Do NOT remove `FancyboxManager.astro`, `src/styles/fancybox-custom.css`, `sharp`, `EncryptedPost.astro`, or `dynamic/*`.
- **TDD RED → GREEN Test Cases**:
  1. **RED→GREEN (`F-50` route & asset elimination)**: Assert `GET /gallery/`, `GET /gallery/firefly-2026/`, `GET /gallery/encrypted-test/`, `GET /gallery/encrypted-test/urls.txt` return `404` and zero files exist under `dist/gallery/` or `dist/**/urls.txt`; **RED** fails on `origin/dev` (returns 200 & publishes `urls.txt`); **GREEN** passes cleanly.
  2. **RED→GREEN (Fail-closed consumer `public/gallery/**` build guard)**: Place a synthetic consumer file at `public/gallery/legacy-upgrade/urls.txt` (and an album image) and run `legacy-gallery-guard.test.mjs` / `astro build`; **RED** without the guard, Astro copies consumer `public/gallery/**` into `dist/gallery/legacy-upgrade/urls.txt` leaving legacy albums publicly downloadable; **GREEN** `legacyGalleryGuard()` detects `public/gallery/**` before Astro copies `public/`, fails closed with an explicit path diagnostic (or quarantines outside `public/` per `P2-NEW-OD-02`), and verifies `dist/gallery/` does NOT exist (0 bytes copied).
  3. **RED→GREEN (`SD-05` `F-65` Article Lightbox Preservation)**: Navigate to `/posts/markdown-tutorial/` or project detail image and click `[data-fancybox]` image; verify Fancybox modal opens cleanly after Gallery removal.
- **Negative Controls**: Symlinked `public/gallery` pointing outside workspace also fails closed without following/leaking external files; `sharp` image optimization still emits `.webp` derivatives for post images.
- **CI Checks**: `pnpm lqips`, `node scripts/check-asset-provenance.mjs`, `node --import tsx --test scripts/legacy-gallery-guard.test.mjs`, `pnpm astro check`, `pnpm type-check`, `pnpm exec biome ci ./src ./scripts`, `pnpm build`, `pnpm exec playwright test`.
- **Independent QA Criteria**: Verify `dist/` tree contains zero `gallery/` or `urls.txt`, synthetic consumer `public/gallery/**` is blocked before entering `dist/`, `FancyboxManager.astro` still binds article images, and `EncryptedSurfaces.spec.ts` passes post checks + gallery 404 checks.
- **Expected PR Deliverable**: Single PR `refactor(trim): remove F-50 gallery with fail-closed consumer public/gallery guard preserving Fancybox` + paired `#9` Firefly-Docs PR (`DOCS-01`, `DOCS-02`).

---

## `L5-WP-08` — Trim Batch 2: Dynamic/Memos & `/api/dynamic.json` Removal (`CONFIRMED`)

- **Stable ID**: `L5-WP-08` (`F-48`, `F-70`, `SD-01`, `SD-02`, `SEC-R11-06`)
- **Exact `dev` Source Paths**:
  - **Delete**: `src/pages/dynamic/index.astro`, `src/pages/dynamic/comments.astro`, `src/pages/api/dynamic.json.ts`, `src/components/pages/dynamic/**` (all 7 files), `src/components/widget/Dynamic.astro`, `src/components/widget/DynamicSidebar.svelte`, `src/config/dynamicConfig.ts`, `src/types/dynamicConfig.ts`, `src/utils/dynamic-utils.ts`, `src/utils/memos-adapter.ts`, `src/content/dynamic/**`, `src/styles/pages/dynamic.css`, `src/styles/pages/dynamic-comments.css`, `scripts/new-dynamic.js`
  - **Edit**: `package.json` (remove `"marked": "^18.4.0"`, `"new-dynamic"`, `"new-d"`), `pnpm-lock.yaml`, `src/content.config.ts` (remove `dynamicCollection`), `src/components/layout/SideBar.astro`, `astro.config.mjs` (`dynamicConfig` & `/dynamic/` filters), `src/config/{index.ts,siteConfig.ts,sidebarConfig.ts,navBarConfig.ts}`, `src/types/{config.ts,siteConfig.ts,sidebarConfig.ts}`, `src/pages/llms.txt.ts`, `src/utils/{navbar-i18n.ts,swup-transitions.ts,scroll-utils.ts,date-utils.ts}`, `src/i18n/{i18nKey.ts,languages/*.ts}`
- **Single-Writer Scope**: Exclusive writer during Wave 1B Step 2. Notice `marked` (`origin/dev:package.json:75`) is ONLY imported by `src/utils/memos-adapter.ts:6`.
- **Dependencies**: `L5-WP-07` (`astro.config.mjs`, `siteConfig.ts`, `navBarConfig.ts`, `llms.txt.ts`, `i18n/`).
- **Interface Boundaries**: Strictly preserves `sanitize-html` (`SD-02`, `src/utils/feed-utils.ts:10`) and `/api/allPostMeta.json` (`F-82`, `src/pages/api/allPostMeta.json.ts`) and `src/components/features/FancyboxManager.astro`.
- **Exclusions**: Do NOT remove `sanitize-html`, `allPostMeta.json.ts`, `formatDateI18n`/`formatDateToYYYYMMDD` in `date-utils.ts`, or `Twikoo.astro` local `dynamicConfig` variable (`createTwikooConfig`).
- **TDD RED → GREEN Test Cases**:
  1. **RED→GREEN (`F-48`/`F-70`/`SEC-R11-06` route & Memos removal)**: Request `/dynamic/`, `/dynamic/comments/`, `/api/dynamic.json` against built `pnpm preview` and grep `dist/` for `memos-adapter` / `fetchMemos`; **RED** baseline serves `/dynamic/` & `/api/dynamic.json` 200; **GREEN** returns 404 with zero dynamic routes or Memos client JS in `dist/`.
  2. **RED→GREEN (`SD-01` & `SD-02`)**: Verify `package.json` removes `marked` with zero broken imports AND `rss.xml`/`atom.xml` still sanitize `<script>` via `sanitize-html`.
- **Negative Controls**: `/api/allPostMeta.json` continues returning HTTP 200 valid JSON (`F-82`); RSS/Atom generation passes (`SD-02`); `pnpm exec biome ci ./src ./scripts` clean.
- **CI Checks**: `pnpm install` (lockfile parity check), `pnpm astro check`, `pnpm type-check`, `pnpm exec biome ci ./src ./scripts`, `pnpm test:security`, `pnpm build`, `pnpm exec playwright test`.
- **Independent QA Criteria**: Reviewer checks clean lockfile diff (`marked` only), verifies `rss.xml` sanitization intact, and verifies 404 on `/dynamic/` and `/api/dynamic.json`.
- **Expected PR Deliverable**: Single PR `refactor(trim): remove F-48 dynamic/memos and F-70 /api/dynamic.json preserving sanitize-html and allPostMeta` + paired `#9` Firefly-Docs PR (`DOCS-01`).

---

## `L5-WP-09` — Trim Batch 3: Decorative Removal, Disabled Route 404s, Optional Defaults & Full `DisabledBurden` E2E (`CONFIRMED`)

- **Stable ID**: `L5-WP-09` (`F-60..63`, `SD-04`, `F-17/19/20/26/37/52/55/59/66`, `SEC-R11-08d`, `SEC-R11-05a`)
- **Exact `dev` Source Paths**:
  - **Delete**: `src/components/features/{SakuraEffect.astro,Live2DWidget.astro,SpineModel.astro,MusicManager.astro,MusicPlayer.astro,MusicPlayerView.astro,FloatingLyrics.astro}`, `src/components/widget/{SpineModel.astro,Music.astro}`, `src/components/common/PioMessageBox.astro`, `src/workers/sakura.worker.ts`, `src/config/{effectsConfig.ts,pioConfig.ts,musicConfig.ts}`, `src/types/{effectsConfig.ts,sakura-worker.ts,pioConfig.ts,musicConfig.ts}`, `scripts/prune-pio-assets.ts`, `public/assets/images/effects/sakura.png`
  - **Edit**: `package.json` (remove `"l2d-widget": "^0.1.1"` & `prune-pio-assets.ts` build step), `pnpm-lock.yaml`, `src/layouts/Layout.astro` (remove Sakura/Music mounts + wire `serializeJsonLd` from `L5-WP-01`), `src/layouts/MainGridLayout.astro` (remove `Live2DWidget` & `SpineModel`), `src/components/layout/{Navbar.astro,SideBar.astro}`, `src/config/{index.ts,displaySettingsConfig.ts,sidebarConfig.ts,siteConfig.ts}`, `src/types/{config.ts,displaySettingsConfig.ts,sidebarConfig.ts,siteConfig.ts}`, `src/pages/booknav.astro`, `src/pages/sponsor.astro`, `src/pages/vndb.astro` *(replace `Astro.redirect("/404/")` with true disabled-route 404 — zero emitted HTML when `siteConfig.pages.<k>` is `false`)*, `src/components/controls/DisplaySettingsIntegrated.svelte`, `src/utils/{display-settings-utils.ts,setting-utils.ts}`, `src/styles/immersive-reading.css`, `src/styles/navbar.css` (remove `#music-nav-panel` styles), `src/global.d.ts`, `src/i18n/{i18nKey.ts,languages/*.ts}`, `docs/asset-provenance.md` (mark `sakura.png` moved to Removed section), `src/components/features/DisabledBurden.spec.ts` *(activate full default-build zero-burden & post-trim assertions)*
- **Single-Writer Scope**: Exclusive writer on Wave 1B Step 3 decorative/media trims, disabled optional route 404 gating (`booknav.astro`, `sponsor.astro`, `vndb.astro`), remaining `siteConfig.ts` & `sidebarConfig.ts` optional defaults (`pages.booknav: false`, `pages.sponsor: false`, `pages.vndb: false`, `post.immersiveReading.enable: false`, `sidebarLayoutConfig` `announcement`/`stats`/`calendar` `enable: false`, and scrubbing `bilibili.uid`, `bangumi.userId`, `vndb.userId`, `mal.username`, `mal.clientId` `SEC-R11-08d`), and full `DisabledBurden.spec.ts` activation.
- **Dependencies**: `L5-WP-01` (`serializeJsonLd()`), `L5-WP-02` (PlantUML default-OFF), `L5-WP-03` (standalone optional defaults OFF), `L5-WP-06` (`DisabledBurden.spec.ts` harness), and `L5-WP-08` (hub order, transitively including `WP-04`, `WP-05`, `WP-07`).
- **Interface Boundaries**: Preserves `F-25` (`backgroundWallpaper`), `F-66` (`transition.css`, gated cleanly behind `siteConfig` toggle defaulting `false`), global `prefers-reduced-motion`, `Layout.astro` pre-paint hue/theme init & subpath RSS/Atom discovery links (`WP-04`), and `F-71` SRI/pin obligations (`SEC-R11-07`).
- **Exclusions**: Do NOT remove `FancyboxManager.astro`, `WavesEffect.astro` (optional gated), `transition.css`, or `Encrypted*` files (`WP-10`).
- **TDD RED → GREEN Test Cases**:
  1. **RED→GREEN (`F-60..63` zero asset/JS/request & full `DisabledBurden.spec.ts`)**: Build `pnpm build`, serve via `pnpm preview`, run full `DisabledBurden.spec.ts`: **RED** baseline includes `sakuraConfig`/`musicPlayerConfig` mounts, navbar `#music-player-switch`, `sakura.png`, `l2d-widget`, and enabled optional widgets; **GREEN** asserts **0 external HTTP requests**, **0 `localStorage` panel writes on load**, **0 `<canvas#canvas_sakura>`, `#l2d-widget-container`, `#spine-model-container`, `#music-player-switch`/music audio**, **0 `announcement`/`stats`/`calendar`/`immersive-reading` widgets**, and **0 matches** for `mal.clientId` literal `0ef34371450f9c6c809deaadec6aa8f3`.
  2. **RED→GREEN (Disabled optional routes return true HTTP 404)**: Request `/booknav/`, `/sponsor/`, and `/vndb/` against built `pnpm preview` and inspect `dist/`; **RED** baseline emits HTML `<meta refresh>` redirects (HTTP 200) via `Astro.redirect("/404/")`; **GREEN** emits 0 static files under `dist/{booknav,sponsor,vndb}/` and returns HTTP `404`.
- **Negative Controls**: Enabling `F-23` static wallpaper works without Sakura/Music; `prefers-reduced-motion` suppresses animations; `node scripts/check-asset-provenance.mjs` passes with 0 unverified assets remaining; `pnpm exec biome ci` + `check:links` clean.
- **CI Checks**: `pnpm install`, `node scripts/check-asset-provenance.mjs`, `pnpm astro check`, `pnpm type-check`, `pnpm exec biome ci ./src ./scripts`, `pnpm test:security`, `pnpm build`, `pnpm exec playwright test`.
- **Independent QA Criteria**: Verify zero remaining `sakura`/`live2d`/`spine`/`music` imports, clean lockfile (`l2d-widget` removed), true 404 on `/booknav/`, `/sponsor/`, `/vndb/`, and 100% green `DisabledBurden.spec.ts`.
- **Expected PR Deliverable**: Single PR `refactor(trim): remove sakura/mascots/music, return 404 for disabled routes, and activate full DisabledBurden E2E` + paired `#9` Firefly-Docs PR (`DOCS-01`, `B3`).

---

## `L5-WP-10` — Trim Batch 4: Article Encryption Removal, Symlink-Safe Quarantine & Canonical Visibility (`CONFIRMED`)

- **Stable ID**: `L5-WP-10` (`F-34`, `SEC-R11-01/03/14b/14c`, `P2-NEW-OD-01`, `OD-03`, `ICR-OD-16`, `F-68`, `F-82`)
- **Exact `dev` Source Paths**:
  - **Delete**: `src/utils/crypto-utils.ts`, `src/components/features/EncryptedContent.astro`, `src/components/features/EncryptedPost.astro`, `src/content/posts/encrypted-demo.md`, `src/components/features/EncryptedSurfaces.spec.ts`
  - **Create**: `src/components/features/PublicationSurfaces.spec.ts`, `scripts/quarantine-safety.test.mjs`
  - **Edit**: `src/content.config.ts` (remove `password`/`passwordHint` output fields, support `private`/`noindex`/`unlisted` publication flags, add fail-closed Zod `.superRefine` rejection of legacy `password` / `encrypted` keys), `scripts/quarantine-bad-posts.mjs` (**reject symlinked directories and files via `lstatSync` + enforce `realpath` containment via `scripts/lib/safe-path.ts` before inspecting or moving any file**; detect/quarantine legacy `password:` posts cleanly), `astro.config.mjs` (replace regex `hideEncryptedFromSitemap` integration with single canonical visibility predicate sitemap filter excluding `draft`/`private`/`noindex`/`unlisted`), `src/pages/posts/[...slug].astro` (remove `EncryptedPost`, wire `serializeJsonLd()` from `WP-01`, mark `noindex`/`unlisted` with `data-pagefind-ignore`), `src/pages/api/allPostMeta.json.ts` (remove `password` field, exclude `draft`/`private`/`noindex`/`unlisted` via canonical public discovery predicate), `src/pages/llms.txt.ts` (use canonical public discovery predicate excluding `draft`/`private`/`noindex`/`unlisted`), `src/pages/og/[...slug].ts` (remove `post.data.password` check, block `draft`/`private`), `src/utils/{content-utils.ts,feed-utils.ts,content-overflow-utils.ts,immersive-reading-utils.ts}` (apply canonical visibility predicate consistently so `unlisted` is excluded from listings, feeds, taxonomies, and `allPostMeta`), `src/components/layout/{PostCard.astro,PostMeta.astro,PostPage.astro}`, `src/components/misc/RecommendedPost.astro`, `src/components/controls/{FloatingControls.astro,FloatingTOC.astro,ImmersiveTOC.astro}`, `src/components/widget/SidebarTOC.astro`, `src/plugins/{remark-wiki-link.js,diagram-panzoom-script.js}`, `src/components/features/GithubCardManager.astro`, `src/styles/markdown-extend.styl`, `src/layouts/MainGridLayout.astro`, `src/i18n/{i18nKey.ts,languages/*.ts}`, `playwright.config.ts` (swap `EncryptedSurfaces.spec.ts` -> `PublicationSurfaces.spec.ts`)
- **Single-Writer Scope**: Exclusive writer on encryption removal, symlink-safe quarantine, and canonical `draft`/`private`/`noindex`/`unlisted` surface predicate in Wave 1B Step 4.
- **Dependencies**: `L5-WP-09` (hub order; transitively includes `WP-01`, `WP-04`, `WP-06`, `WP-07`, `WP-08`).
- **Interface Boundaries**: Preserves `allPostMeta.json` (`F-82 KEEP`), `sanitize-html` in `feed-utils.ts` (`SD-02`), OG generation (`F-36`), TOC (`F-21`), and `CodeGroupManager.spec.ts` (`F-76`).
- **Exclusions**: Do NOT auto-decrypt, auto-public, or silently strip legacy `password:` frontmatter keys (`P2-NEW-OD-01`). Do NOT implement full `AUTH-07` migration CLI.
- **TDD RED → GREEN Test Cases**:
  1. **RED→GREEN (Fail-closed legacy `password:` rejection)**: Feed synthetic fixture post `{ title: "legacy", published: 2026-01-01, password: "secret" }` into content schema validator / build; **RED** `origin/dev` builds and encrypts it via `crypto-utils.ts`; **GREEN** fails build / quarantines fail-closed with explicit file diagnostic, emitting **0 HTML/JSON/XML/OG/Pagefind output**.
  2. **RED→GREEN (Symlink-safe `realpath` quarantine containment)**: In `scripts/quarantine-safety.test.mjs`, create a temp directory outside the configured posts root containing a legacy `password:` markdown file, and place a directory symlink inside `src/content/posts/` pointing to that external directory; **RED** baseline `walk()` follows symlinks and moves external user data; **GREEN** rejects symlinked directories/files and enforces `realpath` containment before inspecting or moving any file, leaving the external file untouched and failing closed with a diagnostic.
  3. **RED→GREEN (No crypto/decrypt artifacts in `dist/`)**: Inspect built HTML & `_astro/*.js`; zero `data-encrypted`, zero `#encrypted-container`, zero `crypto-utils` PBKDF2/GCM chunks.
  4. **RED→GREEN (`PublicationSurfaces.spec.ts` including `unlisted: true`)**: Synthetic `draft: true`, `private: true`, `noindex: true`, and **`unlisted: true`** fixtures verify:
     - `draft`/`private`: 0 built routes, 0 feeds, 0 `llms.txt`, 0 `allPostMeta.json`, 0 sitemap, 0 OG, 0 Pagefind;
     - `noindex`: emits `<meta name="robots" content="noindex, noarchive">`, absent from sitemap, RSS, Atom, `llms.txt`, `allPostMeta.json`, and Pagefind;
     - **`unlisted`**: direct URL `/posts/<slug>/` renders HTTP 200, while having **0 entries** in post listings, `/archive/`, `/categories/`, `/tags/`, `/series/`, `/api/allPostMeta.json`, RSS/Atom feeds, sitemap, `llms.txt`, and Pagefind (`OD-03`, `ICR-OD-16`).
- **Negative Controls**: Public posts keep full title/description/OG/feed entries; `/gallery/`, `/dynamic/`, `/booknav/`, `/sponsor/`, `/vndb/` remain 404; legacy `encrypted-demo` returns 404.
- **CI Checks**: `pnpm astro check`, `pnpm type-check`, `pnpm exec biome ci ./src ./scripts`, `node --import tsx --test scripts/quarantine-safety.test.mjs`, `pnpm test:security`, `pnpm build`, `pnpm exec playwright test` (`CodeGroupManager.spec.ts` + `PublicationSurfaces.spec.ts` + `WP-06`/`WP-09` specs).
- **Independent QA Criteria**: Reviewer verifies synthetic legacy `password:` fixture triggers fail-closed rejection, outside-tree symlink fixture leaves external data untouched, zero crypto chunks exist in `dist/`, and 100% `PublicationSurfaces.spec.ts` (including `unlisted`) passes.
- **Expected PR Deliverable**: Single PR `refactor(trim)!: remove F-34 article encryption with symlink-safe quarantine and canonical visibility predicates` + paired `#9` Firefly-Docs PR (`DOCS-01`, `DOCS-06`).

---

## `L5-WP-11A` — Content/Feed Identity (`E-R2-002 v1.1`), Leaf Bundle Attachments (`ICR-OD-05=A`) & Publication/Feed/Index Alignment `[PROVISIONAL_L5_GATE]`

> **EXPLICITLY `PROVISIONAL_L5_GATE`**: Cleanly ports the qualified `683cbbcf3e72bf9db7cbfbae3e6c0006c1219c0e` / `poc.10.tgz` (`ae88f8e8...`) identity & attachment contracts (`BLK-01=A`, zero commit graft). **100% write-scope disjoint from concurrent `L5-WP-11B`**. Blocked until `L5-WP-10`, Track A `PR #96` closure, and Owner Overall Shared PoC Acceptance + `GATE-AUTH-L5`.

- **Stable ID**: `L5-WP-11A` **`[PROVISIONAL_L5_GATE]`** (`E-R2-002 v1.1`, `BLK-02=A`, `ICR-OD-05=A`, `ICR-OD-06`, `ICR-OD-09`, `F-46`, `F-47`, `F-67`, `F-69`, `F-82`, `R7`, `R8`)
- **Exact `dev` Source Paths**:
  - **Edit (Existing on `origin/dev`)**: `src/content.config.ts`, `src/utils/content-utils.ts`, `src/utils/feed-utils.ts`, `src/pages/rss.xml.ts`, `src/pages/atom.xml.ts`, `src/pages/llms.txt.ts`, `src/pages/api/allPostMeta.json.ts`, `src/pages/archive.astro`, `src/pages/categories/index.astro`, `src/pages/tags/index.astro`, `src/pages/posts/[...slug].astro`
  - **Create**: `scripts/lib/content-identity.ts`, `scripts/lib/attachment-containment.ts`, `scripts/content-identity.test.mjs`, `scripts/attachment-containment.test.mjs`, `src/pages/llms-full.txt.ts`, `src/pages/posts/[...slug].md.ts` *(R7 per-page `.md` mirrors)*, `src/integration/index.ts`, `src/integration/config-schema.ts`, `src/integration/public-projection.ts` *(suntory-theme integration entry, YAML 1.2 schema & public projection; final `package.json` `exports` wiring lands in downstream `L5-WP-11C` to keep `11A || 11B` write-scope disjoint)*
- **Single-Writer Scope**: Exclusive writer on content schema identity validation, Leaf Page Bundle attachment containment, feeds (`rss.xml.ts`/`atom.xml.ts`/`feed-utils.ts`), LLM exports (`llms.txt.ts`/`llms-full.txt.ts`), R7 per-page `/posts/...md` mirrors (`src/pages/posts/[...slug].md.ts`), `suntory-theme` integration modules (`src/integration/*`), `allPostMeta.json.ts`, static taxonomy/archive routes, and post detail route in Wave 2A. **Zero overlap with concurrent `L5-WP-11B` or downstream `L5-WP-11C`.**
- **Dependencies**: `L5-WP-10` (transitively `L5-WP-01..L5-WP-10`) + Track A `PR #96` closure + `GATE-OWNER-OVERALL-POC-ACCEPTANCE` + `GATE-AUTH-L5`.
- **Interface Boundaries**: Preserves `sanitize-html` (`SD-02`) in `feed-utils.ts`, subpath `BASE_URL` URL joining (`L5-WP-04`), canonical `draft`/`private`/`noindex`/`unlisted` visibility predicates (`L5-WP-10`), and `serializeJsonLd()` (`L5-WP-01`).
- **Exclusions**: Do NOT modify `package.json`, `pnpm-lock.yaml`, `astro.config.mjs`, `Layout.astro`, `Navbar.astro`, `Footer.astro`, `transition.css`, `swup-transitions.ts`, `.github/workflows/build.yml`, or Playwright specs (`CodeGroupManager`/`Accessibility`/`CoreJourneys`). Do NOT graft `poc/*` commits.
- **TDD RED → GREEN Test Cases**:
  1. **RED→GREEN (`E-R2-002 v1.1` Feed Identity & Per-Locale Decoded Uniqueness)**:
     - Missing explicit frontmatter `id` (`declaredId`) on a feed-eligible post fails closed (`OUT-0342` family, exit 2) with actionable migration diagnostic (never falling back to `contentKey`, `slug`, URL, or path).
     - Two entries in the same canonical lowercase BCP-47 locale with colliding percent-decoded `(declaredId, locale)` (e.g., `a%3Ab` vs `a%3ab`, `hello` vs `%68ello`) fail closed (`OUT-0342`/`OUT-0414` family, exit 5, naming both source paths); sharing `declaredId` across *different* locales passes.
     - Feeds emit uniform locale-qualified URNs `urn:post:<declaredId>:<locale>` (`isPermaLink="false"`, BCP-47 lowercase, RFC 8141 canonical uppercase pct-encoding).
  2. **RED→GREEN (`ICR-OD-05=A` Locale-Qualified Leaf Page Bundle Attachments)**: Distinct localized Leaf Page Bundles sharing an `id` and attachment filename build cleanly to locale-qualified destinations without collision; same-locale collisions, traversal (`../`), absolute paths, percent-encoded escapes, and symlinks pointing outside content root fail closed; `draft`/`private`/legacy protected posts copy **0 bytes**.
  3. **RED→GREEN (Publication/Feed/Index-Export, R7 Per-Page `.md` Mirrors & Static Taxonomy Alignment)**: `llms.txt`, `llms-full.txt`, per-page `/posts/...md` mirrors (`src/pages/posts/[...slug].md.ts`), `rss.xml`, `atom.xml`, `allPostMeta.json`, `/archive/`, `/categories/`, `/tags/` share the single canonical visibility predicate (locale-scoped, 0 leakage of `draft`/`private`/`noindex`/`unlisted`); `/archive/` retires query-param taxonomy filtering (`ICR-OD-06`, `TRIM-TODO-07`); `src/integration/{index,config-schema,public-projection}.ts` implement the `suntory-theme` YAML 1.2 schema and server-only vs public projection boundary.
- **Negative Controls**: Symlink escape in bundle attachment fails closed; `draft`/`private`/`noindex`/`unlisted` entries emit 0 feed/llms/`allPostMeta` hits; `sanitize-html` continues stripping `<script>` in feed content.
- **CI Checks**: `pnpm astro check`, `pnpm type-check`, `pnpm exec biome ci ./src ./scripts`, `node --import tsx --test scripts/content-identity.test.mjs scripts/attachment-containment.test.mjs`, `pnpm test:security`, `pnpm build`, `pnpm exec playwright test`.
- **Independent QA Criteria**: Independent non-author reviewer verifies `E-R2-002 v1.1` exit-2/exit-5 negative fixtures, locale-qualified attachment isolation, and `urn:post:<declaredId>:<locale>` output in built `dist/rss.xml` and `dist/atom.xml`.
- **Expected PR Deliverable**: Single PR `feat(content): enforce E-R2-002 v1.1 feed identity, ICR-OD-05 locale-qualified attachments, and unified exports` + paired `#9` Firefly-Docs PR (`DOCS-03`, `DOCS-04`).

---

## `L5-WP-11B` — CSS `@view-transition` Router Cutover (`ICR-OD-10=D`), Swup Retirement & `RH-28` A11y Landmarks `[PROVISIONAL_L5_GATE]`

> **EXPLICITLY `PROVISIONAL_L5_GATE`**: Cleanly ports finalized `ICR-OD-10 = D` (`7468573713`, `0 B` router JS, `<= 1.0 KB` gz router CSS delta) and closes all 3 documented PoC `RH-28` a11y gaps (`skip-to-main`, `<nav aria-label>`, `<footer>`). **100% write-scope disjoint from concurrent `L5-WP-11A`**. Blocked until `L5-WP-10`, Track A `PR #96` closure, and Owner Overall Shared PoC Acceptance + `GATE-AUTH-L5`.

- **Stable ID**: `L5-WP-11B` **`[PROVISIONAL_L5_GATE]`** (`ICR-OD-10=D`, `F-29`, `RH-28`, `F-76`, `#18`)
- **Exact `dev` Source Paths**:
  - **Delete**: `src/utils/swup-transitions.ts` *(retire Swup-only runtime hooks)*
  - **Edit (Existing on `origin/dev`)**: `package.json` *(retire Swup deps; remove `only-allow pnpm` lock-in `#18`)*, `pnpm-lock.yaml`, `astro.config.mjs` *(retire `swup()` integration)*, `src/layouts/Layout.astro` *(add CSS cross-document `@view-transition`, `0 B` router JS, `prefers-reduced-motion` opt-out, `skip-to-main` link)*, `src/components/layout/Navbar.astro` *(add `<nav aria-label>` landmark)*, `src/components/layout/Footer.astro` *(enforce/verify `<footer>` landmark)*, `src/utils/layout-init.ts`, `src/styles/transition.css` *(CSS `@view-transition` rules, `<= 1.0 KB` gz router CSS delta)*, `src/components/features/CodeGroupManager.spec.ts` *(retire SPA-only `window.swup` assertion as `N/A_BY_DESIGN` with evidence)*
  - **Edit (Created in `L5-WP-06`)**: `src/components/features/Accessibility.spec.ts` *(activate hard L5 `RH-28` `skip-to-main`, `<nav aria-label>`, and `<footer>` landmark assertions)*, `src/components/features/CoreJourneys.spec.ts` *(update `navigateInApp` helper for Pure MPA + `@view-transition`)*
  - **Create**: `scripts/router-budget.test.mjs` *(enforces `0 B` router JS & `<= 1.0 KB` gz router CSS delta)*
- **Single-Writer Scope**: Exclusive writer on router cutover, Swup dependency/integration removal, shell landmarks (`Layout.astro`, `Navbar.astro`, `Footer.astro`), `transition.css`, and Playwright navigation/a11y specs in Wave 2A. **Zero overlap with concurrent `L5-WP-11A` or downstream `L5-WP-11C`.**
- **Dependencies**: `L5-WP-10` (transitively `L5-WP-01..L5-WP-10`) + Track A `PR #96` closure + `GATE-OWNER-OVERALL-POC-ACCEPTANCE` + `GATE-AUTH-L5`.
- **Interface Boundaries**: Preserves `astro.config.mjs` `base` parametrization (`L5-WP-04`), `legacyGalleryGuard()` (`L5-WP-07`), canonical sitemap visibility filter (`L5-WP-10`), `Layout.astro` pre-paint theme/hue init (`F-79`), `serializeJsonLd()` (`L5-WP-01`), and subpath RSS/Atom discovery `<link>` tags (`L5-WP-04`).
- **Exclusions**: Do NOT modify `src/content.config.ts`, `src/utils/content-utils.ts`, `src/utils/feed-utils.ts`, `src/pages/**`, or `.github/workflows/build.yml`. Do NOT add any client-side JS router (`0 B` router JS invariant). Do NOT graft `poc/*` commits.
- **TDD RED → GREEN Test Cases**:
  1. **RED→GREEN (`ICR-OD-10 = D` Zero Router JS & `<= 1.0 KB` gz Router CSS Delta)**: `scripts/router-budget.test.mjs` scans `package.json`, `astro.config.mjs`, and built `dist/_astro/*.js` / `dist/_astro/*.css`: **RED** baseline bundles `@swup/*` JS chunks; **GREEN** proves **0 B router JS**, **0 Swup dependencies/imports**, router CSS delta **`<= 1.0 KB` gzip**, Pure MPA fallback on unsupported browsers, and `prefers-reduced-motion` opt-out.
  2. **RED→GREEN (`RH-28` 3 Hard L5 A11y Landmarks in `Accessibility.spec.ts`)**: Activate assertions for `skip-to-main` link (keyboard-focusable, jumps to `<main>`), `<nav aria-label="...">`, and `<footer>` across desktop & `390x844` mobile in light & dark themes with **0 automated axe/a11y violations**.
  3. **RED→GREEN (Multi-Page Navigation & `CodeGroupManager.spec.ts`)**: 10-hop journey in `CoreJourneys.spec.ts` preserves history, scroll, focus, theme `--hue`/dark replay, TOC, Pagefind, and all retained `CodeGroupManager.spec.ts` assertions (retiring SPA-only `window.swup` check as `N/A_BY_DESIGN`).
- **Negative Controls**: Adding any client router JS import or exceeding `1.0 KB` gz router CSS delta fails `router-budget.test.mjs`; disabling JS leaves core reading, navigation, and code blocks usable.
- **CI Checks**: `pnpm install`, `pnpm astro check`, `pnpm type-check`, `pnpm exec biome ci ./src ./scripts`, `node --import tsx --test scripts/router-budget.test.mjs`, `pnpm test:security`, `pnpm build`, `pnpm exec playwright test`.
- **Independent QA Criteria**: Independent reviewer confirms `dist/` contains 0 Swup/router JS bytes, router CSS delta `<= 1.0 KB` gz, all 3 `RH-28` landmarks pass automated Playwright a11y checks, and `CodeGroupManager.spec.ts` passes with explicit `N/A_BY_DESIGN` note for `window.swup`.
- **Expected PR Deliverable**: Single PR `feat(router)!: cut over to CSS @view-transition (0 B router JS), retire Swup, and close RH-28 a11y landmarks` + paired `#9` Firefly-Docs PR (`DOCS-05`).

---

## `L5-WP-11C` — Product Performance Baseline (`Performance_Budget=B`) & `ICR-OD-08=C` Content-Hash Pre-Check + CI Cache `[PROVISIONAL_L5_GATE]`

> **EXPLICITLY `PROVISIONAL_L5_GATE`**: Establishes the L5 product performance baseline & methodology directly on `dev` (**no extra pre-dev PoC**) and wires `ICR-OD-08 = C` complete-input content-hash pre-check + dual Astro native caches (`node_modules/.astro/` and `.astro/`) in CI. **100% write-scope disjoint from `L5-WP-11A` and `L5-WP-11B`**, sequenced after both so all `Performance_Budget=B` (`0 B` router JS, `<= 1.0 KB` gz router CSS delta, `<= 30 s` scale-300, `<= 35 KB` gz critical CSS) and `RH-28` gates run 100% green on its PR head.

- **Stable ID**: `L5-WP-11C` **`[PROVISIONAL_L5_GATE]`** (`Performance_Budget=B`, `ICR-OD-08=C`, `F-74`, `F-75`, `SP-11`)
- **Exact `dev` Source Paths**:
  - **Edit (Existing on `origin/dev`)**: `.github/workflows/build.yml` *(wire dual Astro cache paths `node_modules/.astro/` & `.astro/`, content-hash pre-check step, and `Performance_Budget=B` gate)*, `package.json` *(wire `exports` map for `suntory-theme`, `suntory-theme/config`, and `suntory-theme/public` exposing `src/integration/*` from `L5-WP-11A`)*
  - **Create**: `scripts/lib/build-fingerprint.ts` *(complete-input content-hash pre-check covering content, assets, theme digest/source, templates/config, lockfiles/toolchain, build flags, relevant env, publish instant — zero secrets in evidence)*, `scripts/build-fingerprint.test.mjs`, `scripts/perf-budget-gate.mjs` *(L5 `<= 30 s` scale-300 build time, `<= 35 KB` gz critical CSS, `0 B` router JS, `<= 1.0 KB` gz router CSS delta, post HTML median `<= 50 KB` / max `<= 150 KB`, determinism & clock-leak telemetry)*, `scripts/perf-budget-gate.test.mjs`, `docs/performance-baseline.md` *(pinned runner class, fixture, toolchain, cold/warm methodology, contention reporting, manual WCAG AA pre-GA checklist)*
- **Single-Writer Scope**: Exclusive writer on `.github/workflows/build.yml`, `package.json` (`exports` map), build-fingerprint library/tests, performance budget telemetry/gate scripts/tests, and `docs/performance-baseline.md` in Wave 2B. **Zero overlap with `L5-WP-11A` or `L5-WP-11B` (serialized after both via DAG).**
- **Dependencies**: `L5-WP-11A` and `L5-WP-11B` (Stage-2 convergence gate) + Track A `PR #96` closure + `GATE-OWNER-OVERALL-POC-ACCEPTANCE` + `GATE-AUTH-L5`.
- **Interface Boundaries**: Consumes built `dist/`, `scripts/router-budget.test.mjs` (`L5-WP-11B`), and `E-R2-002 v1.1` / `ICR-OD-05=A` / `src/integration/*` modules (`L5-WP-11A`); wires `package.json` `exports` without modifying `src/` or `astro.config.mjs`. Final `suntory-theme` npm packaging & `#24` clean-consumer tarball acceptance (`L5-3`) follow immediately after `L5-WP-11C`.
- **Exclusions**: Do NOT build a custom selective-route incremental build graph (`ICR-OD-08 = C` rejects Option B); do NOT run an extra pre-development PoC; do NOT log environment secrets in fingerprint evidence; do NOT silently relax `Performance_Budget = B` ceilings.
- **TDD RED → GREEN Test Cases**:
  1. **RED→GREEN (`ICR-OD-08 = C` Complete-Input Content-Hash Pre-Check & Dual Astro Cache)**:
     - Identical complete input fingerprint + matching prior artifact/deployment manifest -> skips rebuild cleanly (`OUT-0425`).
     - Mutating ANY output-affecting input (content file, bundle asset, theme source/digest, template/config, lockfile/toolchain, build flag, relevant env var, or scheduled publish instant) -> invalidates fingerprint and triggers Option A native full static build (`OUT-0426`) using cached `node_modules/.astro/` & `.astro/`, producing byte-identical output with `0` stale residue (`SEC-R11-14d`) and `0` secrets in fingerprint evidence.
  2. **RED→GREEN (`Performance_Budget = B` Product Telemetry & Gate)**:
     - Synthetic regression fixture exceeding `35 KB` gz critical CSS or `> 0 B` router JS or `> 1.0 KB` gz router CSS delta -> **RED** fails `perf-budget-gate.mjs` non-zero.
     - Clean `dev` build -> **GREEN** passes with recorded runner class, fixture, toolchain, cold/warm timings (`<= 30 s` L5 scale-300 target), critical CSS (`<= 35 KB` gz), post HTML median/max, determinism diff count (`0`), and clock-leak count (`0`).
- **Negative Controls**: Injecting a secret env value verifies fingerprint output hashes/omits secrets with 0 plaintext leaks; missing prior manifest forces full native build (never unsafe skip); corrupted cache falls back cleanly to Option A full native build.
- **CI Checks**: `pnpm exec biome ci ./src ./scripts`, `node --import tsx --test scripts/build-fingerprint.test.mjs scripts/perf-budget-gate.test.mjs`, `node scripts/perf-budget-gate.mjs`, `pnpm check:links`, `pnpm build`, `pnpm exec playwright test`.
- **Independent QA Criteria**: Independent reviewer audits `build-fingerprint.ts` for complete input coverage + zero secret leakage, verifies dual Astro cache restoration in cloud CI logs, and verifies `docs/performance-baseline.md` pins runner/fixture/methodology + manual WCAG 2.1/2.2 AA pre-GA gate.
- **Expected PR Deliverable**: Single PR `feat(ci): add ICR-OD-08=C content-hash pre-check, dual Astro cache, and Performance_Budget=B baseline gate` + paired `#9` Firefly-Docs PR (`DOCS-05`, `DOCS-07`).

---

## Programmatic 13-Package DAG & Write-Scope Disjointness Verification

Verified programmatically against `origin/dev@4b9519372c18311b7a09ed38feff980aeff5d714` across all 13 packages (`L5-WP-01..L5-WP-10`, `L5-WP-11A`, `L5-WP-11B`, `L5-WP-11C`):
- **Existing paths verified on `origin/dev`**: **100% present (`0` missing paths)**
- **DAG Acyclicity (Kahn topological sort)**: **`TRUE` (`13/13` packages ordered)**
- **Concurrent (non-ordered) package pairs**: **`24` pairs** (15 Wave 1A pairs + 8 Wave 1A-vs-Wave 1B unordered pairs + 1 Stage-2 pair `L5-WP-11A || L5-WP-11B`)
- **Concurrent write-scope overlaps**: **`0` overlaps (`100%` pairwise disjoint)**
