# First-Stage Coding Work Packages — Suntory (`origin/dev` Target)

> **Authorization Gate**: All coding packages below target `Skyline-Gazer/Suntory` `origin/dev` (`4b9519372c18311b7a09ed38feff980aeff5d714`) **ONLY AFTER** Round 2 `W7` completes and the Owner explicitly authorizes Level L5 / Stage-1 execution on GH `#15`.
> **Decomposition Law (`AGENTS.md` §2)**: Concurrent Wave 1A packages (`L5-WP-01`..`L5-WP-06`) have **strictly disjoint writable paths**. Hub-shared Trim packages (`L5-WP-07`..`L5-WP-10`) are ordered into clean single-concern PRs so `pnpm astro check`, `biome ci`, and `pnpm build` pass on every single PR without merge conflicts. Candidate-dependent items are explicitly marked **`PROVISIONAL`**.

---

## Package Matrix & Parallelism Topology

| WP ID | Track / Wave | Status | Concern | Parallel Group / Order |
| --- | --- | --- | --- | --- |
| `L5-WP-01` | Security & Tooling | `CONFIRMED` | Retained escaping, YAML quoting, `.env.*` ignore, OG/font containment (`SEC-R11-*`) | **Wave 1A (Parallel)** |
| `L5-WP-02` | Optional Feature | `CONFIRMED` | `F-40` PlantUML default-OFF + external rendering server ban (`TRIM-TODO-01`) | **Wave 1A (Parallel)** |
| `L5-WP-03` | Optional Configs | `CONFIRMED` | Standalone optional configs default OFF + demo credential/URL scrubbing | **Wave 1A (Parallel)** |
| `L5-WP-04` | Base & Discovery | `CONFIRMED` | `#17` base-path helpers, `OD-08` `robots.txt` `/_astro/` fix, pagefind root | **Wave 1A (Parallel)** |
| `L5-WP-05` | Asset Provenance (`#6`) | `CONFIRMED_GATE` | Replace unresolved wallpaper/avatar demo assets (needs Owner `#6` sign-off) | **Wave 1A (Parallel, after `#6` pick)** |
| `L5-WP-06` | CI / E2E (`#53`) | **`PARTIAL_PROVISIONAL`** | Reuse `CodeGroupManager.spec.ts` + add Core/A11y/Zero-Burden E2E & Node tests | **Wave 1A (Parallel; router hooks `PROVISIONAL`)** |
| `L5-WP-07` | Product Trim 1 (`#3`) | `CONFIRMED` | `F-50` Gallery & encrypted albums removal + `sharp`/`Fancybox` (`F-65`) protection | **Wave 1B Step 1** |
| `L5-WP-08` | Product Trim 2 (`#3`) | `CONFIRMED` | `F-48` + `F-70` Memos/Dynamic & API removal + `marked`/`sanitize-html` split | **Wave 1B Step 2 (after `WP-07`)** |
| `L5-WP-09` | Product Trim 3 (`#3`) | `CONFIRMED` | `F-60..63` Sakura/Live2D/Spine/Music removal + remaining shell optional defaults | **Wave 1B Step 3 (after `WP-08`, `WP-01`)** |
| `L5-WP-10` | Product Trim 4 (`#3`) | `CONFIRMED` | `F-34` Article encryption removal + fail-closed legacy/publication guard + `PublicationSurfaces` E2E | **Wave 1B Step 4 (after `WP-09`)** |
| `L5-WP-11` | Architecture & Package | **`PROVISIONAL`** | Candidate `ICR-OD-10` router, `ICR-OD-08` `--force`/incremental, `SP-11` budget, `suntory-theme` pkg (`#5`, `#16`–`#24`) | **Wave 1C / Stage-2 (Blocked on `W3–W7` & Owner rulings)** |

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
  1. **RED→GREEN (`SEC-R11-04` YAML quoting in `new-post.js`)**: `node --import tsx --test` invokes `new-post.js` with `title` containing `": \ninjected: true"` or `# comment`; **RED** baseline emits raw unquoted frontmatter key corruption at line 554 (`title: ${args[0]}`); **GREEN** quotes/escapes YAML scalar safely (`JSON.stringify` or YAML-safe scalar) and parses identically via `gray-matter`.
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
- **Independent QA Criteria**: Independent reviewer confirms `dist/` contains zero `https://www.plantuml.com` references and confirms ```plantuml``` still renders legible highlighted source on `/posts/markdown-plantuml/`.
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
- **Single-Writer Scope**: Exclusive writer on these 8 standalone `src/config/` modules (`siteConfig.ts` & `sidebarConfig.ts` stay untouched for Wave 1B `WP-09`!).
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

## `L5-WP-04` — Base-Path URI Parametrization & `robots.txt` Discovery Hygiene (`CONFIRMED`)

