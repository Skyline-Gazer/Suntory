# First-Stage Coding Work Packages — Suntory (`origin/dev` Target)

> **Status**: `PROVISIONAL — NOT FROZEN / NOT RELEASED` (Workstream I · `OD-45`) — Reflects finalized Owner L4 rulings (`ICR-OD-10 = D`, `Performance_Budget = B` with `0 B` router JS, `ICR-OD-08 = C` @ `7468573713`).
> **Authorization Gate**: All coding packages below target `Skyline-Gazer/Suntory` `origin/dev` (`4b9519372c18311b7a09ed38feff980aeff5d714`) **ONLY AFTER** Round 2 `W6B–W7` completes and the Owner explicitly grants Overall Shared PoC Acceptance + `GATE-AUTH-L5` / SPEC Freeze (`Gate B`) on GH `#15`.
> **Decomposition Law (`AGENTS.md` §2)**: Every **concurrent (non-ordered)** pair across `L5-WP-01..L5-WP-11` — including all 6 Wave 1A packages (`L5-WP-01..L5-WP-06`) — has **100% pairwise disjoint writable paths**. Every shared hub file touched across later waves (`L5-WP-07..L5-WP-11`) is serialized by an **explicit acyclic DAG dependency edge** so `pnpm astro check`, `biome ci`, and `pnpm build` pass on every single PR without merge conflicts.

---

## Package Matrix & Parallelism Topology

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
| `L5-WP-11` | Architecture & Package | **`PROVISIONAL_W6B_W7`** | `ICR-OD-10 = D` Hybrid MPA + CSS `@view-transition` (`0 B` router JS), `ICR-OD-08 = C` content-hash + dual Astro cache, `Performance_Budget = B` gate, `E-R2-002 v1.1` Feed URN, locale-qualified attachments, `suntory-theme` pkg (`#5`, `#16`–`#24`) | `L5-WP-10` (**Wave 1C / Stage-2; blocked on `W6B–W7` & `GATE-AUTH-L5`**) |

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
- **CI Checks**: `pnpm astro check`, `pnpm type-check`, `pnpm exec biome ci ./src ./scripts`, `node --test scripts/plantuml-boundary.test.mjs`, `pnpm build`, Playwright grep asserting zero `plantuml.com` strings in `dist/`.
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
- **Dependencies**: None (`origin/dev`). Wave 1A assertions are strictly scoped to **behaviors already supported on `origin/dev`** so `L5-WP-06` passes 100% green in CI before `WP-02/03/07/08/09` merge; full post-trim & default-OFF zero-burden assertions are activated in `L5-WP-09` (which explicitly depends on `WP-02`, `WP-03`, `WP-06`, `WP-08`), and hard L5 `RH-28` `skip-to-main` / `<nav aria-label>` landmark assertions in `Accessibility.spec.ts` activate in `L5-WP-11` when those DOM landmarks land.
- **Interface Boundaries**: Preserves single `pnpm build` -> `pnpm preview` reuse in CI; extracts small `navigateInApp(page, href)` helper so Stage-2 cutover (`L5-WP-11`) to `ICR-OD-10 = D` Hybrid MPA + CSS `@view-transition` swaps cleanly without rewriting every journey spec; `DisabledBurden.spec.ts` exports reusable network/storage assertion helpers consumed by `L5-WP-09`, and `Accessibility.spec.ts` exports baseline a11y helpers extended by `L5-WP-11`.
- **Exclusions**: Do NOT modify `src/components/features/EncryptedSurfaces.spec.ts`, `.github/workflows/deploy.yml`, or product `src/` components; do NOT assert removal of Sakura/Live2D/Spine/Music or `WP-02/03/09` default-OFF switches in Wave 1A (deferred to `L5-WP-09`) or `skip-to-main` / `<nav aria-label>` landmarks not yet present on `origin/dev` (deferred to `L5-WP-11`).
- **TDD RED → GREEN Test Cases**:
  1. **RED→GREEN (CI test execution gap)**: Check `.github/workflows/build.yml` & `package.json` `test:code-groups`; **RED** baseline lacks core journey, baseline disabled-burden harness, and accessibility suites; **GREEN** passes all 7 `CodeGroupManager.spec.ts` assertions + `CoreJourneys.spec.ts` (home -> pagination -> post -> archive -> categories -> tags -> about -> 404 + Pagefind search) + `Accessibility.spec.ts` (light/dark, `390x844` mobile & desktop baseline-supported keyboard focus, contrast, `prefers-reduced-motion`, and existing `<footer>` landmark, awaiting `--hue`/`--primary` theme initialization & `onload-animation` stability).
  2. **RED→GREEN (`DisabledBurden` baseline harness & negative detector)**: On `origin/dev`, assert baseline-disabled surfaces (`F-44` comment `type: "none"` and `F-71` empty analytics IDs) produce **0 third-party comment/analytics HTTP requests**; temporarily intercept/inject a mock external analytics request during test dry-run -> **RED** fails with request count > 0; clean baseline build -> **GREEN** passes with count == 0.
