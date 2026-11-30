# R10 Frontend Runtime Audit — Suntory baseline worktree @ 923da07e (VERIFIED_STATIC)

Conducted by read-only scout against `/tmp/r10-src` (detached checkout at `923da07e`, product baseline pinned by Project #19 / issue #3). Paths below are relative to that worktree. `VS` = VERIFIED_STATIC (code read), `IN` = INFERRED. Runtime confirmation of the leak classes is in `poc/results/` of this evidence pack.

## 1. Swup integration

**Creation site** — no theme-side init file. Swup is instantiated by `@swup/astro`'s injected `page` script: `src/integration/index.ts:711` (`swup({ ...swupOptions, ...swupForwardOptions })`), integration wiring `src/config/integrationsConfig.ts:85-102`, options object `src/config/integrationsConfig.ts:86-102`. VS

Options (VS, `src/config/integrationsConfig.ts:86-102`):
- `theme:false` (86) → no fade/slide theme plugin; `animationClass:"transition-swup-"` (88) → core `animationSelector [class*="transition-swup-"]` (`node_modules/@swup/astro/src/script.ts:64`).
- `containers:["main","#toc"]` (89); `ignore:['a[href="#"]']` (87); `smoothScrolling:true` (90); `cache:true` (91); `preload:true` (92) → hover-preload only (`script.ts:52-60`); `accessibility:true` (93); `updateHead:{awaitAssets:false, persistTags:"link[rel=stylesheet]:not([data-swup-optional]), style:not([data-swup-optional])"}` (94-100); `updateBodyClass:false` (101); `globalInstance:true` (102) → `window.swup` (`script.ts:174`).
- `loadOnIdle` default `true` (`script.ts:15,177`): Swup boots on `window load` + `requestIdleCallback` → **client-side nav is unavailable until idle**. VS

Dead config: `src/config/integrationsConfig.ts:116-119` passes `animateHistoryBrowsing` + `skipPopStateHandling`, but `buildInitScript` only destructures known `Options` keys (`node_modules/@swup/astro/src/script.ts:5-27`) and never emits them → both silently dropped, as the file's own comment states (VS). `skipPopStateHandling` is a real Swup 4 option (`node_modules/.pnpm/swup@4.10.0/node_modules/swup/src/Swup.ts:55,77,335`) and is instead patched at runtime by `src/utils/list-history.ts:88-97`. VS

Plugins in effect (VS, `script.ts:88-100` + `pnpm-lock.yaml:8959-8977`):

| plugin | version | enabled by |
|---|---|---|
| a11y | 5.2.1 | `accessibility:true` (:93) |
| head | 2.3.1 | `updateHead` (:94) |
| preload | 3.2.12 | `preload:true` (:92) |
| scroll | **3.3.2** (bundled dep) | `smoothScrolling:true` (:90) |
| scripts | 2.1.0 | `reloadScripts` default true (`script.ts:21,99`) |
| body-class / debug / forms / fragments / morph / parallel / progress / route-name / themes | installed, disabled | — |

Versions: `@swup/astro ^1.8.0` (`package.json:85`, resolved 1.8.0 `pnpm-lock.yaml:80-82`); `@swup/scroll-plugin 4.0.0` is a **devDependency only** (`package.json:130`) used for types in `src/global.d.ts:2` — runtime scroll plugin is 3.3.2. VS

Hooks used (`window.swup.hooks.on`):
- `src/layouts/Layout.astro:341-352` (`link:click`, `visit:start`, `visit:end`, `visit:abort`, `scroll:start`, `scroll:end`), `:392` (`content:replace` → `applyStoredLayoutMode`).
- `src/components/organisms/SideBar.astro:324-334` (`visit:start`, `content:replace`, `visit:end`, `visit:abort`, `scroll:start`, `scroll:end`), bound once via `window.__shironeSidebarBound` (322).
- `src/components/organisms/CategoryBar.astro:168,171` (`content:replace`).
- `src/components/organisms/FeedGuide.astro:193-194` (`page:view`, `content:replace`).
- `src/utils/fab-controller.ts:497-499` (`content:replace`, `page:view`, `visit:start`).
- `src/utils/fancybox-runtime.ts:39` (`visit:start` → cleanup).
- `src/utils/mermaid.ts:635` (`content:replace`).
- `willReplaceContent`: **not found** (no `hooks.on("willReplaceContent")` anywhere in `src/`). VS

DOM-event consumers (`swup:*` dispatched by Swup core, `node_modules/.pnpm/swup@4.10.0/node_modules/swup/src/modules/Hooks.ts:373,402,570-582`; `swup:enable` is a real lifecycle hook, `Swup.ts:211`):
`src/components/molecules/Announcement.astro:210`; `BannerStage.astro:1003,1006,1009`; `ContextMenu.svelte:184-185`; `TopAppBar.astro:167-168,231`; `comment/Giscus.astro:299-300`; `comment/Twikoo.astro:624-625`; `system/UmamiRuntime.astro:201-202`; `SiteNavigationDrawer.svelte:90`; `RouteProgress.svelte:26-34`; `src/layouts/Layout.astro:381`; `src/utils/github-cards.ts:109`; `last-updated-notice.ts:34`; `markdown-runtime.ts:150`; `markdown-table-preview.ts:19,51`; `list-history.ts:129`; `fancybox-runtime.ts:57`. VS

**#swup-container structure** (`src/layouts/MainGridLayout.astro:112-136`): `#main-content-column` > `CategoryBar` (static, outside container) + `<main id="swup-container" data-current-post-category data-current-page data-has-comments data-banner-* class="transition-swup-fade">` (114-122) > `#content-wrapper onload-animation` (124) > `<slot>` + mobile-hidden footer. Inert `#toc` fallback when the TOC widget cannot render: `:136` with rationale comment `:74-90`. Swup replaces containers with `currentEl.replaceWith(incomingEl.cloneNode(true))` (`swup/src/modules/replaceContent.ts:24-33`), so the `<table-of-contents>` custom element (`src/components/molecules/SidebarTOC.astro:39-43`, defined `:361-363`) is destroyed/re-created and re-runs `disconnectedCallback`…

## 2. Astro islands

Shell (every page, `src/layouts/*`):

| island | directive | file:line | role |
|---|---|---|---|
| Snackbar | `client:only="svelte"` | `src/layouts/Layout.astro:244` | toast host |
| Search | `client:only="svelte"` | `TopAppBar.astro:90` | pagefind UI |
| LightDarkSwitch | `client:only="svelte"` | `TopAppBar.astro:96` | theme tri-state |
| DisplaySettings | `client:only="svelte"` | `TopAppBar.astro:97` | hue/style/texture panel |
| RouteProgress | `client:load` | `MainGridLayout.astro:145` | nav progress bar |
| SiteNavigationDrawer | `client:load` | `MainGridLayout.astro:149` | mobile nav drawer |
| ContextMenu | `client:load` | `MainGridLayout.astro:154` | right-click menu (`contextMenuConfig.enable:true`, `src/config/contextMenuConfig.ts:8`) |
| FloatingActionButton ×≤4 | `client:load` | `molecules/FloatingActionButton.astro:64` | TOC/comment/home/top FABs (`FloatingControls.astro:64-140`; all 4 items `enable:true`, `src/config/fabConfig.ts:33,38,46,52`) |
| MusicSidebarClient | `client:load` | `organisms/music/MusicSidebar.astro:112` | player (`musicConfig.enable:true`, `src/config/musicConfig.ts:52`) |
| Tooltip ×N social links | `client:load` | `organisms/Profile.astro:88` | one island per profile link when >1 |
| Calendar | `client:visible` | `molecules/Calendar.astro:35` | secondary-column widget (`sidebarConfig.ts:106`) |

Page islands (all `client:visible`, inside `#swup-container`): `[...permalink].astro:337` & `posts/[...slug].astro:344` = `ArticleShare`; `albums.astro:23` AlbumSection; `anime.astro:32` AnimeSection; `archive.astro:13` ArchivePanel; `compass.astro:25` CompassSection; `devices.astro:33` DeviceSection; `friends.astro:26` FriendSection; `games.astro:41` GamesSection; `moments.astro:58` MomentSection; `projects.astro:33` ProjectSection; `skills.astro:33` SkillSection; `timeline.astro:33` TimelineSection; `albums/[id]/index.astro:100` `ProtectedAlbum client:only`, `:107` `AlbumGallery client:load`; `EncryptedContent.astro:28` `ProtectedPost client:only` (used at `[...permalink].astro:313`, `posts/[...slug].astro:320`); comments' `LoadingIndicator client:visible`…

Cost hints: default route hydrates ~8 eager islands (3 `client:load` shell + 4 FAB + music) plus profile tooltips; `client:only` emits no SSR markup, so search/theme/settings controls are invisible and un-clickable pre-JS and never render without JS (IN — Astro semantics, https://docs.astro.build/en/reference/directives-reference/). Page-section islands are viewport-gated (IN: Astro `client:visible` uses an IntersectionObserver). `src/components/organisms/BackToTop.astro:13` `client:load` is dead code — no importers found. VS

## 3. Client state & persistence

localStorage keys (all VS): `theme` (`Layout.astro:168`, `setting-utils.ts:169,174`), `hue` (`Layout.astro:188`, `setting-utils.ts:118,123`), `mc-motion` (`Layout.astro:190`, `setting-utils.ts:180,189`), `wallpaper-mode` (`Layout.astro:193`, `constants.ts:9`, `setting-utils.ts:101,106`), `texture-preset` / `texture-opacity` (`Layout.astro:200,206`; `constants.ts:13-14`; `setting-utils.ts:36,41,66,78`), `mc-style` / `mc-spec` (`theme-utils.ts:11-12,78,83,88,93`), `post-list-mode` (`PostPage.astro:101`, `layout-mode.ts:21,35,40`), `shirone:anime-layout-mode` (`AnimeSection.svelte:7,126,143`), `shirone:archive-collapsed` (`ArchivePanel.svelte:42,53,64,67`), `shirone:option-group:<syncKey>` (`option-groups.ts:5,71,80`), `shirone:music:volume` (`utils/music/const…`).

sessionStorage: `shirone:protected:v1:<scope>` (30 min TTL) + `Symbol.for("shirone.protected.sessions.v1")` memory map — `src/utils/protected-session.ts:6-11,19-29,79-84,96-101`.

Theme persistence: read pre-paint in head inline script `Layout.astro:167-213`; write via `setTheme`/`applyThemeToDocument` (`setting-utils.ts:126-171`); auto mode resolves `prefers-color-scheme` (`126-139`), and `LightDarkSwitch.svelte:20-32` follows OS changes. Language persistence: **not found** — no client language switcher and no `lang` storage key; language is build-time `siteConfig.lang` (`src/config/siteConfig.ts:30`) → `<html lang>` at `Layout.astro:118,225`. Giscus/Twikoo/Waline derive language from the same build-time value (`Giscus.astro:71`, `Twikoo.astro:15`, `Waline.astro:34-37`). VS

Custom events (dispatch → listen), all VS:

| event | dispatch | listen |
|---|---|---|
| `shirone:theme-change` | window, `setting-utils.ts:159-161` | `Giscus.astro:288` |
| `wallpaper-mode:change` | window, `setting-utils.ts:108-110` | `Layout.astro:380`, `BannerStage.astro:980` |
| `texture:change` | window, `setting-utils.ts:43-46,83-86` | **no listener found** (state is applied via dataset/CSS) |
| `layout-mode-change` | window, `DisplaySettings.svelte:203-206` | **no listener found** (comment in `layout-mode.ts:19` claims AnimeSection consumes it; `AnimeSection.svelte` has no such listener) |
| `m3e:snackbar` | window, `snackbar.ts:33` | `Snackbar.svelte:40` |
| `m3-menu-exclusive-open` | document, `menu-bus.ts:17-20` | `Menu.svelte:47`, `FABMenu.svelte:126` |
| `site-drawer:toggle` | document, `TopAppBar.astro:136` | `SiteNavigationDrawer.svelte:89` |
| `pagefindready` / `pagefindloaderror` | document, `TopAppBar.astro:197,205` | `Search.svelte:129,133` |
| `shirone:toc-synced` | document, `post-decryption.ts:91` | `fab-controller.ts:187` |
| `oddmisc-ready` | external (oddmisc) | `UmamiRuntime.astro:200` |
| `swup:*`, `swup:any` | document, swup core `Hooks.ts:578-582` | §1 list |
| `astro:before-swap`/`astro:after-swap`/`astro:page-load` | document, `@swup/astro/src/script.ts:169-172` | **no listener found** |

## 4. Listeners / observers / timers

`svelte:window` / `svelte:document` / `svelte:body`: **not found** (0 matches in `src/`). VS

Cleaned-up listeners (VS): `ContextMenu.svelte:183→187-189`; `SiteNavigationDrawer.svelte:89-91→93-95`; `RouteProgress.svelte:33-34→36-37`; `LightDarkSwitch.svelte:27,34→37-41`; `SearchBar.svelte:73→74`; `ExposedDropdownMenu.svelte:55-56→58-59`; `Select.svelte:174-175,183-184→188-192`; `Menu.svelte:47,71-72→48,76-77`; `NavigationDrawer.svelte:61→62`; `AlertDialog.svelte:96→98`; `BottomSheet.svelte:36→37`; `SheetSide.svelte:75→78`; `Snackbar.svelte:40→41`; `Tooltip.svelte:177-183→187-190`; `FABMenu.svelte:126→127`; `list-history.ts:127-129→134-137`.

Page-lifetime (registered once per full load, never removed — acceptable): `Layout.astro:296,320,372,373,380,381` + `MutationObserver` `:379`; `BannerStage.astro:980-995,1003-1009` (single-bound via `window.__shironeBannerBound` `:979`); `TopAppBar.astro:167-180` (guard `dataset.topAppBarNavBound` `:165`); `Giscus.astro:288,299-300`; `Twikoo.astro:624-625`; `Announcement.astro:205,210`; `FeedGuide.astro:199,201`; `github-cards.ts:109`; `last-updated-notice.ts:34` (guard `:28-31`); `markdown-runtime.ts:150` (guard `:145-148`); `fancybox-runtime.ts:57` (guard `:49-52`); `option-groups.ts:212-214` (guard `:210`); `mermaid.ts:643`.

**Leak risk A — `reloadScripts` re-runs inline shell scripts on every navigation.** `@swup/astro` keeps `reloadScripts:true` (`script.ts:21,99`; plugin scans the whole document, not just swapped containers: `@swup/scripts-plugin/src/index.ts:25-45,58-63`), and **no `data-swup-ignore-script` attribute exists in `src/`** (grep: 0). Consequences per client-side navigation:
- `TopAppBar.astro:231` (`document.addEventListener('swup:content:replace', bindSearchTriggers)`) — one extra permanent document listener per navigation. The element-binding itself is idempotent (`:219-222` `dataset.pagefindBound`). VS code / IN growth (confirmed +1/visit at runtime, see `poc/results/attr-growth.json`).
- `UmamiRuntime.astro:196,200-202` — 4 extra listeners (DOMContentLoaded, `oddmisc-ready`, `content:replace`, `page:view`) per navigation, plus re-scheduled stats work. VS code / IN growth.
- `Layout.astro:167-213` and `PostPage.astro:97-131` and `SiteStats.astro:141-160` re-execute; idempotent, no listeners. VS
Swup's own README warns about exactly this: "Re-run any `script` tags inside the `head` and `body` on every page view … Running scripts without destroying" (`node_modules/@swup/astro/README.md:541-546`). VS

**Leak risk B — islands inside `#swup-container` are never unmounted.** Swup swaps the container by node replacement (`replaceContent.ts:29`); no Astro island unmount path exists in the theme, and `onDestroy` only fires for Svelte's own destroy. `ArticleShare.svelte:74-88` installs a `MutationObserver` on `<html>` whose `observer.disconnect()` runs only from the `onMount` return (i.e. on destroy) → one permanent document-`class` observer per visited post (each also re-triggers poster regeneration/invalidation, `:77-86`). Same class of risk for `MermaidDiagramViewer.svelte:48-64` (`document` pointerdown/keydown via AbortController `$effect` cleanup that never runs after DOM removal). IN (mechanism), VS (code).

**Leak risk C — observers without disconnect**: `masonry.ts:128-137` (new ResizeObserver per `setupMasonry` call, no handle kept; re-armed per navigation by `layout-mode.ts:52-56` via `Layout.astro:392`); `mermaid.ts:621-627` (singleton, fine). Cleaned ones: `motion.ts:267-311` (returns disposer), `Tabs.svelte:96→103-106`, `ButtonGroup.svelte:126`, `MarkdownTableViewer.svelte:17`, `MusicSidebarClient.svelte:152-165→167-171`, `Giscus.astro:249-256` / `Twikoo.astro:598-605` (disconnect on intersect), `SidebarTOC.astro:95→347-352`, `waline-runtime.ts:151,429`, `video-facade.ts:20`, `katex-scroll.ts:39`, `DisplaySettings.svelte:124,133→145-146`. VS

Timers: bounded/cleared — `Layout.astro:331-337` (`finishTimer` cleared on `visit:start`), `SideBar.astro:350-361` (retry poll capped at 40×50 ms ≈ 2 s, self-stopping), `AlbumSection.svelte:49,77`, `MomentSection.svelte:85,126`, `Tabs.svelte:88,104`, `ArticleShare.svelte:93-104`, `Select.svelte:117,190`. Uncleaned but short-lived: `Autocomplete.svelte:118`, `Menu.svelte:38,70`, `FABMenu.svelte:117`, `SheetSide.svelte:54`, `Snackbar.svelte:26` (cleared on next show only). `setInterval`: **not found** in `src/` except the bounded `setTimeout` poll above. VS

## 5. Pagefind

- Config `pagefind.yml:1-5`: `exclude_selectors: span.katex, span.katex-display, [data-pagefind-ignore], .search-panel, #search-panel`.
- Build: theme repo runs CLI `npx pagefind --site dist` (`package.json:47`; `pagefind ^1.6.0` `package.json:99`); package mode indexes in `astro:build:done` via `src/integration/index.ts:574-585` + `src/integration/pagefind.ts:15-25`, skipped for the theme repo (`index.ts:578`).
- Indexed content: `data-pagefind-body` on `Markdown.astro:7`, `[...permalink].astro:251`, `posts/[...slug].astro:258` (both also `data-pagefind-weight="10"` + `data-pagefind-meta="title"`); per-block ignores via `markdown-processor.mjs:164`.
- Loading strategy: lazy, PROD-only inline module import of `/pagefind/pagefind.js` on first focus/click of the search input or toggle (`TopAppBar.astro:187-233`, `scriptUrl` `:187`, `import(scriptUrl)` `:192`, `options({excerptLength:20})` `:193-195`, singleton promise `window.__pagefindLoadingPromise` `:189-190`, failure stub `:201-206`), then `pagefindready`/`pagefindloaderror` on **document** (`:197,205`).
- Consumer: `Search.svelte` (client:only, in `TopAppBar.astro:90`) listens on **document** (`:129,133`), searches via `window.pagefind.search` (`:86-92`) and calls `window.__loadPagefind()` itself if the index is not yet loaded (`:74-84`). DEV renders fake results (`:24-38,104-108`).
- Re-init after Swup: none needed — the search island and its panel live in `TopAppBar`/`Search.svelte`, outside `#swup-container` (`MainGridLayout.astro:88-97`), so they survive navigation; only `bindSearchTriggers` re-runs (`TopAppBar.astro:231`). VS

## 6. Theme / language / nav state

- **Flash prevention**: single inline head script before `<body>` reads `theme`, `hue`, `mc-motion`, `wallpaper-mode`, `texture-preset`, `texture-opacity` and applies `dark` class, `data-theme`, `--hue`, `motion-reduced`, `data-wallpaper-mode`, `--texture-opacity`, `--banner-height-extend` (`Layout.astro:167-213`). VS
- **`--mc-primary` etc.**: site-default light/dark schemes are serialized into a static inline `<style>` at `Layout.astro:147` from `createDefaultSchemeStyle()` (`theme-utils.ts:101-110`, mapping `ROLE_TO_CSS` `:15-64`, `primary → --mc-primary` `:16`), so default-hue visitors run no color engine; visitor overrides are applied by `applyCurrentScheme()` (`theme-utils.ts:122-153`) called from `setHue`/`applyThemeToDocument` (`setting-utils.ts:124,171`) and from `init()` (`Layout.astro:310-317`). Residual flash risk: stored `mc-style`/`mc-spec` only take effect after the bundled script runs (IN — the inline pre-paint script at `Layout.astro:167-213` never reads those two keys). VS
- **Language switcher**: **not found** (no switcher component, no `lang` persistence, no `<html lang>` mutation; `document.documentElement.lang` is only read — `UmamiRuntime.astro:105`). VS
- **Nav active state after Swup**: `syncTopAppBarNavigation()` reads `resolvePageKey(new URL(location.href))` and toggles `.top-app-bar__nav-link--active` + `aria-current` on `[data-nav-key]` and submenu group triggers (`TopAppBar.astro:120-133`, bound `:167-168`, initial `:157`); SSR seeds the same classes (`:63-77`). Drawer syncs route on `swup:content:replace` (`SiteNavigationDrawer.svelte:47-64,90`) plus popstate on the bar (`TopAppBar.astro:180`). VS
- **`data-current-page`**: emitted on `#swup-container` per page (`MainGridLayout.astro:117`, prop documented `:34-38`) and on `<body>` for the first SSR page only (`Layout.astro:228` + `initialPage` `:53-55`); after navigation the container copy carries the new value (Swup node replace) and `BannerStage` rewrites `document.body.dataset.currentPage` (`BannerStage.astro:927` via `syncBanner`, `currentPage()` `:385`). Readers: `SideBar.astro:197-199`, `CategoryBar.astro:113-118`, `fab-controller.ts:294-295`, `ContextMenu.svelte:45-46`. VS
- Sidebar/topbar/category/banner shells sit outside `#swup-container` and are therefore re-synced rather than re-rendered — codified in `src/pages/_AGENTS.md:6`. VS

## 7. Motion (`src/utils/motion.ts`)

`prefersReducedMotion()` = media query OR `html.motion-reduced` (`:15-21`); `waitForLayoutTransitions()` awaits `CSSTransition`s (`:24-33`); curves `EASING_EMPHASIZED/DECELERATE/ACCELERATE` (`:47-53`); `collapse` action (0↔auto height, WAAPI, cancellable, `destroy()` cancels + clears inline styles `:118-122`); `reveal` action (`:133-172`, `destroy` `:168-170`); `revealIn` (`:189-203`); `fadeOutThenHide` (`:210-241`, adds `hidden` after 150 ms accelerate, releases `fill` by `cancel()`); `flipFromRect` (`:244-262`); `observeLayoutShifts` (`:267-311`, returns disposer that disconnects the ResizeObserver and cancels the animation). All early-return under reduced motion (`:77,139,190,214,249,283`). VS

Consumers: `SideBar.astro:180-184,214-249` (exit fade → FLIP survivors → staggered `revealIn` 50 ms, generation counter `:222-224,244`), `layout-mode.ts:69-74` (FLIP re-pack 400 ms), `fab-controller.ts:397`, `code-tree.ts:139`, `list-history.ts:72`, `post-decryption.ts:106`, `mermaid-interaction.ts:130`, `banner-animation.ts:67`, `Dialog.svelte:84`, `MomentGallery.svelte:144`, `ContextMenu.svelte:144`, `BannerStage.astro:466-472,659,731,757,924,989`. VS

CSS: transition contract `html.is-changing .transition-swup-fade { transition: opacity/transform 200ms }`, `html.is-animating … { opacity:0; translateY(1rem) }` (`src/styles/transition.css:4-10`); `.onload-animation` keyframe entry with per-shell delays incl. `#content-wrapper { animation-delay: var(--content-delay) }` (`:13-42`, delay reset on `link:click` at `Layout.astro:341`); mobile nav drawer animates **transform + opacity, not max-height**: `.site-drawer__panel { transform: translateX(-100%); transition: transform var(--m3e-duration-long) …decelerate }` / `--open { transform: translateX(0) }` (`SiteNavigationDrawer.svelte:187-191`), scrim opacity (`:168`); reduced-motion globally flattened to 0.01 ms for both media query and manual switch (`src/styles/…`). VS

## 8. Focus & a11y on navigation

- Provided entirely by `@swup/a11y-plugin` 5.2.1 (`accessibility:true`, `integrationsConfig.ts:93`), single-line dist `node_modules/.pnpm/@swup+a11y-plugin@5.2.1_swup@4.10.0/node_modules/@swup/a11y-plugin/dist/index.module.js:1`: creates `<p id="swup-announcer" aria-live="assertive" aria-atomic="true">` appended to body; sets/removes `aria-busy` on `<html>` across `visit:start`/`visit:end`; after `visit:end` focuses `rootSelector` = `body` by setting `tabindex="-1"`, focusing with `preventScroll`, then restoring `tabindex`; `headingSelector: ['main h1','h1']` announcement `"Navigated to: {title}"`; `respectReducedMotion:true` disables animation+scroll for PRM users; anchor clicks focus the anchor target. VS
- Theme adds no focus management of its own after `content:replace`: no `focus()` in any `swup:*` handler (grep of `focus(` hits only dialogs/drawers/menus, §4). VS
- `<title>`: updated by Swup core before container swap (`swup/src/modules/replaceContent.ts:17-18`) and by the head plugin; theme never writes `document.title` (grep: no assignment in `src/`). VS
- `<html lang>`: never updated on navigation (no writer found; §6). For this single-language build it is inert, but it is a real gap for a locale-per-URL site because the a11y plugin selects announcement templates by `document.documentElement.lang` (`index.module.js:1`, `getPageAnnouncement`). VS/IN
- Skip link: **not found** (`grep 'skip-link|Skip to|href="#main"'` → only music skip icons in `MusicSidebarClient.svelte:323,345`). VS
- Route-level live region: only the plugin's `#swup-announcer`; theme `aria-live` regions are component-local (`Snackbar.svelte:45` role=status, `ListPagination.svelte:60`, `MomentGallery.svelte:161`, section count labels `AlbumSection.svelte:116`, `AnimeSection.svelte:235`, `DeviceSection.svelte:176`, `GamesSection.svelte:162,180`, `ProjectSection.svelte:174,194`, `SkillSection.svelte:59`, `TimelineSection.svelte:86`, `UmamiStats.astro:42-43,63-64`, `MusicSidebarClient.svelte:409`, `Select.svelte:239`, `TextField.svelte:92`). VS
- Drawer a11y gap: `SiteNavigationDrawer` sets `role="dialog" aria-modal="true"` and focuses the first link on open (`:81-83,109-112`) but implements no focus trap, no focus return on close, no background `inert`, and no scroll lock (grep: only `AlertDialog`/`SheetSide`/`Dialog` trap focus; `scroll-lock.ts` is used by Mermaid fullscreen `MermaidDiagramViewer.svelte:87`). VS
- `#swup-container { outline: none }` (`transition.css:39-40`) is harmless given body focus. VS

## 9. Payload inventory

Inline `<script>` blocks (re-executed per navigation, §4A): `Layout.astro:167-213` (theme/hue/motion/wallpaper/texture/banner bootstrap, always), `Layout.astro:157` (external umami, conditional), `TopAppBar.astro:187-233` (pagefind loader, `import.meta.env.PROD` only), `UmamiRuntime.astro:98-204` (only when umami configured, `Layout.astro:236`), `PostPage.astro:97-131` (list-mode anti-flash + first masonry pack), `SiteStats.astro:141-160`, JSON-LD `type="application/ld+json"` per post (`[...permalink].astro:224`, `posts/[...slug].astro:231`). VS
Inline `<style>`: `@layer` order `Layout.astro:120`, default scheme `:147`, font roles `:148`, textures `:149`, page-scoped optional styles `data-swup-optional` (`[...permalink].astro:223`, `posts/[...slug].astro:230`, `about.astro:30`, `series/[slug]/index.astro:68`) paired with `persistTags` (`integrationsConfig.ts:98-100`); component styles `Giscus.astro:160`, `Twikoo.astro:628`, `Waline.astro:930`, `MusicSidebar.astro:105`, `UmamiRuntime.astro:5`. VS
Bundled (hoisted) scripts: `Layout.astro:291-381` (nav/click-outside/init/scroll/MutationObserver/FAB-adjacent) + `:383-398` (fancybox + `content:replace` layout mode), `TopAppBar.astro:118-182`, `SideBar.astro:176-361`, `BannerStage.astro:~270-1013`, `CategoryBar.astro:106-173`, `FeedGuide.astro:163-217`, `Announcement.astro:140-215`, `PostPage.astro:134-146`, comment components, `PagePagination.astro`, `WidgetLayout.astro:98`. VS
Third-party: Umami analytics via `data-auto-track="true"` (`Layout.astro:156-158`, requires `websiteId`+`scriptUrl`, `umamiConfig.ts:12`); oddmisc stats client (integration `index.ts:665-670`, consumed `UmamiRuntime.astro:120-170`); Giscus `client.js` injected at runtime with `crossOrigin`+`async` (`Giscus.astro:228-238`) after 200 px IntersectionObserver (`:248-257`); Twikoo (`Twikoo.astro:598-605`) and Waline (`Waline.astro:853` `data-waline-script-url`, runtime `waline-runtime.ts:148-215`) same lazy pattern; Fancybox/Qrcode/Mermaid/PanZoom/OverlayScrollbars are dynamic imports gated by content presence (`fancybox-runtime.ts:19-31`, `prebundleSpecifiers` `integrationsConfig.ts:237-247`). **live2d: not found. pio: not found.** VS
Conditional flags: comments `enable:false` default (`commentConfig.ts:40`, `CommentSection.astro:52-71`), `contextMenuConfig.enable:true` (`contextMenuConfig.ts:8`), `fabConfig.enable:true` (`fabConfig.ts:23`), `musicConfig.enable:true` (`musicConfig.ts:52`), `sidebarConfig.enable:true` with widgets (`sidebarConfig.ts:26-111`), textures `resolveTextureOptions()` (`Layout.astro:91,149,198-209`), theme color fixed hides the palette button (`TopAppBar.astro:93-95`), pagefind PROD-only, `postLicense.enable`/`shareOptions` per post (`posts/[...slug].astro:340-354`). VS
Analytics gap for this architecture: no `umami.track()`/manual pageview call anywhere (grep: only `pageviews` stat reads), so Swup navigations produce no pageview unless the Umami script patches history itself (IN). VS

## 10. Prior-audit defect candidates

1. **Pagefind event target mismatch — NOT reproduced.** Both dispatch (`TopAppBar.astro:197,205`) and listen (`Search.svelte:129,133`) use `document`. VS
2. **Mobile nav drawer `max-height` animation — NOT present.** The drawer animates `transform: translateX` (`SiteNavigationDrawer.svelte:187-191`) with a `visibility`/`opacity` scrim (`:152-168`); no `max-height` transition. The only `max-height` in the nav family is the dropdown popup cap `.m3-menu { max-height: 20rem }` (`Menu.svelte:102`) which is a scroll cap, not an animation (animation there is `scale`+`opacity`, `:106-121`). The drawer's real defects are the missing focus trap/return (§8). VS
3. **`DynamicFeed.svelte:174` UTC hardcode — file not found.** `DynamicFeed.svelte` does not exist under `src/` (glob of `src/`); the feed surface is now `src/components/organisms/FeedGuide.astro`. Its date output uses `new Date(post.data.published).toISOString()` for the machine-readable `<time datetime>` (`:148`) — correct for date-only frontmatter — and human text via `formatDateToYYYYMMDD` → `formatCalendarDate`, which is UTC by design and documented as "no time-zone conversion" (`src/utils/content-date.ts:65-69`); timestamp-bearing content uses the site zone `formatInstantDateTimeInSiteTimeZone` (`:88-90`, `siteConfig.timeZone` `src/config/siteConfig.ts:32`, used by `date-utils.ts:48-50`). Verdict: no UTC bug found in current code; the prior finding targets a superseded implementation. VS

Additional R10-era candidates found during this audit (runtime confirmation status in the PoC results):
- (a) inline-script re-execution growth (§4A, `TopAppBar.astro:231` / `UmamiRuntime.astro:196-202`) — VERIFIED_RUNTIME for the default build (see `attr-growth.json`: +2 `swup:content:replace` document listeners per visit; the second adder is `Announcement.astro:210` unguarded);
- (b) orphaned `MutationObserver` per visited post (§4B, `ArticleShare.svelte:77-88`) — mechanism VS, growth IN;
- (c) dead forwarded Swup options `animateHistoryBrowsing` / `skipPopStateHandling` (`integrationsConfig.ts:116-119` vs `@swup/astro/src/script.ts:5-27`) — VS;
- (d) undelivered events `texture:change` and `layout-mode-change` (`setting-utils.ts:43,83`; `DisplaySettings.svelte:203` — no listeners) — VS;
- (e) Swup only boots after `load`+idle, so early clicks are full page loads (`script.ts:15,177` + `idle.ts:1-31`) — VS;
- (f) duplicate `#toc` risk in `arrangement:"dual"` since Swup replaces only the first match (`replaceContent.ts:24-27`) — VS/IN.