- **Stable ID**: `L5-WP-04` (`#17`, `OD-08`, `F-68`)
- **Exact `dev` Source Paths**:
  - `src/pages/robots.txt.ts`
  - `src/utils/url-utils.ts`
  - `src/pages/rss.astro`
  - `src/pages/atom.astro`
  - `scripts/run-pagefind.ts`
  - `scripts/site-root.ts`
  - *(new)* `scripts/base-path.test.mjs`
- **Single-Writer Scope**: Exclusive writer on URL joining, `robots.txt.ts`, RSS/Atom HTML helper pages, `site-root.ts`, and Pagefind postbuild script. (`astro.config.mjs` `base` option itself is parameterized in Wave 1B `WP-07`/`WP-10` or Stage-2 `#17` wire-up without double-touching `astro.config.mjs`).
- **Dependencies**: None (`origin/dev`).
- **Interface Boundaries**: Preserves exported APIs in `src/utils/url-utils.ts` (`url`, `getPostUrlBySlug`, `getTagUrl`, `getCategoryUrl`, `getCanonicalUrl`, `removeFileExtension`, `isArticleDetailPage`) and `scripts/site-root.ts` (`resolveSiteRoot`).
- **Exclusions**: Do NOT modify `astro.config.mjs`, `src/pages/rss.xml.ts`, `src/pages/atom.xml.ts`, `src/pages/llms.txt.ts`, or `src/layouts/Layout.astro`.
- **TDD RED → GREEN Test Cases**:
  1. **RED→GREEN (`OD-08` `robots.txt`)**: Inspect generated `robots.txt` for root (`BASE_URL="/"`) and subpath (`BASE_URL="/blog/"`); **RED** baseline contains `Disallow: /_astro/` and unprefixed `Disallow: /archive/?tag=` + `new URL("sitemap-index.xml", import.meta.env.SITE)` dropping `/blog/`; **GREEN** removes `Disallow: /_astro/` and prefixes sitemap/disallow directives cleanly with `BASE_URL`.
  2. **RED→GREEN (`#17` `url()` & `rss.astro`/`atom.astro` & `site-root.ts`)**: Run unit tests with `BASE_URL="/sub/"` vs `"/"`; **RED** `rss.astro`/`atom.astro` copy URLs or `site-root.ts` root detection fail or duplicate slashes under non-root base; **GREEN** resolves clean `joinUrl` + base-aware paths.
- **Negative Controls**: Canonical URLs for `/archive/` and `/search/` still strip `?tag=`/`?category=`/`?q=`; `isArticleDetailPage("/sub/projects/")` still returns `false` while `isArticleDetailPage("/sub/projects/demo/")` returns `true`; external `http(s)://` URLs pass through `url()` untouched.
- **CI Checks**: `pnpm astro check`, `pnpm type-check`, `pnpm exec biome ci ./src ./scripts`, `node --import tsx --test scripts/base-path.test.mjs`, `pnpm build`.
- **Independent QA Criteria**: Reviewer checks built `dist/robots.txt` for zero `/_astro/` disallow and validates non-root subpath resolution in `scripts/base-path.test.mjs`.
- **Expected PR Deliverable**: Single PR `fix(seo): remove /_astro/ robots block and parameterize URL helpers for subpath bases` + paired `#9` Firefly-Docs note (`DOCS-04`).

---

## `L5-WP-05` — `#6` Unresolved Asset Replacement & Provenance Record (`CONFIRMED_GATE`)

- **Stable ID**: `L5-WP-05` (`#6`, `P2-NEW-OD-03`)
- **Exact `dev` Source Paths**:
  - `src/assets/images/DesktopWallpaper/d1.avif`..`d6.avif`
  - `src/assets/images/MobileWallpaper/m1.avif`..`m6.avif`
  - `src/assets/images/avatar.avif`
  - `docs/asset-provenance.md`
  - `src/constants/lqips.json` *(coordinated `pnpm lqips` regeneration only; see Dependencies)*
- **Single-Writer Scope**: Exclusive writer on retained visual default assets and `docs/asset-provenance.md` (wallpaper/avatar entries; gallery `F-50` & sakura `F-60` removal records in `docs/asset-provenance.md` are sequenced with `L5-WP-07` / `L5-WP-09`).
- **Dependencies**: **Blocked on Owner `#6` asset selection** (CC0/MIT/self-authored neutral assets). Coordinate `src/constants/lqips.json` (`pnpm lqips`) and `docs/asset-provenance.md` cleanly with `L5-WP-07` / `L5-WP-09` (if `WP-05` runs concurrently in Wave 1A, Wave 1B PRs rebase their provenance/LQIP diffs cleanly).
- **Interface Boundaries**: Preserves filenames/paths referenced by `src/config/backgroundWallpaper.ts`, `src/config/profileConfig.ts`, and `src/pages/og/[...slug].ts` (or updates references atomically inside `src/constants/lqips.json` via `pnpm lqips`).
- **Exclusions**: Do NOT touch `sakura.png` (`F-60`, owned by `WP-09`) or `public/gallery/**` (`F-50`, owned by `WP-07`); do NOT rewrite git history.
- **TDD RED → GREEN Test Cases**:
  1. **RED→GREEN (License provenance audit)**: Automated check parses `docs/asset-provenance.md` + `git ls-tree -r origin/HEAD public src/assets`; **RED** fails while `DesktopWallpaper/d1..d6.avif`, `MobileWallpaper/m1..m6.avif`, or `avatar.avif` remain listed under `保留但许可未核实` without an approved license entry; **GREEN** verifies every asset in `src/assets/` and `public/` maps to a verified MIT/OFL-1.1/BSD-3/CC0/self-authored provenance entry and `pnpm lqips` + `pnpm build` succeed cleanly.
