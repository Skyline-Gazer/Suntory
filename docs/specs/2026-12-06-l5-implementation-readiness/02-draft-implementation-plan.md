# L5 Draft Implementation PLAN — Suntory (`suntory-theme`)

> **Status**: `DRAFT_IMPLEMENTATION_PLAN` (Workstream I · `OD-45`) — No product implementation on `dev`/`main` may start until Round 2 `W7` completes, `GATE-OWNER-ICR-OD-08/10`, `Perf Budget`, `#6` assets, and `GATE-AUTH-L5` / SPEC Freeze (`Gate B`) are explicitly approved on GH `#15`.
> **Product Baseline**: `origin/dev` @ `4b9519372c18311b7a09ed38feff980aeff5d714`.

---

## 1. Execution Sequence Overview

| Phase | Gate / Prerequisite | Deliverable Scope | Paired Docs (`#9`) |
| --- | --- | --- | --- |
| **`L5-0`** Freeze & Baseline | `W7` PASS + Owner rulings (`ICR-OD-08/10`, `Perf Budget`, `F-55` shape, `#6` assets) + `GATE-AUTH-L5` | Freeze `01-draft-product-spec.md` (`Gate B`), lock `Q-FIXTURE` & `Q-SP` v3 regression suite against `dev` | Docs alignment baseline check (`B1`–`B4`, `E7`–`E9`) |
| **`L5-1`** Cleanup, Trim & Hardening on `dev` | `L5-0` | Execute Stage-1 parallel hardening/optional/base/asset/E2E PRs + ordered 4-PR Product Trim (`#3`); every PR passes `astro check`, `biome ci`, `pnpm build`, `test:security`, `check:links` | Paired `Skyline-Gazer/Firefly-Docs` trim/default PRs (`DOCS-01`, `DOCS-02`, `DOCS-08`) |
| **`L5-2`** Architecture & Upstream Adoption | `L5-1` + `W3 Q-PKG` / `W6B` | Port qualified `suntory-theme` YAML/content-root/identity/attachments/multilingual/R7/R8 core + adopted `#4` upstream candidates + `[PROVISIONAL]` `ICR-OD-10` router & `ICR-OD-08` build cache | Update `content/`, `i18n`, YAML schema, feed/LLM export, and migration docs (`DOCS-03..06`) |
| **`L5-3`** Consumer, E2E, Asset & Release Gate | `L5-2` | Pass `#24` real-consumer `npm`+`pnpm` §A–§J matrix, `#53` CI/E2E/a11y/zero-burden suite, `[PROVISIONAL]` `SP-11` budget gate, `#6` tarball provenance check, `#9` final doc parity (`DOCS-07`) -> apply for `#8` Release | Final `#9` version/SHA parity PR on `Skyline-Gazer/Firefly-Docs` |

---

## 2. Product Trim Plan (`#3`) — Actual `origin/dev` Paths

### 2.1 Removal Matrix (8 `REMOVE` Features + Shared Protections)

Every removal deletes ONLY exclusive surface area, protects shared dependencies (`SD-01..SD-05`), enforces fail-closed legacy handling, and preserves non-disclosure negative regressions (`P2-NEW-OD-05`).