- **Negative Controls**: Existing all-7 `CodeGroupManager.spec.ts` checks stay green with zero relaxed timeouts or weaker assertions; `pnpm exec biome ci ./src ./scripts` stays 0 warnings.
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

## `L5-WP-11` — Qualified Architecture, Hybrid MPA+VT Router, Option C Caching & `suntory-theme` Integration `[PROVISIONAL_W6B_W7]`

> **EXPLICITLY `PROVISIONAL_W6B_W7`**: `ICR-OD-10 = D`, `Performance_Budget = B`, and `ICR-OD-08 = C` are Owner-finalized (`7468573713`), but this package remains **BLOCKED** on Round 2 `W6B` CSS-only `poc.9/poc.10` integration -> `Q-PKG` -> delegated exact-digest freeze -> `SP-09-FINAL`/`SP-11-BUDGET-GATE` -> `W7-FINAL-ACCEPT` and separate GH `#15` Owner Overall Shared PoC Acceptance + `GATE-AUTH-L5`. **Do NOT start coding in Wave 1A/1B.**

- **Stable ID**: `L5-WP-11` **`[PROVISIONAL_W6B_W7]`**
- **Exact `dev` Source Paths (Projected Interface Surface)**:
  - `package.json` (`name: "suntory-theme"`, remove `"private": true` only at release packaging PR, clean `exports`, `files` whitelist, remove `only-allow pnpm` `#18`, retire Swup dependencies per `ICR-OD-10 = D`)
  - `astro.config.mjs` (thin consumer wrapper or theme integration entry, parameterize `base`, retire `swup()` integration per `ICR-OD-10 = D`)
  - `src/utils/layout-init.ts`, `src/utils/swup-transitions.ts` *(retire Swup-only hooks)*, `src/layouts/Layout.astro` (integrate CSS cross-document `@view-transition` with `0 B` router JS, `<= 1.0 KB` gz CSS delta, Pure MPA fallback, `prefers-reduced-motion` opt-out, plus close the 3 PoC `RH-28` a11y gaps: skip-to-main, `<nav aria-label>`, `<footer>`), `src/components/features/Accessibility.spec.ts` *(activate hard L5 `skip-to-main` and `<nav aria-label>` landmark assertions)*
  - New/evolved package modules adopting W6B/W7-qualified `poc.9/poc.10` patterns (clean port, zero commit graft per `BLK-01=A`): YAML config loader (`suntory.config.yaml` + `suntory-theme:public` projection `OD-01`), top-level `content/<locale>/` collections + six-tuple identity + **`E-R2-002 v1.1`** required `declaredId` & decoded per-locale uniqueness (`ICR-OD-02/12/17`), Page Bundle **locale-qualified** attachment containment copy (`ICR-OD-05`), `data/taxonomies.yaml` + static `/categories/` & `/tags/` (`ICR-OD-06`), `urn:post:<declaredId>:<locale>` feeds (`ICR-OD-09` + `BLK-02=A`), full-corpus `llms.txt`/`llms-full.txt`/`.md` mirrors (`R7`), optional `suntory-theme init` CLI (`#23`), **`ICR-OD-08 = C`** complete-input content-hash pre-check + `node_modules/.astro/` & `.astro/` CI cache + native full static build, and **`Performance_Budget = B`** CI gate (`SP-11`)