- **Negative Controls**: Verify zero 404/broken `ImageMetadata` imports at build time; verify `src/assets/images/logo/*` and `public/favicon/*` stay valid; verify zero unapproved third-party artwork remains in `dist/`.
- **CI Checks**: `pnpm lqips`, `pnpm astro check`, `pnpm check:links`, `pnpm build`.
- **Independent QA Criteria**: Reviewer checks SHA-256 and license evidence in `docs/asset-provenance.md` for every non-code binary file in `public/` and `src/assets/`.
- **Expected PR Deliverable**: Single PR `chore(assets): replace unverified demo wallpapers/avatar with cleared assets and update provenance` + paired `#9` Docs screenshot check (`DOCS-02`).

---

## `L5-WP-06` — `#53` Core Product E2E, A11y & Disabled-Burden Suite (`PARTIAL_PROVISIONAL`)

- **Stable ID**: `L5-WP-06` (`#53`, `F-76`) — **`[PARTIAL_PROVISIONAL]`** (`window.swup` / router navigation hooks depend on `ICR-OD-10`)
- **Exact `dev` Source Paths**:
  - `playwright.config.ts`
  - `src/components/features/CodeGroupManager.spec.ts`
  - `.github/workflows/build.yml`
  - *(new)* `src/components/features/CoreJourneys.spec.ts` (or `tests/site/` if updating `playwright.config.ts` `testDir`)
  - *(new)* `src/components/features/Accessibility.spec.ts`
  - *(new)* `src/components/features/DisabledBurden.spec.ts`
- **Single-Writer Scope**: Exclusive writer on Playwright config, `.github/workflows/build.yml`, `CodeGroupManager.spec.ts`, and new E2E specs. **Explicitly leaves `EncryptedSurfaces.spec.ts` untouched** until `L5-WP-10` retires encryption and migrates it to `PublicationSurfaces.spec.ts`.
- **Dependencies**: None for initial Wave 1A expansion on `origin/dev`; **`PROVISIONAL`** router-lifecycle test adapter depends on `W4 C3 / ICR-OD-10` Owner ruling (`L5-WP-11`).
- **Interface Boundaries**: Preserves single `pnpm build` -> `pnpm preview` reuse in CI; extracts small `navigateInApp(page, href)` helper in test utils so Swup vs `ClientRouter` vs MPA can swap without rewriting every journey spec (`[PROVISIONAL]`).
- **Exclusions**: Do NOT modify `src/components/features/EncryptedSurfaces.spec.ts`, `.github/workflows/deploy.yml`, or product `src/` components (except test specs/CI).
- **TDD RED → GREEN Test Cases**:
  1. **RED→GREEN (CI test execution gap)**: Check `.github/workflows/build.yml` & `package.json` `test:code-groups`; **RED** baseline currently only runs Playwright on Node 22 and lacks core journey, zero-network disabled burden, and accessibility suites; **GREEN** passes all `CodeGroupManager.spec.ts` assertions + `CoreJourneys.spec.ts` (home -> pagination -> post -> archive -> categories -> tags -> about -> 404 + Pagefind search) + `DisabledBurden.spec.ts` (when optional/comment off: 0 external network requests, 0 `localStorage` panel writes) + `Accessibility.spec.ts` (light/dark, `390x844` mobile & desktop focus/landmarks/`prefers-reduced-motion`, awaiting theme initialization `--hue`/`onload-animation`).
  2. **RED→GREEN (`DisabledBurden` negative detector)**: Temporarily intercept/inject a mock external analytics/font request during test dry-run -> **RED** fails with network request count > 0; clean build -> **GREEN** passes with count == 0.
- **Negative Controls**: Existing all-7 `CodeGroupManager.spec.ts` checks stay green with zero relaxed timeouts or weaker assertions; `pnpm exec biome ci ./src ./scripts` stays 0 warnings.
- **CI Checks**: `pnpm exec biome ci ./src ./scripts`, `pnpm astro check`, `pnpm build`, `pnpm exec playwright test`.
- **Independent QA Criteria**: Non-author reviewer inspects CI run logs proving a single production build ran all E2E specs cleanly without skips, plus zero mocked Pagefind hits.
- **Expected PR Deliverable**: Single PR `test(ci): expand #53 Playwright E2E, a11y and disabled-burden suite reusing single build`.

---

## `L5-WP-07` — Trim Batch 1: Gallery Removal & `sharp`/`Fancybox` Protection (`CONFIRMED`)