| Feature | Exact `origin/dev` Files to Delete | Shared Files to Refactor Cleanly | Fail-Closed Legacy & Shared Protection |
| --- | --- | --- | --- |
| **`F-50`** Gallery & Encrypted Albums | `src/pages/gallery/index.astro`, `src/pages/gallery/[album].astro`, `src/components/pages/gallery/{AlbumCard.astro,PhotoCard.astro}`, `src/config/galleryConfig.ts`, `src/types/galleryConfig.ts`, `src/utils/gallery-utils.ts`, `src/styles/pages/gallery-album.css`, `public/gallery/**` (`firefly-2026/*`, `encrypted-test/*`) | `astro.config.mjs` (drop `galleryConfig`, gallery sitemap/album filter), `src/config/index.ts`, `src/types/config.ts`, `src/types/siteConfig.ts`, `src/config/{siteConfig.ts,navBarConfig.ts}`, `src/pages/llms.txt.ts`, `src/utils/navbar-i18n.ts`, `src/i18n/{i18nKey.ts,languages/*.ts}`, `src/constants/lqips.json` (regen via `pnpm lqips`) | **Protect `SD-03` (`sharp` / `astro:assets`) and `SD-05` (`FancyboxManager.astro` / `@fancyapps/ui` for `F-65` article lightbox)**; quarantine/reject any user `public/gallery/` dir in consumer upgrade (`P2-NEW-OD-02`, `SEC-R11-13/15`) |
| **`F-48` + `F-70`** Dynamics / Memos + `/api/dynamic.json` | `src/pages/dynamic/{index.astro,comments.astro}`, `src/pages/api/dynamic.json.ts`, `src/components/pages/dynamic/**` (7 files), `src/components/widget/{Dynamic.astro,DynamicSidebar.svelte}`, `src/config/dynamicConfig.ts`, `src/types/dynamicConfig.ts`, `src/utils/{dynamic-utils.ts,memos-adapter.ts}`, `src/content/dynamic/**`, `src/styles/pages/{dynamic.css,dynamic-comments.css}`, `scripts/new-dynamic.js` | `package.json` (**retire `marked` `SD-01`** & `new-dynamic`/`new-d` scripts; run `pnpm install` lock update), `src/content.config.ts` (drop `dynamicCollection`), `src/config/index.ts`, `src/types/{config.ts,sidebarConfig.ts,siteConfig.ts}`, `src/config/{siteConfig.ts,sidebarConfig.ts,navBarConfig.ts}`, `src/components/layout/SideBar.astro`, `astro.config.mjs`, `src/pages/llms.txt.ts`, `src/utils/{navbar-i18n.ts,swup-transitions.ts,scroll-utils.ts,date-utils.ts}` (`formatDynamicDate`), `src/i18n/{i18nKey.ts,languages/*.ts}` | **Protect `SD-02` (`sanitize-html` in `src/utils/feed-utils.ts`)** and **`F-82` (`src/pages/api/allPostMeta.json.ts`)**; verify `SEC-R11-06` regression absence (`dynamic/` and `/api/dynamic.json` return 404) |
| **`F-60`** Sakura Effect | `src/components/features/SakuraEffect.astro`, `src/workers/sakura.worker.ts`, `src/types/{effectsConfig.ts,sakura-worker.ts}`, `src/config/effectsConfig.ts`, `public/assets/images/effects/sakura.png` | `src/layouts/Layout.astro`, `src/config/{index.ts,displaySettingsConfig.ts}`, `src/types/{config.ts,displaySettingsConfig.ts}`, `src/components/controls/DisplaySettingsIntegrated.svelte`, `src/utils/{display-settings-utils.ts,setting-utils.ts}`, `src/styles/immersive-reading.css` (`#canvas_sakura`), `src/global.d.ts`, `src/i18n/{i18nKey.ts,languages/*.ts}` | **Protect `F-25` (`backgroundWallpaper`), `F-66` (`transition.css`), global `prefers-reduced-motion`, `Layout.astro` theme replay** |
| **`F-61` + `F-62`** Live2D & Spine Widgets | `src/components/features/{Live2DWidget.astro,SpineModel.astro}`, `src/components/widget/SpineModel.astro`, `src/components/common/PioMessageBox.astro`, `src/config/pioConfig.ts`, `src/types/pioConfig.ts`, `scripts/prune-pio-assets.ts` | `package.json` (**retire `l2d-widget` `SD-04`** & `prune-pio-assets.ts` build step), `src/layouts/MainGridLayout.astro`, `src/config/index.ts`, `src/types/config.ts`, `src/styles/immersive-reading.css` (`#l2d-widget-container`, `#spine-model-container`), `docs/asset-provenance.md` (record removal) | Keep MIT/upstream attribution (`F-80`), verify zero CDN/model fetches and zero `pio` assets in `dist/` or tarball |
| **`F-63`** Music Player | `src/components/features/{MusicManager.astro,MusicPlayer.astro,MusicPlayerView.astro,FloatingLyrics.astro}`, `src/components/widget/Music.astro`, `src/config/musicConfig.ts`, `src/types/musicConfig.ts` | `src/layouts/Layout.astro`, `src/components/layout/{Navbar.astro,SideBar.astro}`, `src/config/{index.ts,sidebarConfig.ts}`, `src/types/{config.ts,sidebarConfig.ts}`, `src/global.d.ts`, `src/i18n/{i18nKey.ts,languages/*.ts}`, `src/styles/navbar.css` | Verify zero Meting requests & zero random DOM IDs in build HTML (`SP-07`); keep `SEC-R11-07` SRI/pin obligation active on `F-71` |
| **`F-34`** Article Encryption | `src/utils/crypto-utils.ts`, `src/components/features/{EncryptedContent.astro,EncryptedPost.astro}`, `src/content/posts/encrypted-demo.md` | `src/content.config.ts`, `scripts/quarantine-bad-posts.mjs`, `src/pages/posts/[...slug].astro`, `src/pages/llms.txt.ts`, `src/pages/og/[...slug].ts`, `src/pages/api/allPostMeta.json.ts`, `src/utils/{content-utils.ts,feed-utils.ts,content-overflow-utils.ts,immersive-reading-utils.ts}`, `src/components/layout/{PostCard.astro,PostMeta.astro,PostPage.astro}`, `src/components/misc/RecommendedPost.astro`, `src/components/controls/{FloatingControls.astro,FloatingTOC.astro,ImmersiveTOC.astro}`, `src/components/widget/SidebarTOC.astro`, `src/plugins/remark-wiki-link.js`, `src/layouts/MainGridLayout.astro`, `astro.config.mjs` (replace `hideEncryptedFromSitemap` with canonical visibility predicate), `src/components/features/EncryptedSurfaces.spec.ts` -> `PublicationSurfaces.spec.ts` | **Fail-closed guard (`P2-NEW-OD-01`, `SEC-R11-01/03/14b/14c`)**: reject/quarantine legacy `password:` or `encrypted:` entries with explicit path diagnostic; never strip `password` silently or auto-publish; retain `draft`/`private`/`noindex`/`unlisted` predicates |