- **Single-Writer Scope**: Sequenced cleanly in Stage-2 / Wave-1C after `L5-WP-10` completes (transitively after `WP-01..WP-10`) and W6B/W7 + `GATE-AUTH-L5` release. (In Stage 2 itself, split further into disjoint sub-PRs: `config/schema`, `content-tree/attachments`, `i18n/taxonomies`, `feeds/llms`, `hybrid-mpa-vt-router`, `option-c-cache-and-budget`, `npm-packaging`.)
- **Dependencies**: `L5-WP-10` (transitively `L5-WP-01..L5-WP-10`) + Round 2 `W6B–W7` + `GATE-OWNER-OVERALL-POC-ACCEPTANCE` + `GATE-AUTH-L5`.
- **Interface Boundaries**: Consumes the `suntory-theme` contract in `02-draft-implementation-plan.md` §4 (`content/`, `suntory.config.yaml`, `suntory-theme:public`, `exports`); preserves all Wave 1A/1B security scanners (`env-boundary.ts`, `config-module-boundary.ts`, `safe-path.ts`, `serializeJsonLd()`, `legacy-gallery-guard.ts`, `check-asset-provenance.mjs`).
- **Exclusions**: Do NOT re-introduce any `REMOVE` feature (`F-34/48/50/60..63/70`), do NOT add any client router JS (`ICR-OD-10 = D`), do NOT implement a custom selective-route build graph (`ICR-OD-08 = C`), do NOT expose `virtual:server-config`, do NOT graft PoC commits (`poc.5`–`poc.10`), do NOT implement `#41`/`#42`/`#31`/`#32`/`#47` or `AUTH-07`.
- **TDD RED → GREEN Test Cases (`[PROVISIONAL_W6B_W7]` Targets)**:
  1. **Hybrid MPA + CSS `@view-transition` (`ICR-OD-10 = D`)**: Clean load + multi-page navigation across 10 hops asserts **0 B router JS**, router CSS delta `<= 1.0 KB` gz, dev/build parity, supported/unsupported browser Pure MPA fallback, `prefers-reduced-motion` opt-out, intact metadata/history/scroll/focus/theme `--hue`/`dark` state, working TOC/Pagefind/CodeGroup (`CodeGroupManager.spec.ts` green with SPA-only `window.swup` assertion retired `N/A_BY_DESIGN`).
  2. **Hybrid Content-Hash Pre-check & Dual Astro Cache (`ICR-OD-08 = C`)**: Unchanged complete input fingerprint + matching prior manifest skips cleanly; any change to content, assets, theme digest, templates/config, lockfile/toolchain, build flags, env, or publish instant triggers Option A native full static build using cached `node_modules/.astro/` & `.astro/`, producing byte-identical output to clean build with `0` stale residue (`SEC-R11-14d`) and `0` secrets in evidence.
  3. **Feed URN (`E-R2-002 v1.1`) & Locale-Qualified Attachments**: Missing `declaredId` on a feed-eligible post fails closed (exit 2, `OUT-0342`); duplicate decoded `(declaredId, locale)` (including pct-encoding variants `a%3Ab` vs `a%3ab`) fails closed (exit 5); distinct localized Leaf Page Bundles sharing an `id` and attachment filename build cleanly to locale-qualified destinations without collision.
  4. **Package & Consumer (`#5`, `#16`–`#24`)**: Install packed `suntory-theme-*.tgz` in clean temp dir via BOTH `npm install` and `pnpm add`; run `astro build` with `BASE_URL=/docs/`, multi-locale `content/`, synthetic legacy `password:` & `public/gallery/**` fail-closed diagnostics (`OUT-0488`), and package upgrade preserving user `content/`/`suntory.config.yaml` byte-hashes (`G-P11-42`).
  5. **Frozen `Performance_Budget = B` & `RH-28` Gate (`SP-11`)**: Enforce **0 B router JS**, router CSS delta `<= 1.0 KB` gz, L5 scale-300 build `<= 30 s`, critical CSS `<= 35 KB` gz, post HTML median `<= 50 KB` / max `<= 150 KB`, Pagefind scale-300 `<= 1,250 KB`, `0 / 657` determinism diffs, `0` automated a11y violations, all 3 PoC a11y gaps closed, and manual WCAG 2.1/2.2 AA sign-off.
- **Negative Controls**: Importing `virtual:server-config` or non-public `import.meta.env` in client fails build (`OD-01`); missing `declaredId` or duplicate decoded `(declaredId, locale)` fails Feed URN validation (`E-R2-002 v1.1`); path traversal in bundle attachments fails closed (`ICR-OD-05`); tarball audit fails if dev fixtures, `docs/`, `poc/`, or `.env*` enter `.tgz`.
- **CI Checks**: Full `#53` + `#24` consumer `npm` & `pnpm` acceptance + package-manifest dependency audit + candidate-tree asset provenance audit + qualified `Q-SP` security suite + `Performance_Budget = B` gate.
- **Independent QA Criteria**: Cross-provider independent review verifying single frozen package digest across all `#24` §A–§J checks, clean consumer tarball verification, and `#9` paired doc parity.
- **Expected PR Deliverable**: Sequenced Stage-2 PR series concluding at `#24` Clean Consumer Acceptance Gate before `#8` Release sign-off.