- **Stable ID**: `L5-WP-07` (`F-50`, `SD-03`, `SD-05`, `F-65`, `SEC-R11-13/15`, `P2-NEW-OD-02`)
- **Exact `dev` Source Paths**:
  - **Delete**: `src/pages/gallery/index.astro`, `src/pages/gallery/[album].astro`, `src/components/pages/gallery/AlbumCard.astro`, `src/components/pages/gallery/PhotoCard.astro`, `src/config/galleryConfig.ts`, `src/types/galleryConfig.ts`, `src/utils/gallery-utils.ts`, `src/styles/pages/gallery-album.css`, `public/gallery/**` (`firefly-2026/*`, `encrypted-test/*`)
  - **Edit**: `astro.config.mjs` (drop `galleryConfig` import/album filter + `/gallery/` sitemap rule), `src/config/index.ts`, `src/types/config.ts`, `src/types/siteConfig.ts`, `src/config/siteConfig.ts` (`pages.gallery` removal), `src/config/navBarConfig.ts`, `src/pages/llms.txt.ts`, `src/utils/navbar-i18n.ts`, `src/i18n/i18nKey.ts`, `src/i18n/languages/{en,es,ja,ko,ru,zh_CN,zh_TW}.ts`, `src/components/features/EncryptedSurfaces.spec.ts` (remove `/gallery/${PROTECTED_ALBUM}/` and `/gallery/firefly-2026/` expectations and instead assert `GET /gallery/` and `/gallery/encrypted-test/` return `404`), `src/constants/lqips.json` (via `pnpm lqips`), `docs/asset-provenance.md` (move `public/gallery/firefly-2026/*` to Removed section)
- **Single-Writer Scope**: Exclusive writer on Wave 1B Step 1 (`astro.config.mjs`, `siteConfig.ts`, `navBarConfig.ts`, `llms.txt.ts`, `lqips.json`, `i18n/*`).
- **Dependencies**: Coordinates `src/constants/lqips.json` via `pnpm lqips` if `L5-WP-05` already merged.
- **Interface Boundaries**: Retains `FancyboxManager.astro` + `@fancyapps/ui` (`F-65 KEEP`) and `sharp`/`astro:assets` (`SD-03`); keeps `EncryptedSurfaces.spec.ts` post-encryption tests green until `WP-10`.
- **Exclusions**: Do NOT remove `FancyboxManager.astro`, `src/styles/fancybox-custom.css`, `sharp`, `EncryptedPost.astro`, or `dynamic/*`.
- **TDD RED → GREEN Test Cases**:
  1. **RED→GREEN (`F-50` route & asset elimination)**: Assert `GET /gallery/`, `GET /gallery/firefly-2026/`, `GET /gallery/encrypted-test/`, `GET /gallery/encrypted-test/urls.txt` return `404` and zero files exist under `dist/gallery/` or `dist/**/urls.txt`; **RED** fails on `origin/dev` (returns 200 & publishes `urls.txt`); **GREEN** passes cleanly.
  2. **RED→GREEN (`SD-05` `F-65` Article Lightbox Preservation)**: Navigate to `/posts/markdown-tutorial/` or project detail image and click `[data-fancybox]` image; verify Fancybox modal opens cleanly after Gallery removal.
- **Negative Controls**: Fail-closed legacy fixture check in `scripts/` verifying presence of a synthetic `public/gallery/` dir fails/quarantines cleanly without copying files into `dist/gallery/`; `sharp` image optimization still emits `.webp` derivatives for post images.
- **CI Checks**: `pnpm lqips`, `pnpm astro check`, `pnpm type-check`, `pnpm exec biome ci ./src ./scripts`, `pnpm build`, `pnpm exec playwright test`.
- **Independent QA Criteria**: Verify `dist/` tree contains zero `gallery/` or `urls.txt`, `FancyboxManager.astro` still binds article images, and `EncryptedSurfaces.spec.ts` passes post checks + gallery 404 checks.
- **Expected PR Deliverable**: Single PR `refactor(trim): remove F-50 gallery and encrypted albums while preserving Fancybox lightbox` + paired `#9` Firefly-Docs PR (`DOCS-01`, `DOCS-02`).

---

## `L5-WP-08` — Trim Batch 2: Dynamic/Memos & `/api/dynamic.json` Removal (`CONFIRMED`)