### 2.2 Optional Retain Matrix (15 `OPTIONAL` Features — Default OFF, Zero Burden)

| Feature | Exact `origin/dev` Config / Files | Required Default State & Hardening |
| --- | --- | --- |
| `F-05`, `F-06`, `F-26` | `src/config/displaySettingsConfig.ts`, `DisplaySettingsIntegrated.svelte`, `Layout.astro`, `Navbar.astro` | Keep `enable: false`; ensure disabled state injects **zero** `DisplaySettings` Svelte JS, zero DOM controls, zero `localStorage` keys (preserve static `theme`/`hue` init for `F-02`/`F-79`) |
| `F-17` | `src/config/sidebarConfig.ts`, `src/config/announcementConfig.ts`, `src/components/widget/Announcement.astro` | Set `announcement` widget `enable: false` on left/mobileBottom; clear demo body in `announcementConfig.ts` |
| `F-19` | `src/config/sidebarConfig.ts`, `src/components/widget/SiteStats.astro`, `src/components/widget/SiteInfo.astro` | Set `stats` (and optional stats telemetry) `enable: false`; execute `TRIM-TODO-03` before enabling so stats stay isolated from article HTML & cache keys |
| `F-20` | `src/config/sidebarConfig.ts`, `src/components/widget/Calendar.astro`, `src/pages/api/allPostMeta.json.ts` | Set `calendar` widget `enable: false`; escape `post.title` DOM insertion (`SEC-R11-05b`); retain `allPostMeta.json` for `F-82` (`KEEP`) |
| `F-24`, `F-25` | `src/config/backgroundWallpaper.ts`, `src/components/features/{WavesEffect.astro,BackgroundPlayer.astro}`, `src/styles/waves.css` | Set `carousel.enable: false`, `waves.enable.{desktop,mobile}: false`, `gradient.enable.{desktop,mobile}: false`, `playerEnable: false`; strip upstream video URL & demo social links; honor `prefers-reduced-motion` (`TRIM-TODO-04`) |
| `F-37` | `src/config/siteConfig.ts`, `src/components/controls/{FloatingControls.astro,ImmersiveReading.astro,ImmersiveTOC.astro}` | Change `siteConfig.post.immersiveReading.enable` from `true` -> **`false`** |
| `F-40` | `src/config/plantumlConfig.ts`, `src/plugins/{remark-plantuml.js,rehype-plantuml.mjs,plantuml-*.js}` | Change `plantumlConfig.enable` from `true` -> **`false`**, remove `"https://www.plantuml.com/plantuml"` default, reject external server URLs unless local-only renderer (`TRIM-TODO-01`) is approved |
| `F-52` | `src/config/siteConfig.ts`, `src/config/booknavConfig.ts`, `src/pages/booknav.astro`, `src/pages/llms.txt.ts` | Change `siteConfig.pages.booknav` from `true` -> **`false`**; emit 404 (not meta-refresh redirect) and exclude from sitemap/llms when disabled (`TRIM-TODO-05`) |
| `F-55` | `src/config/siteConfig.ts`, `src/pages/vndb.astro`, `scripts/generate-vndb-covers.ts`, `scripts/lib/safe-path.ts` | Keep `pages.vndb: false`, `downloadCovers: false`, scrub demo `userId: "u358128"`; retain verified `SEC-R11-02` containment tests (`security-regressions.test.mjs`); activation morphology (`SITE_CONFIG` vs `CONTENT_DRIVEN`) stays `OPEN` under `P2-NEW-OD-04` |
| `F-59` | `src/config/siteConfig.ts`, `src/config/sponsorConfig.ts`, `src/pages/sponsor.astro` | Change `siteConfig.pages.sponsor` from `true` -> **`false`** and `showButtonInPost: false`; clear demo sponsors/avatars (`TRIM-TODO-06`) |
| `F-66` | `src/styles/transition.css`, `src/layouts/Layout.astro`, `src/config/siteConfig.ts` | Gate `onload-animation` / interaction transitions cleanly behind `siteConfig` toggle defaulting `false`; always preserve `prefers-reduced-motion` |
| `F-71` | `src/config/analyticsConfig.ts`, `src/layouts/Layout.astro`, `src/components/analytics/*.astro` | Keep all IDs empty (`""`), clear default cloud URLs or guard behind explicit opt-in; require SRI/version pinning (`SEC-R11-07`) when enabled |