- **Stable ID**: `L5-WP-08` (`F-48`, `F-70`, `SD-01`, `SD-02`, `SEC-R11-06`)
- **Exact `dev` Source Paths**:
  - **Delete**: `src/pages/dynamic/index.astro`, `src/pages/dynamic/comments.astro`, `src/pages/api/dynamic.json.ts`, `src/components/pages/dynamic/**` (all 7 files), `src/components/widget/Dynamic.astro`, `src/components/widget/DynamicSidebar.svelte`, `src/config/dynamicConfig.ts`, `src/types/dynamicConfig.ts`, `src/utils/dynamic-utils.ts`, `src/utils/memos-adapter.ts`, `src/content/dynamic/**`, `src/styles/pages/dynamic.css`, `src/styles/pages/dynamic-comments.css`, `scripts/new-dynamic.js`
  - **Edit**: `package.json` (remove `"marked": "^18.4.0"`, `"new-dynamic"`, `"new-d"`), `pnpm-lock.yaml`, `src/content.config.ts` (remove `dynamicCollection`), `src/components/layout/SideBar.astro`, `astro.config.mjs` (`dynamicConfig` & `/dynamic/` filters), `src/config/{index.ts,siteConfig.ts,sidebarConfig.ts,navBarConfig.ts}`, `src/types/{config.ts,siteConfig.ts,sidebarConfig.ts}`, `src/pages/llms.txt.ts`, `src/utils/{navbar-i18n.ts,swup-transitions.ts,scroll-utils.ts,date-utils.ts}`, `src/i18n/{i18nKey.ts,languages/*.ts}`
- **Single-Writer Scope**: Exclusive writer during Wave 1B Step 2. Notice `marked` (`origin/dev:package.json:75`) is ONLY imported by `src/utils/memos-adapter.ts:6`.
- **Dependencies**: Rebased cleanly on `L5-WP-07` (`astro.config.mjs`, `siteConfig.ts`, `navBarConfig.ts`, `llms.txt.ts`, `i18n/`).
- **Interface Boundaries**: Strictly preserves `sanitize-html` (`SD-02`, `src/utils/feed-utils.ts:10`) and `/api/allPostMeta.json` (`F-82`, `src/pages/api/allPostMeta.json.ts`) and `src/components/features/FancyboxManager.astro` (remove only `:not(dynamic-gallery ...)` dead selector if harmless or clean cleanly).
- **Exclusions**: Do NOT remove `sanitize-html`, `allPostMeta.json.ts`, `formatDateI18n`/`formatDateToYYYYMMDD` in `date-utils.ts`, or `Twikoo.astro` local `dynamicConfig` variable (`createTwikooConfig`).
- **TDD RED → GREEN Test Cases**:
  1. **RED→GREEN (`F-48`/`F-70`/`SEC-R11-06` route & Memos removal)**: Request `/dynamic/`, `/dynamic/comments/`, `/api/dynamic.json` against built `pnpm preview` and grep `dist/` for `memos-adapter` / `fetchMemos`; **RED** baseline serves `/dynamic/` & `/api/dynamic.json` 200; **GREEN** returns 404 with zero dynamic routes or Memos client JS in `dist/`.
  2. **RED→GREEN (`SD-01` & `SD-02`)**: Verify `package.json` removes `marked` with zero broken imports AND `rss.xml`/`atom.xml` still sanitize `<script>` via `sanitize-html`.
- **Negative Controls**: `/api/allPostMeta.json` continues returning HTTP 200 valid JSON (`F-82`); RSS/Atom generation passes (`SD-02`); `pnpm exec biome ci ./src ./scripts` clean.
- **CI Checks**: `pnpm install` (lockfile parity check), `pnpm astro check`, `pnpm type-check`, `pnpm exec biome ci ./src ./scripts`, `pnpm test:security`, `pnpm build`, `pnpm exec playwright test`.
- **Independent QA Criteria**: Reviewer checks clean lockfile diff (`marked` only), verifies `rss.xml` sanitization intact, and verifies 404 on `/dynamic/` and `/api/dynamic.json`.
- **Expected PR Deliverable**: Single PR `refactor(trim): remove F-48 dynamic/memos and F-70 /api/dynamic.json preserving sanitize-html and allPostMeta` + paired `#9` Firefly-Docs PR (`DOCS-01`).

---

## `L5-WP-09` — Trim Batch 3: Decorative Effects/Mascots/Music Removal & Remaining Optional Shell Defaults (`CONFIRMED`)

- **Stable ID**: `L5-WP-09` (`F-60..63`, `SD-04`, `F-17/19/20/26/37/52/55/59/66`, `SEC-R11-08d`, `SEC-R11-05a`)
- **Exact `dev` Source Paths**:
  - **Delete**: `src/components/features/{SakuraEffect.astro,Live2DWidget.astro,SpineModel.astro,MusicManager.astro,MusicPlayer.astro,MusicPlayerView.astro,FloatingLyrics.astro}`, `src/components/widget/{SpineModel.astro,Music.astro}`, `src/components/common/PioMessageBox.astro`, `src/workers/sakura.worker.ts`, `src/config/{effectsConfig.ts,pioConfig.ts,musicConfig.ts}`, `src/types/{effectsConfig.ts,sakura-worker.ts,pioConfig.ts,musicConfig.ts}`, `scripts/prune-pio-assets.ts`, `public/assets/images/effects/sakura.png`
  - **Edit**: `package.json` (remove `"l2d-widget": "^0.1.1"` & `prune-pio-assets.ts` build step), `pnpm-lock.yaml`, `src/layouts/Layout.astro` (remove Sakura/Music mounts + wire `serializeJsonLd` from `L5-WP-01`), `src/layouts/MainGridLayout.astro` (remove `Live2DWidget` & `SpineModel`), `src/components/layout/{Navbar.astro,SideBar.astro}`, `src/config/{index.ts,displaySettingsConfig.ts,sidebarConfig.ts,siteConfig.ts}`, `src/types/{config.ts,displaySettingsConfig.ts,sidebarConfig.ts,siteConfig.ts}`, `src/components/controls/DisplaySettingsIntegrated.svelte`, `src/utils/{display-settings-utils.ts,setting-utils.ts}`, `src/styles/immersive-reading.css`, `src/global.d.ts`, `src/i18n/{i18nKey.ts,languages/*.ts}`, `docs/asset-provenance.md` (mark `sakura.png` moved to Removed section)