*(Note on `KEEP` demo defaults: scrub `bilibili.uid`, `bangumi.userId`, `mal.username`, and remove hardcoded `mal.clientId` `SEC-R11-08d` from `src/config/siteConfig.ts`; replace with env/`astro:env` bindings. Also note `F-44` Comments (`KEEP`) remains `type: "none"` in `src/config/commentConfig.ts` with zero DOM/network output when `"none"`.)*

---

## 3. Upstream Adoption Order (`#4` — `38 Candidates + 12 Targeted Verifications`)

All upstream items in `adoption-candidates-p4.tsv` MUST enter via **behavior-anchored porting** against trimmed `dev` (never blind diffs and never re-importing trimmed `F-34/48/50/60..63/70` surfaces). Upstream `#649` (music UI desync) is retired `REMOVED_WITH_F-63`.

1. **Wave U1 — Shared Infra & Build Hygiene (`SHARED_FOUNDATION` / Dependencies)**:
   - Adopt `#739` (`minimumReleaseAgeExclude` `@mermanjs` pin parity check), `#734` (dependency patch/minor audit vs `dev` `#65`), `#384` (Vite Node externalization), `#747` (stabilize build assets & remove redundant `render(entry)` calls — notice `origin/dev:src/pages/posts/[...slug].astro:3254-3256` calls `await render(entry)` twice!).
2. **Wave U2 — Security, Config, Markdown & Remote-Data Fixes**:
   - Port `#745` (YAML quoting in `scripts/new-post.js` + markdown/feed escaping), `#741` (pagination bogus toggles, whitespace tags, typed booleans, category sentinel collision), `#744` (build-time fail degradation & error handling for kept `F-53..56` media collections alongside `TRIM-TODO-02`), `#379` & `#380` (`pubDate` alias & timezone-aware scheduled future-date filtering per `ICR-OD-03`), `#742` (Pagefind event target + request rejection; listener lifecycle deferred behind `[PROVISIONAL]` `ICR-OD-10` if router changes).
3. **Wave U3 — Core A11y, Layout, CI, i18n & Kept-Page Enhancements**:
   - Verify/adopt `#743` (`SHARED_FOUNDATION` menu focus trap & nav active semantics), `#736` (tablet dual-sidebar right-widget loss in `grid-layout-utils.ts` / `SideBar.astro`), `#740` & `#732` (CI `pnpm build` + test entrypoint + dedicated code-group fixture), `#746` (localize remaining hardcoded UI copy), `#650` (iOS Safari dark link color), `#390` (PostCard updated date), `#343` (chevron icon rendering), `#362`/`#360` (mobile home banner gap), `#423` (navbar URL icons), `#345..#348` (comment background fixes for kept `F-44`).