- **Single-Writer Scope**: Exclusive writer on decorative/media trims plus remaining `siteConfig.ts` & `sidebarConfig.ts` optional defaults (`pages.booknav: false`, `pages.sponsor: false`, `pages.vndb: false`, `post.immersiveReading.enable: false`, `sidebarLayoutConfig` `announcement`/`stats`/`calendar` `enable: false`, and scrubbing `bilibili.uid`, `bangumi.userId`, `vndb.userId`, `mal.username`, `mal.clientId` `SEC-R11-08d`).
- **Dependencies**: Rebased on `L5-WP-08` (shared shell/configs) and `L5-WP-01` (`serializeJsonLd()` export in `schema-utils.ts`).
- **Interface Boundaries**: Preserves `F-25` (`backgroundWallpaper`), `F-66` (`transition.css`, gated cleanly behind `siteConfig` toggle defaulting `false`), global `prefers-reduced-motion`, `Layout.astro` pre-paint hue/theme init, and `F-71` SRI/pin obligations (`SEC-R11-07`).
- **Exclusions**: Do NOT remove `FancyboxManager.astro`, `WavesEffect.astro` (optional gated), `transition.css`, or `Encrypted*` files (`WP-10`).
- **TDD RED → GREEN Test Cases**:
  1. **RED→GREEN (`F-60..63` zero asset/JS/request)**: Build `pnpm build`, serve via `pnpm preview`, verify HTML & network trace for `/`: **RED** baseline includes `sakuraConfig`/`musicPlayerConfig` mounts, navbar `#music-player-switch`, `sakura.png` asset in repo, and `l2d-widget` dependency; **GREEN** has 0 matches for `sakura.worker`, `l2d-widget`, `spine-player`, `meting`, `#music-player-switch`, `mal.clientId` literal `0ef34371450f9c6c809deaadec6aa8f3`.
  2. **RED→GREEN (Optional widgets off by default)**: Inspect `/` DOM: `announcement`, `stats`, `calendar` widgets absent (`NEG-OPT-F-17/19/20`), `immersive-reading-btn` absent (`NEG-OPT-F-37`).
- **Negative Controls**: Enabling `F-23` static wallpaper works without Sakura/Music; `prefers-reduced-motion` suppresses animations; `pnpm exec biome ci` + `check:links` clean.
- **CI Checks**: `pnpm install`, `pnpm astro check`, `pnpm type-check`, `pnpm exec biome ci ./src ./scripts`, `pnpm test:security`, `pnpm build`, `pnpm exec playwright test`.
- **Independent QA Criteria**: Verify zero remaining `sakura`/`live2d`/`spine`/`music` imports, clean lockfile (`l2d-widget` removed), and verify clean optional defaults on `/` and `/posts/code-examples/`.
- **Expected PR Deliverable**: Single PR `refactor(trim): remove sakura, mascots, music player and enforce optional defaults in site/sidebar configs` + paired `#9` Firefly-Docs PR (`DOCS-01`, `B3`).

---

## `L5-WP-10` — Trim Batch 4: Article Encryption Removal & Fail-Closed Guard (`CONFIRMED`)