4. **Wave U4 — Optional-Gated & Split/Conditional Upstream Items**:
   - Split `#640`/`#641`: retain Archive timeline improvements (`KEEP`), evaluate WebGL dynamic wallpaper strictly as `OPTIONAL` default OFF (`cost_verification` gate).
   - Gate `#435` (51LA widget, `OPTIONAL` off), `#498` (DisplaySettings slider, `F-05 OPTIONAL`), `#473` (progressive image loading toggle), `#460`/`#527` (dark circular ripple & P3RE intro gated under `F-66 OPTIONAL` + `prefers-reduced-motion`), `#626` (sponsor markdown gated `F-59 OPTIONAL`), `#652` (profile link style), `#659`/`#705` (friends screenshot / optional friend-circle RSS strictly opt-in default OFF with timeout/containment), and isolate `#166` (Typst support) behind standalone dependency/supply-chain review (never auto-bundled in Stage 1).
5. **Parallel Targeted Verification Queue (12 Items, `upstream-targeted-verification.tsv`)**:
   - Execute behavior reproduction tests on `dev` for `#654` (local multi-weight fonts), `#615` (client-navigation font blur), `#581` (sidebar widget load logic), `#471` (`pnpm build` vs `preview` CSS loss), `#378` (Cloudflare image optimization), `#208` (sidebar navigation jitter), `#131` (display settings), `#91` (RSS copy button), `#77` (banner zoom scaling), PR `#393` (`siteConfig.ts`), and PR `#25` (Vercel build); log exact `ADOPT / ALREADY_EQUIVALENT / EXCLUDE` evidence before L5-2 integration.
   - Cross-check remaining `FF-1..FF-46` / `F-1..F-126` historical clusters (e.g., `F-20`, `F-53`, `F-67`, `F-88`, `F-90`, `F-91`) against `origin/dev` to avoid silent regressions.

---

## 4. Single `suntory-theme` Package Boundaries (`#5`, `#16`–`#24`)

Once `L5-2` transitions `dev` from standalone app template to the single npm package `suntory-theme`, repository ownership splits strictly across package vs consumer starter:

| Domain | Consumer Site Owns (Never Overwritten by Theme Upgrade `#19`) | `suntory-theme` Package Owns (`files` Whitelist `#22`) |
| --- | --- | --- |
| **Config & Schemas** | `suntory.config.yaml` (YAML 1.2, `#20`), optional `data/taxonomies.yaml`, `data/friends.yaml`, `astro.config.mjs` (thin wrapper importing `suntoryTheme()`), `src/content.config.ts` (re-exporting/extending theme `collections`), platform secrets via env/`astro:env` (`OD-01`) | `index.mjs` + `index.d.ts` (Astro integration `[PROVISIONAL]` detail from `W2–W3`), `schemas/suntory.config.schema.json`, strict Zod schemas (`ICR-OD-04`/`13`), default-deny `suntory-theme:public` module projection (`OD-01`), `OUT-0488` removed-key diagnostic (`G-P11-42`) |
| **Content & Media** | Top-level `content/<locale>/{posts,pages,projects}/**` (`ICR-OD-12`), leaf bundle images/attachments (`ICR-OD-05` Option A copied to `/posts/<id>/<file>`), site-owned `public/` favicons & static files | Target package `src/collections.{js,d.ts}`, content-tree & attachment containment walkers (`safe-path`), `src/pages/**` routes injected or routed relative to site `root` without `process.cwd()` theme lookups (`#5`) |
| **UI, Pipeline & CLI** | Optional custom page/slot usage only (no shadow file overrides) | `exports`: `.`, `./collections`, `./config`, `./public`, `./MainGridLayout.astro`, `./Footer.astro`, `./styles/*`, `./bin/cli.mjs` (`npx suntory-theme init` / `check` optional only, `#23`, `ICR-OD-14`) |