- **Stable ID**: `L5-WP-10` (`F-34`, `SEC-R11-01/03/14b/14c`, `P2-NEW-OD-01`, `OD-03`, `ICR-OD-16`, `F-68`)
- **Exact `dev` Source Paths**:
  - **Delete**: `src/utils/crypto-utils.ts`, `src/components/features/EncryptedContent.astro`, `src/components/features/EncryptedPost.astro`, `src/content/posts/encrypted-demo.md`, `src/components/features/EncryptedSurfaces.spec.ts`
  - **Create**: `src/components/features/PublicationSurfaces.spec.ts`
  - **Edit**: `src/content.config.ts` (remove `password`/`passwordHint` output fields, support `private`/`noindex`/`unlisted` publication flags, add fail-closed Zod `.superRefine` rejection of legacy `password` / `encrypted` keys), `scripts/quarantine-bad-posts.mjs` (detect/quarantine legacy `password:` posts cleanly), `astro.config.mjs` (replace regex `hideEncryptedFromSitemap` integration with single canonical predicate sitemap filter), `src/pages/posts/[...slug].astro` (remove `EncryptedPost`, wire `serializeJsonLd()` from `WP-01`), `src/pages/api/allPostMeta.json.ts` (remove `password` field, use public eligibility predicate), `src/pages/llms.txt.ts` (use public eligibility predicate), `src/pages/og/[...slug].ts` (remove `post.data.password` check), `src/utils/{content-utils.ts,feed-utils.ts,content-overflow-utils.ts,immersive-reading-utils.ts}`, `src/components/layout/{PostCard.astro,PostMeta.astro,PostPage.astro}`, `src/components/misc/RecommendedPost.astro`, `src/components/controls/{FloatingControls.astro,FloatingTOC.astro,ImmersiveTOC.astro}`, `src/components/widget/SidebarTOC.astro`, `src/plugins/{remark-wiki-link.js,diagram-panzoom-script.js}`, `src/components/features/GithubCardManager.astro`, `src/styles/markdown-extend.styl`, `src/layouts/MainGridLayout.astro`, `src/i18n/{i18nKey.ts,languages/*.ts}`, `playwright.config.ts` (swap `EncryptedSurfaces.spec.ts` -> `PublicationSurfaces.spec.ts`)
- **Single-Writer Scope**: Exclusive writer on encryption removal and canonical `draft`/`private`/`noindex`/`unlisted` surface predicate in Wave 1B Step 4.
- **Dependencies**: Requires `L5-WP-07` (`gallery/[album].astro` import of `EncryptedContent.astro` removed), `L5-WP-01` (`serializeJsonLd()` & `og/[...slug].ts` containment), and `L5-WP-09` (hub order).
- **Interface Boundaries**: Preserves `allPostMeta.json` (`F-82 KEEP`), `sanitize-html` in `feed-utils.ts` (`SD-02`), OG generation (`F-36`), TOC (`F-21`), and `CodeGroupManager.spec.ts` (`F-76`).
- **Exclusions**: Do NOT auto-decrypt, auto-public, or silently strip legacy `password:` frontmatter keys (`P2-NEW-OD-01`). Do NOT implement full `AUTH-07` migration CLI.
- **TDD RED → GREEN Test Cases**:
  1. **RED→GREEN (Fail-closed legacy `password:` rejection)**: Feed synthetic fixture post `{ title: "legacy", published: 2026-01-01, password: "secret" }` into content schema validator / build; **RED** `origin/dev` builds and encrypts it via `crypto-utils.ts`; **GREEN** fails build / quarantines fail-closed with explicit file diagnostic, emitting **0 HTML/JSON/XML/OG/Pagefind output**.
  2. **RED→GREEN (No crypto/decrypt artifacts in `dist/`)**: Inspect built HTML & `_astro/*.js`; zero `data-encrypted`, zero `#encrypted-container`, zero `crypto-utils` PBKDF2/GCM chunks.
  3. **RED→GREEN (Publication surface `PublicationSurfaces.spec.ts`)**: Synthetic `draft: true`, `private: true`, and `noindex: true` posts verify: `draft`/`private` emit 0 routes, 0 feeds, 0 `llms.txt`, 0 `allPostMeta.json`, 0 sitemap, 0 OG; `noindex` emits `<meta name="robots" content="noindex, noarchive">` and is absent from sitemap, RSS, Atom, `llms.txt`, `allPostMeta.json` (`OD-03`, `ICR-OD-16`).
- **Negative Controls**: Public posts keep full title/description/OG/feed entries; `/gallery/` and `/dynamic/` remain 404; legacy `encrypted-demo` returns 404.
- **CI Checks**: `pnpm astro check`, `pnpm type-check`, `pnpm exec biome ci ./src ./scripts`, `pnpm test:security`, `pnpm build`, `pnpm exec playwright test` (`CodeGroupManager.spec.ts` + `PublicationSurfaces.spec.ts` + `WP-06` specs).
- **Independent QA Criteria**: Reviewer verifies synthetic legacy `password:` fixture triggers fail-closed rejection (never silent public render), zero crypto chunks in `dist/`, and 100% `PublicationSurfaces.spec.ts` pass.
- **Expected PR Deliverable**: Single PR `refactor(trim)!: remove F-34 article encryption with fail-closed legacy and publication visibility guards` + paired `#9` Firefly-Docs PR (`DOCS-01`, `DOCS-06`).

---

## `L5-WP-11` — Candidate-Verified Architecture, Router, Incremental & `suntory-theme` Integration `[PROVISIONAL]`

> **EXPLICITLY `PROVISIONAL`**: Blocked on Round 2 `W3 B2-W3-QPKG-QUAL`, `W4 C3-ROUTERS`, `W5 OD10/PERF/SP07-INCR`, `W6`, `W7`, and separate GH `#15` Owner rulings (`ICR-OD-10`, `ICR-OD-08`, `Perf Budget`, `GATE-AUTH-L5`). **Do NOT start coding in Wave 1A/1B.**