- **Contracts `#16`–`#24` Enforcement**:
  - `#16`: Aggregated fail-closed content diagnostics (missing root errors unless `allowEmptyContent`, empty root warns, duplicate `storageId`/route/URL errors, missing bundle asset errors, legacy `password:` errors with exact file paths).
  - `#17`: Remove hardcoded `base: "/"` (`origin/dev:astro.config.mjs:1036`), `/_astro/fonts/` root assumption (`scripts/subset-fonts.ts`), and root-locked `robots.txt`/`feeds`/`Pagefind`; route everything through `import.meta.env.BASE_URL` & `url()`.
  - `#18`: Remove `preinstall: npx only-allow pnpm` (`origin/dev:package.json:27`) or gate dev-repo-only tooling cleanly outside published `suntory-theme` so both `npm` and `pnpm` consumers install, build, and upgrade cleanly; remove `"private": true` ONLY on the published `suntory-theme` manifest alongside adding/passing a runtime/peer package-manifest dependency check.
  - `#19` / `#20` / `#21`: Document semver guarantees, Firefly & Hugo field/URL redirect mapping, explicit `engines` (`node >=22.23.4`, Node 22/24 CI), Astro 7 peer/runtime compatibility matrix, and non-destructive upgrade tests proving byte-identical preservation of site `content/`, `public/`, and `suntory.config.yaml`.
  - `#22`: Zero `virtual:server-config`, zero private `.env*` leaks (`.gitignore` `.env.*`), `config-module-boundary.ts` + `env-boundary.ts` executed against built consumer graphs.
  - `#24`: Clean consumer workspace test suite (§A–§J: `npm` + `pnpm` installs, clean build, subpath `BASE_URL`, multilingual locales, disabled optional zero-requests, security negative controls, upgrade/rollback hash preservation) before `#8` release.

---

## 5. Asset Licensing (`#6`) & Paired Documentation (`#9`)

### 5.1 Asset Provenance & Distribution Gate (`#6`)

Per verified `origin/dev:docs/asset-provenance.md`:
1. **Eliminated automatically by `#3` Trim (`L5-1`)**: `public/assets/images/effects/sakura.png` (44 KiB, `F-60`) and `public/gallery/firefly-2026/*` (~300 KiB + `urls.txt`, `F-50`) + `public/gallery/encrypted-test/urls.txt` (`F-50`) are deleted from `dev` and excluded from `dist/` and npm tarball.
2. **Remaining Unverified Assets Blocking Release (`#6`, `P2-NEW-OD-03`)**:
   - `src/assets/images/DesktopWallpaper/d1.avif`..`d6.avif` + `MobileWallpaper/m1.avif`..`m6.avif` (~1.0 MB)
   - `src/assets/images/avatar.avif` (29 KiB)
   - Audit external/placeholder personal URLs in configs (`sponsorConfig.ts` `weavatar.com` avatar, `backgroundWallpaper.ts` `bed.twoleaf.cn` video, demo blog post assets) and demo strings.
3. **Action**: Replace with Owner-approved CC0/MIT/self-authored neutral default assets (and update `src/assets/images/logo/*`, `public/favicon/*`, `docs/images/*` if needed, preserving MIT/BSD-3/OFL-1.1 notices in `docs/asset-provenance.md` and `LICENSE`/`NOTICE`). Never rewrite git history; enforce CI `files` tarball & `dist/` asset-provenance allowlist check.

### 5.2 Paired Documentation Plan (`#9` on `Skyline-Gazer/Firefly-Docs`)

Every approved `dev` batch touching user features, defaults, schemas, routes, or CLI MUST open a paired PR against `Skyline-Gazer/Firefly-Docs` (tracking exact product PR & commit SHA):
- **`DOCS-01` & `DOCS-08`**: Remove guides, nav presets, screenshots, and config references for all 8 removed features (`F-34`, `F-48`, `F-50`, `F-60..63`, `F-70`); keep baseline evidence mapping for 37 registered default/key drifts, `E1`–`E3`, `E7`–`E9`, `B1` (`14 MISSING_FROM_DOCS`), `B2` (`23 MISMATCH`), `B3` (`37 default drifts`), and `B4` (`3 schema key gaps`).
- **`DOCS-02`**: Sync changes across **all supported documentation locales** (not `zh_CN` alone) and preserve MIT + Fuwari/Firefly attributions.
- **`DOCS-03` & `DOCS-04`**: Document R7 (`llms.txt`, `llms-full.txt`, per-page `.md` mirrors, locale scoping) and R8 (multilingual sitemap, canonical/hreflang, Feed URN `urn:post:<declaredId>:<locale>`, robots `/_astro/` rule, GSC/Bing submission without ranking guarantees).
- **`DOCS-05`, `DOCS-06` & `DOCS-07`**: Document author/consumer lifecycle (`suntory.config.yaml`, `content/`, Page Bundles, `init`/`check`, local preview trust zone `OD-07`, author raw HTML trust `SEC-R11-T1`, privacy/analytics SRI `SEC-R11-07`), Firefly/Hugo -> Suntory schema & redirect migration (`#20`), plus fail-closed legacy encryption/gallery behavior (`#19`, `SEC-R11-14b/14c`); enforce `#7`/`#8` doc-to-product SHA parity and `pnpm check:links` across both repos.