- **Stable ID**: `L5-WP-11` **`[PROVISIONAL]`**
- **Exact `dev` Source Paths (Projected Interface Surface)**:
  - `package.json` (`name: "suntory-theme"`, remove `"private": true` only at release packaging PR, clean `exports`, `files` whitelist, remove `only-allow pnpm` `#18` & conditional `--force` removal `ICR-OD-08`)
  - `astro.config.mjs` (thin consumer wrapper or theme integration entry, parameterize `base`, conditional `swup()` vs Astro `ClientRouter` vs MPA `ICR-OD-10`)
  - `src/utils/layout-init.ts`, `src/utils/swup-transitions.ts`, `src/layouts/Layout.astro` (router lifecycle adapter per `ICR-OD-10`)
  - New/evolved package modules adopting qualified `W2–W3 poc.7/poc.8` / `W6B poc.9` patterns: YAML config loader (`suntory.config.yaml` + `suntory-theme:public` projection `OD-01`), top-level `content/<locale>/` collections + six-tuple identity (`ICR-OD-02/12/17`), Page Bundle attachment containment copy (`ICR-OD-05`), `data/taxonomies.yaml` + static `/categories/` & `/tags/` (`ICR-OD-06`), `urn:post:<declaredId>:<locale>` feeds (`ICR-OD-09` + `BLK-02=A`), full-corpus `llms.txt`/`llms-full.txt`/`.md` mirrors (`R7`), optional `suntory-theme init` CLI (`#23`), and `SP-11` CI performance budget checks
- **Single-Writer Scope**: Sequenced cleanly in Stage-2 / Wave-1C after `WP-01..WP-10` complete and all Round 2 Owner rulings freeze. (In Stage 2 itself, split further into disjoint sub-PRs: `config/schema`, `content-tree/attachments`, `i18n/taxonomies`, `feeds/llms`, `router-adapter`, `npm-packaging`.)
- **Dependencies**: `L5-WP-01..L5-WP-10` + Round 2 `W3 Q-PKG`, `W4–W7`, `ICR-OD-08`, `ICR-OD-10`, `Performance_Budget`, `GATE-AUTH-L5`.
- **Interface Boundaries**: Consumes the `suntory-theme` contract in `02-draft-implementation-plan.md` §4 (`content/`, `suntory.config.yaml`, `suntory-theme:public`, `exports`); preserves all Wave 1A/1B security scanners (`env-boundary.ts`, `config-module-boundary.ts`, `safe-path.ts`, `serializeJsonLd()`).
- **Exclusions**: Do NOT re-introduce any `REMOVE` feature (`F-34/48/50/60..63/70`), do NOT expose `virtual:server-config`, do NOT graft unverified PoC commits (`poc.5`/`poc.6`), do NOT implement `#41`/`#42`/`#31`/`#32`/`#47` or `AUTH-07`.
- **TDD RED → GREEN Test Cases (`[PROVISIONAL]` Targets)**:
  1. **Router (`ICR-OD-10`)**: Clean load + in-app navigation across 10 hops asserts 0 leaked document listeners, restored/reset scroll position, intact theme `--hue`/`dark` state, working TOC/Pagefind/CodeGroup (`CodeGroupManager.spec.ts` green).
  2. **Incremental (`ICR-OD-08`)**: Two-run cold/warm determinism + mutated dependency (post edit/delete, related set change, `private: true` flip) produces identical HTML output to clean full build with 0 stale residue (`SEC-R11-14d`).
  3. **Package & Consumer (`#5`, `#16`–`#24`)**: Install packed `suntory-theme-*.tgz` in clean temp dir via BOTH `npm install` and `pnpm add`; run `astro build` with `BASE_URL=/docs/`, multi-locale `content/`, synthetic legacy `password:` fail-closed diagnostic (`OUT-0488`), and package upgrade preserving user `content/`/`suntory.config.yaml` byte-hashes (`G-P11-42`).
  4. **Perf Budget (`SP-11`)**: Measure cold/warm build duration, peak RSS, `dist/` & JS/CSS bytes, lab CWV, and assert 0 external requests; enforce Owner-frozen caps once `GATE-OWNER-PERF-BUDGET-FREEZE` passes.
- **Negative Controls**: Importing `virtual:server-config` or non-public `import.meta.env` in client fails build (`OD-01`); missing `declaredId` fails Feed URN validation (`BLK-02=A`); path traversal in bundle attachments fails closed (`ICR-OD-05`); tarball audit fails if dev fixtures, `docs/`, `poc/`, or `.env*` enter `.tgz`.
- **CI Checks**: Full `#53` + `#24` consumer `npm` & `pnpm` acceptance + package-manifest dependency audit + qualified `Q-SP` v3 security suite + `SP-11` budget check.
- **Independent QA Criteria**: Cross-provider independent review verifying single frozen package digest across all `#24` §A–§J checks, clean consumer tarball verification, and `#9` paired doc parity.
- **Expected PR Deliverable**: Sequenced Stage-2 PR series concluding at `#24` Clean Consumer Acceptance Gate before `#8` Release sign-off.