---

## 6. Product CI & E2E Acceptance (`#53`)

Evolve `origin/dev:.github/workflows/build.yml`, `.github/workflows/biome.yml`, `playwright.config.ts`, and `scripts/security-regressions.test.mjs`:

1. **Static & Security Gate Job (`check` + `quality`)**:
   - `biome ci ./src ./scripts --reporter=github` (read-only lint/format check)
   - `pnpm astro check` (0 errors on Node 22 & 24) + `pnpm type-check` (`tsc --noEmit --isolatedDeclarations` verifying only the documented `TS9013` filter)
   - `pnpm check:links` + `pnpm test:links` + expanded `pnpm test:security` covering `SEC-R11-02/04` (safe paths + YAML quoting), `OD-01` (`env-boundary.ts` & `config-module-boundary.ts`), `SEC-R11-05a/5b/5c` (JSON-LD `</script>`, Calendar DOM, TOC HTML escaping), `SEC-R11-08e` (`.gitignore` `.env.*`), `SEC-R11-10a/10b` (OG/font path containment), `SEC-R11-12/16` (package `private` until explicit release pkg + qualified scanner self-tests), and adding a package-manifest dependency check once packaged.
2. **Single-Build & Reused Playwright Acceptance Job (`build` + `e2e`)**:
   - Execute one clean `pnpm build` (reused across all Playwright tests via `playwright.config.ts` `pnpm preview` server).
   - **Retain Existing `CodeGroupManager.spec.ts`**: Keep all 7 existing assertions (keyboard tabs, rich panels, emoji/npm2yarn tabs, persistence, vertical 390px layout, no-JS & print visibility, light/dark `--primary`, RTL arrows); abstract its `window.swup` check behind `[PROVISIONAL: ICR-OD-10 router adapter]`.
   - **Migrate `EncryptedSurfaces.spec.ts` -> `PublicationSurfaces.spec.ts`**: Retire legacy `encrypted-demo` decrypt and `/gallery/firefly-2026/` expectations; assert **zero leakage** of `draft: true` and `private: true` (0 built HTML/sitemap/RSS/Atom/llms/allPostMeta/Pagefind/OG hits), `noindex` (`noindex, noarchive` + excluded from discovery), **404** on removed routes (`/dynamic/`, `/gallery/`, `/api/dynamic.json`, disabled optional routes), and fail-closed rejection on synthetic legacy `password:` / `public/gallery/` fixtures (`P2-NEW-OD-01/02/05`).
   - **Add Core Product Acceptance Specs**:
     - `CoreJourneys.spec.ts`: Home -> pagination -> post -> `/archive/` -> `/categories/` -> `/tags/` -> `/about/` -> `/404/`, Pagefind multilingual search, KaTeX/Mermaid/Fancybox article rendering, `[PROVISIONAL: ICR-OD-10]` navigation/scroll/theme persistence checks;
     - `DisabledBurden.spec.ts`: With all 15 `OPTIONAL` defaults OFF and `F-44`=`"none"`, assert **0 external HTTP requests**, **0 `localStorage` writes on load** (outside optional panel disabled), **0 `<canvas#canvas_sakura>`, `#l2d-widget-container`, `#spine-model-container`, music audio elements**;
     - `Accessibility.spec.ts`: Desktop + mobile (`390x844`) light/dark keyboard focus, skip/landmarks, contrast & `prefers-reduced-motion` checks (`await` `--mc-primary`/`--hue` theme init & `onload-animation` stability);
     - **CI Matrix & Subpath Build**: Include subpath `BASE_URL=/blog/` verification (`#17`), clean `npm` + `pnpm` tarball consumer smoke check (`#18`, `#24`), and `[PROVISIONAL]` telemetry-only CWV/bundle measurement (`SP-11`) until `Perf Budget` freezes.
